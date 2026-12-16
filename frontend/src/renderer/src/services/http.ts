export function id(value: string) {
  if (!/^[\w-]+$/.test(value)) throw new Error('Nieprawidłowy identyfikator.')
  return value
}

export async function request<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    method,
    cache: 'no-store',
    redirect: 'error',
    headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(30000)
  }).catch(() => {
    throw new Error('Brak połączenia z API. Sprawdź serwer i odśwież widok.')
  })
  if (response.status === 401 && response.headers.get('X-Onco-Session') === 'expired') {
    window.location.replace('/login')
    throw new Error('Sesja wygasła. Zaloguj się ponownie.')
  }
  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => null)
  if (!response.ok || body === null) {
    const message = body?.error?.message ?? (typeof body?.detail === 'string' ? body.detail : '')
    const issue = body?.error?.details?.[0]?.issue
    if (
      issue === 'maximum_2_target_lesions_per_organ' ||
      /2 target lesions per organ/i.test(message)
    ) {
      throw new Error(
        'RECIST 1.1: w jednym narządzie można wybrać maksymalnie 2 zmiany targetowe. Zmień typ lub narząd.'
      )
    }
    if (issue === 'maximum_5_target_lesions_allowed' || /5 target lesions/i.test(message)) {
      throw new Error(
        'RECIST 1.1: w jednej linii leczenia można wybrać maksymalnie 5 zmian targetowych.'
      )
    }
    throw new Error(message || `Nie udało się pobrać odpowiedzi API (HTTP ${response.status}).`)
  }
  return body
}

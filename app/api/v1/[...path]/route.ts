import { adminSession, clinicalAccessEnabled, trustedRequest } from '@/lib/auth'
import { clinicalRequest, sendClinicalRequest } from '@/lib/clinical-api'

async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const session = await adminSession(request.headers)
  if (!session) {
    return Response.json({ detail: 'Wymagane logowanie.' }, {
      status: 401, headers: { 'X-Onco-Session': 'expired' }
    })
  }
  if ((request.method !== 'GET' || request.headers.has('origin')) && !trustedRequest(request.headers)) {
    return new Response(null, { status: 403 })
  }
  if (!clinicalAccessEnabled) {
    return Response.json({
      detail: 'Tryb testowy bez danych pacjentów. Aby odblokować połączenie z API, ustaw silne hasło administratora (minimum 12 znaków).'
    }, { status: 403 })
  }
  const target = await clinicalRequest(request, (await context.params).path)
  if (!target) return Response.json({ detail: 'Nieprawidłowe żądanie.' }, { status: 400 })
  try {
    return await sendClinicalRequest(target)
  } catch {
    return Response.json({
      detail: 'Nie udało się połączyć z serwerem badań. Sprawdź adres API i certyfikat HTTPS, a następnie odśwież listę.'
    }, { status: 502 })
  }
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE }

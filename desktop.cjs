const { app, BrowserWindow, protocol, session } = require('electron')
const { readFile } = require('node:fs/promises')
const path = require('node:path')

// This origin exists only inside this Electron session. No HTTP listener or Next.js login.
const home = 'onco://localhost/'
const mime = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp' }
const policy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:", "font-src 'self' data:", "connect-src 'self'",
  "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'"
].join('; ')

app.setName('Onco Support')
protocol.registerSchemesAsPrivileged([{
  scheme: 'onco',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true }
}])

const demoOrigin = 'http://74.152.67.216'

function apiOrigin() {
  const url = new URL(process.env.ONCO_API_URL || demoOrigin)
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  const allowedHttp = url.protocol === 'http:' && (loopback || url.origin === demoOrigin)
  if ((url.protocol !== 'https:' && !allowedHttp) ||
      url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Podaj adres bez ścieżki. HTTP jest dozwolone tylko lokalnie i dla serwera demonstracyjnego.')
  }
  return url.origin
}

async function callApi(request, url, api) {
  const { method } = request
  if (!['GET', 'PATCH', 'POST', 'DELETE'].includes(method)) return new Response(null, { status: 405 })
  const headers = { Accept: 'application/json' }
  let body
  if (request.body) {
    if (request.headers.get('content-type') !== 'application/json') return new Response(null, { status: 415 })
    body = await request.text()
    if (Buffer.byteLength(body) > 1024 * 1024) return new Response(null, { status: 413 })
    headers['Content-Type'] = 'application/json'
  }
  try {
    const response = await fetch(api + url.pathname + url.search, {
      method, headers, body, redirect: 'error', signal: AbortSignal.timeout(25000)
    })
    if (response.status === 204) return new Response(null, { status: 204 })
    if (!response.headers.get('content-type')?.includes('application/json')) {
      return new Response(null, { status: response.ok ? 502 : response.status })
    }
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    })
  } catch {
    return Response.json({ detail: `Brak połączenia z API (${api}). Sprawdź serwer i odśwież listę.` }, { status: 502 })
  }
}

async function serve(request, api) {
  if (!request.url.startsWith(home)) return new Response(null, { status: 403 })
  const url = new URL(request.url)
  if (/^\/api\/v1\/(?:dashboard|patients|treatments|timepoints|reports|extraction-jobs|lesions)(?:\/[\w-]+)+$/.test(url.pathname)) {
    return callApi(request, url, api)
  }
  const asset = /^\/assets\/([\w-]+\.(js|css|svg|webp))$/.exec(url.pathname)
  if (request.method !== 'GET' || (!asset && url.pathname !== '/')) return new Response(null, { status: 404 })
  const file = asset ? path.join(__dirname, 'assets', asset[1]) : path.join(__dirname, 'index.html')
  return new Response(await readFile(file), {
    headers: {
      'Content-Type': asset ? mime[asset[2]] : 'text/html; charset=utf-8',
      'Content-Security-Policy': policy,
      'X-Content-Type-Options': 'nosniff'
    }
  })
}

let window
app.whenReady().then(async () => {
  const api = apiOrigin()
  console.info(`Onco Support — API: ${api}`)
  const local = session.fromPartition('onco', { cache: false })
  local.protocol.handle('onco', request => serve(request, api))
  local.setPermissionRequestHandler((_contents, _permission, respond) => respond(false))
  local.setPermissionCheckHandler(() => false)
  window = new BrowserWindow({
    title: 'Onco Support', width: 1440, height: 900, show: false, autoHideMenuBar: true,
    webPreferences: { session: local, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false }
  })
  if (api === demoOrigin) {
    window.setTitle('Onco Support — DEMO HTTP — tylko dane syntetyczne')
    window.on('page-title-updated', event => event.preventDefault())
  }
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', event => event.preventDefault())
  window.once('ready-to-show', () => window.show())
  await window.loadURL(home)
}).catch(error => {
  console.error('Nie udało się otworzyć Onco Support:', error.message)
  app.exit(1)
})
app.on('window-all-closed', () => app.quit())

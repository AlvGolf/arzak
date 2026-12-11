// «Lo que queda de esta semana» (11 Dec, his ask): with Friday's new week in the sheet, the app still shows the days
// left of the current one, above the new week and only to read. Real week of 7-13 Dec, then a fake week of 14-20
// (the same dishes, moved), a fake «today» of Friday 11. Muted headless Chrome, phone size. Shots in pruebas/fotos-quedan.
// Run: node pruebas/probar-quedan.mjs
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { extname, resolve } from 'node:path'
import { hojaFalsa } from './hoja-falsa.mjs'

const RAIZ = 'C:/Users/alvar/Documents/Arzak'
const [ANCHO, ALTO] = [Number(process.env.ANCHO) || 390, Number(process.env.ALTO) || 844]
const OUT = `${RAIZ}/pruebas/fotos-quedan${process.env.ANCHO ? `-${ANCHO}x${ALTO}` : ''}`
fs.mkdirSync(OUT, { recursive: true })
const { default: WebSocket } = await import('file:///C:/Users/alvar/Documents/JARVIS/jarvis-adewaskar/node_modules/ws/wrapper.mjs')

const H = hojaFalsa()
const sem = JSON.parse(fs.readFileSync('C:/Users/alvar/Documents/JARVIS/registros/arzak/semana-2026-12-07.json', 'utf8'))
const compra = sem.compra.map((x, i) => ({ id: 'a' + i, ...x }))
const mas7 = (f) => new Date(Date.parse(`${f}T12:00:00Z`) + 7 * 86400000).toISOString().slice(0, 10)
assert.equal(H.post({ clave: 'pc-456', accion: 'semana', semana: { lunes: sem.lunes, resumen: sem.resumen, preguntas: sem.preguntas, festivos: sem.festivos, dias: sem.dias }, compra }).ok, true)
const dias2 = Object.fromEntries(Object.entries(sem.dias).map(([f, d]) => [mas7(f), d]))
assert.equal(H.post({ clave: 'pc-456', accion: 'semana', semana: { lunes: mas7(sem.lunes), resumen: 'La semana que viene.', preguntas: [], festivos: [], dias: dias2 }, compra }).ok, true)

const PUERTO = 8972
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }
const srv = createServer((req, res) => {
  const u = new URL(req.url, 'http://x')
  if (u.pathname === '/exec') {
    if (req.method === 'GET') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(H.get(Object.fromEntries(u.searchParams)))) }
    let b = ''
    req.on('data', (c) => (b += c))
    return req.on('end', () => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(H.post(b))) })
  }
  if (u.pathname === '/config.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(`window.ARZAK_URL = 'http://127.0.0.1:${PUERTO}/exec'; window.ARZAK_AVISOS = ''`) }
  const base = resolve(RAIZ)
  const f = resolve(base, '.' + (u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname)))
  if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream' })
  res.end(fs.readFileSync(f))
}).listen(PUERTO, '127.0.0.1')

const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const port = 9404
const ch = spawn(CH, ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`, `--user-data-dir=${RAIZ}/pruebas/perfiles/quedan-${Date.now()}`, `--window-size=${ANCHO},${ALTO}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
let ok = 0
const mal = []
const paso = async (n, f) => { try { await f(); ok++; console.log('ok', n) } catch (e) { mal.push(n); console.log('MAL', n, '\n ', e.message) } }
try {
  let lista
  for (let i = 0; i < 40; i++) { try { lista = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (lista.find((t) => t.type === 'page')) break } catch {} await espera(300) }
  const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((r) => ws.once('open', r))
  let n = 0; const pend = new Map(); const errores = []
  ws.on('message', (m) => { const d = JSON.parse(m); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id) } if (d.method === 'Runtime.exceptionThrown') errores.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)) })
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })) })
  const ev = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value
  const foto = async (nombre) => { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${OUT}/${nombre}.png`, Buffer.from(r.result.data, 'base64')); console.log('  foto', nombre) }
  await cdp('Runtime.enable'); await cdp('Page.enable')
  await cdp('Emulation.setDeviceMetricsOverride', { width: ANCHO, height: ALTO, deviceScaleFactor: 2, mobile: true })
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('arzak-yo', 'Ana')` })

  await paso('el viernes con la semana nueva: arriba lo que queda de esta (11, 12 y 13), debajo la nueva', async () => {
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PUERTO}/#clave=casa-123` }); await espera(3000)
    if (await ev(`!!document.querySelector('.portada [data-n="Ana"]')`)) { await ev(`document.querySelector('.portada [data-n="Ana"]').click()`); await espera(800) }
    const r = await ev(`(() => ({ tramos: [...document.querySelectorAll('.tramo')].map((t) => t.textContent), quedan: [...document.querySelectorAll('.quedan .dia .num')].map((x) => x.textContent), hoy: document.querySelector('.quedan .dia.hoy .num')?.textContent, nueva: [...document.querySelectorAll('#puerta .dia .num')].map((x) => x.textContent), sem: document.querySelector('.cab .sem')?.textContent }))()`)
    console.log('  ', JSON.stringify(r))
    assert.deepEqual(r.quedan, ['11', '12', '13'])
    assert.equal(r.hoy, '11')
    assert.match(r.tramos[0], /queda de esta semana/i)
    assert.match(r.tramos[1], /semana que viene/i)
    assert.deepEqual(r.nueva, ['14', '15', '16', '17', '18', '19', '20'])
    assert.match(r.sem, /14 al 20/)
    await foto('1-viernes')
  })
  await paso('un día de esta semana se abre con su receta y sin «Pedir un cambio»', async () => {
    await ev(`document.querySelectorAll('.quedan .dia')[1].click()`); await espera(700)
    const r = await ev(`(() => { const h = document.querySelector('.dia-abierto.ver'); return h ? { titulo: h.querySelector('h2')?.textContent, cambio: !!h.querySelector('[data-a="hoja"]') } : null })()`)
    assert.ok(r, 'la hoja del día está abierta')
    assert.match(r.titulo, /12/)
    assert.equal(r.cambio, false)
    await foto('2-sabado-abierto')
    await ev(`document.querySelector('[data-a="cierraDia"]').click()`); await espera(500)
    await ev(`document.querySelectorAll('#puerta .dia')[0].click()`); await espera(700)
    const n = await ev(`(() => { const h = document.querySelector('.dia-abierto.ver'); return h ? { titulo: h.querySelector('h2')?.textContent, cambio: !!h.querySelector('[data-a="hoja"]') } : null })()`)
    assert.match(n.titulo, /14/)
    assert.equal(n.cambio, true, 'la semana nueva sí se puede cambiar')
  })
  await paso('sin errores en la página', async () => assert.deepEqual(errores, []))
  ws.close()
} finally {
  ch.kill(); srv.close()
}
console.log(`\n${ok} ok, ${mal.length} mal`)
process.exit(mal.length ? 1 : 0)

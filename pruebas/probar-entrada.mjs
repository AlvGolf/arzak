// The opening (9 Dec, option B «La gota» with C's way out) on a simulated iPhone (390×844, muted headless Chrome):
// shots at 0,3 s, 0,8 s, 1,4 s, mid-flight and at the end, with the fake sheet answering at 0,5 s, 1,5 s and 4 s;
// when the exit starts (never before 1,6 s, never after 2,5 s), a tap skips it, «reduce motion» fades it without
// flying, the portada fades it too, and the overlay never stays in the page. Run: node pruebas/probar-entrada.mjs
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { extname, resolve } from 'node:path'
import { hojaFalsa } from './hoja-falsa.mjs'

const RAIZ = 'C:/Users/alvar/Documents/Arzak'
const OUT = `${RAIZ}/pruebas/fotos-entrada`
fs.mkdirSync(OUT, { recursive: true })
const { default: WebSocket } = await import('file:///C:/Users/alvar/Documents/JARVIS/jarvis-adewaskar/node_modules/ws/wrapper.mjs')

// The same seeded week as probar-app.mjs (read only).
const H = hojaFalsa()
const sem = JSON.parse(fs.readFileSync('C:/Users/alvar/Documents/JARVIS/registros/arzak/semana-2026-12-07.json', 'utf8'))
assert.equal(H.post({ clave: 'pc-456', accion: 'semana', semana: { lunes: sem.lunes, resumen: sem.resumen, preguntas: sem.preguntas, festivos: sem.festivos, dias: sem.dias }, compra: sem.compra.map((x, i) => ({ id: 'a' + i, ...x })) }).ok, true)
let retraso = 1500

const PUERTO = 8972
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }
const srv = createServer((req, res) => {
  const u = new URL(req.url, 'http://x')
  if (u.pathname === '/exec') {
    if (process.env.TRAZA) console.log('    GET', u.searchParams.get('que'), 'retraso', retraso, Date.now() % 100000)
    if (req.method === 'GET') return setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(H.get(Object.fromEntries(u.searchParams)))) }, retraso)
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
const perfil = `${RAIZ}/pruebas/perfiles/entrada-${Date.now()}`
const ch = spawn(CH, ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`, `--user-data-dir=${perfil}`, '--window-size=390,844', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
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
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  // When the flight starts and when the overlay goes, in the page's own clock (ms since it began loading).
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    window.__t = {}
    addEventListener('unhandledrejection', (e) => { (window.__rechazos ||= []).push(String(e.reason).slice(0, 200)) })
    new MutationObserver(() => {
      const h = document.documentElement
      if (h.classList.contains('ent-volando') && window.__t.vuela == null) { window.__t.vuela = performance.now(); window.__t.texto = (document.getElementById('cuerpo') || {}).innerText || '' }
      if (document.readyState !== 'loading' && !document.getElementById('entrada') && window.__t.fuera == null) window.__t.fuera = performance.now()
      const e = document.getElementById('entrada')
      if (e && e.classList.contains('fuera') && window.__t.funde == null) window.__t.funde = performance.now()
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
  })()` })
  const URL = `http://127.0.0.1:${PUERTO}/`
  // The key and who he is, as the installed app has them; then a cold start.
  await cdp('Page.navigate', { url: URL }); await espera(1500)
  const preparar = (yo = true) => ev(`localStorage.clear(); localStorage.setItem('arzak-clave', 'casa-123'); ${yo ? "localStorage.setItem('arzak-yo', 'Ana');" : ''} 1`)
  const hasta = async (ms) => { for (let i = 0; i < 400; i++) { if ((await ev('performance.now()')) >= ms) return; await espera(15) } }
  const frio = async () => { await cdp('Page.navigate', { url: URL }); for (let i = 0; i < 100; i++) { if (await ev(`!!document.getElementById('entrada')`)) return; await espera(10) } }
  const tiempos = () => ev('JSON.stringify(window.__t)').then(JSON.parse)

  for (const ms of [500, 1500, 4000]) {
    await paso(`hoja a ${ms / 1000} s: dibujo, vuelo a la cabecera y la capa fuera`, async () => {
      retraso = ms
      await preparar()
      await frio()
      for (const t of [300, 800, 1400]) { await hasta(t); await foto(`hoja-${ms}-${t}`) }
      for (let i = 0; i < 300; i++) { if (await ev(`document.documentElement.classList.contains('ent-volando')`)) break; await espera(10) }
      await espera(200)
      await foto(`hoja-${ms}-vuelo`)
      for (let i = 0; i < 200; i++) { if (!(await ev(`!!document.getElementById('entrada')`))) break; await espera(20) }
      await espera(400)
      await foto(`hoja-${ms}-fin`)
      const t = await tiempos()
      console.log('   ', JSON.stringify({ vuela: Math.round(t.vuela), fuera: Math.round(t.fuera) }))
      assert.ok(t.vuela != null, 'no voló a la cabecera')
      // Never before the drawing ends; never after the cap (a little slack for the page's own load time).
      assert.ok(t.vuela >= 1550, `salió antes de acabar el dibujo (${Math.round(t.vuela)} ms)`)
      assert.ok(t.vuela <= 2700, `salió después del tope (${Math.round(t.vuela)} ms)`)
      if (ms <= 1500) assert.ok(t.vuela <= Math.max(1600, ms) + 250, `esperó de más (${Math.round(t.vuela)} ms)`)
      assert.equal(await ev(`document.getElementById('entrada')`), null, 'la capa se quedó en la página')
      assert.equal(await ev(`document.documentElement.classList.contains('ent-volando')`), false)
      assert.equal(await ev(`getComputedStyle(document.querySelector('.cab .marca svg')).opacity`), '1', 'el logo de la cabecera no volvió')
      // 11 Dec (his iPhone: the logo blurred and half-faded after landing): no transition on it, and no animation left.
      assert.equal(await ev(`(() => { const s = document.querySelector('.cab .marca svg'), c = getComputedStyle(s); return c.transitionProperty === 'all' && parseFloat(c.transitionDuration) === 0 && s.getAnimations().length === 0 })()`), true, 'el logo sin transición ni animaciones colgadas')
      if (ms === 4000) {
        // At the cap the sheet has not answered: the app shows it is reading, as today; then the answer arrives.
        assert.match(t.texto, /Leyendo la semana/)
        for (let i = 0; i < 60 && /Leyendo la semana/.test(await ev(`document.getElementById('cuerpo').innerText`)); i++) await espera(100)
        if (process.env.TRAZA) console.log('    red:', JSON.stringify(await ev(`performance.getEntriesByType('resource').filter(e => e.name.includes('/exec')).map(e => [Math.round(e.startTime), Math.round(e.responseEnd)])`)), 'texto:', await ev(`document.body.innerText.slice(0, 200)`))
        console.log('    la hoja contestó y se pintó a los', Math.round(await ev('performance.now()')), 'ms')
        assert.doesNotMatch(await ev(`document.getElementById('cuerpo').innerText`), /Leyendo la semana/)
      }
    })
  }

  await paso('un toque la salta: el vuelo empieza ya', async () => {
    retraso = 1500
    await preparar()
    await frio()
    await hasta(700)
    await ev(`document.getElementById('entrada').click()`)
    const t = await tiempos()
    assert.ok(t.vuela != null && t.vuela < 1000, `no salió al tocar (${JSON.stringify(t)})`)
  })

  await paso('al volver desde otra app no sale: la capa no vuelve', async () => {
    await espera(1200)
    await ev(`document.dispatchEvent(new Event('visibilitychange')); 1`)
    await espera(300)
    assert.equal(await ev(`document.getElementById('entrada')`), null)
  })

  await paso('sin decir quién eres (la portada delante): se funde, sin vuelo', async () => {
    retraso = 500
    await preparar(false)
    await frio()
    for (let i = 0; i < 200; i++) { if (!(await ev(`!!document.getElementById('entrada')`))) break; await espera(20) }
    const t = await tiempos()
    assert.equal(t.vuela, undefined, 'voló aunque la portada tapa la cabecera')
    assert.ok(t.funde != null && t.funde >= 1550, `no se fundió a su hora (${JSON.stringify(t)})`)
    await foto('portada-fin')
  })

  await paso('con «reducir movimiento»: el plato quieto y dibujado, se funde sin vuelo', async () => {
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    retraso = 1500
    await preparar()
    await frio()
    await hasta(300)
    await foto('quieto-300')
    assert.equal(await ev(`getComputedStyle(document.querySelector('#entrada .salsa')).strokeDashoffset`), '0px')
    assert.equal(await ev(`getComputedStyle(document.querySelector('#entrada .g1')).opacity`), '1')
    for (let i = 0; i < 200; i++) { if (!(await ev(`!!document.getElementById('entrada')`))) break; await espera(20) }
    const t = await tiempos()
    assert.equal(t.vuela, undefined, 'voló con reducir movimiento')
    assert.ok(t.funde >= 1450 && t.funde <= 2000, `se fundió a destiempo (${JSON.stringify(t)})`)
    await cdp('Emulation.setEmulatedMedia', { features: [] })
  })

  console.log('errores de la página:', errores.length ? errores : 'ninguno')
  if (errores.length) mal.push('errores de la página')
  ws.close()
} finally {
  try { process.kill(ch.pid) } catch {}
  srv.close()
}
console.log(`\n${ok} ok, ${mal.length} mal`)
process.exit(mal.length ? 1 : 0)

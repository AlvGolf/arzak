// The app end to end on a simulated iPhone (390×844, muted headless Chrome): a local server serves the app and runs
// the real Apps Script over a fake sheet, seeded with Arzak's real week of 7-13 Dec. Opens the key link, says who,
// the fridge, a day with its recipes, a change, an answer, approve; the shopping: tick (stays struck), add in a
// section, remove and undo. Checks the sheet after each step. Shots in pruebas/fotos. Run: node pruebas/probar-app.mjs
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { extname, resolve } from 'node:path'
import { hojaFalsa } from './hoja-falsa.mjs'

const RAIZ = 'C:/Users/alvar/Documents/Arzak'
// The real public key of the notices, read from the app's config (public by design).
const AVISOS = /ARZAK_AVISOS = '([^']+)'/.exec(fs.readFileSync(new URL('../config.js', import.meta.url), 'utf8'))[1]
// The screen: a phone by default; ANCHO/ALTO for others (5 Dec: his iPad, upright and on its side).
const [ANCHO, ALTO] = [Number(process.env.ANCHO) || 390, Number(process.env.ALTO) || 844]
const OUT = `${RAIZ}/pruebas/fotos${process.env.ANCHO ? `-${ANCHO}x${ALTO}` : ''}`
fs.mkdirSync(OUT, { recursive: true })
const { default: WebSocket } = await import('file:///C:/Users/alvar/Documents/JARVIS/jarvis-adewaskar/node_modules/ws/wrapper.mjs')

// The sheet, with the real proposal as the PC would send it.
const H = hojaFalsa()
const sem = JSON.parse(fs.readFileSync('C:/Users/alvar/Documents/JARVIS/registros/arzak/semana-2026-12-07.json', 'utf8'))
const compra = sem.compra.map((x, i) => ({ id: 'a' + i, ...x }))
assert.equal(H.post({ clave: 'pc-456', accion: 'semana', semana: { lunes: sem.lunes, resumen: sem.resumen, preguntas: sem.preguntas, festivos: sem.festivos, dias: sem.dias }, compra }).ok, true)

const PUERTO = 8971
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }
const srv = createServer((req, res) => {
  const u = new URL(req.url, 'http://x')
  if (u.pathname === '/exec') {
    if (req.method === 'GET') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(H.get(Object.fromEntries(u.searchParams)))) }
    let b = ''
    req.on('data', (c) => (b += c))
    return req.on('end', () => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(H.post(b))) })
  }
  if (u.pathname === '/config.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(`window.ARZAK_URL = 'http://127.0.0.1:${PUERTO}/exec'; window.ARZAK_AVISOS = '${AVISOS}'`) }
  const base = resolve(RAIZ)
  const f = resolve(base, '.' + (u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname)))
  if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream' })
  res.end(fs.readFileSync(f))
}).listen(PUERTO, '127.0.0.1')

const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const port = 9403
const ch = spawn(CH, ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`, `--user-data-dir=${RAIZ}/pruebas/perfiles/app-${Date.now()}`, `--window-size=${ANCHO},${ALTO}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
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
  const centro = (sel, i = 0) => ev(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
  const toca = async (sel, i = 0) => { const c = await centro(sel, i); if (!c) throw new Error(`no está ${sel}`); await espera(150); const [x, y] = await centro(sel, i); await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await espera(450) }
  const texto = (sel) => ev(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? null`)
  await cdp('Runtime.enable'); await cdp('Page.enable')
  await cdp('Emulation.setDeviceMetricsOverride', { width: ANCHO, height: ALTO, deviceScaleFactor: 2, mobile: true })
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })

  await paso('sin clave, pide abrir el enlace', async () => {
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PUERTO}/` }); await espera(2500)
    await espera(1500)
    assert.match(await texto('.portada'), /Pega aquí el enlace con la clave de casa/)
    await foto('1-sin-clave')
  })
  // The app on the iPhone home screen has its own storage and no address bar (5 Dec): the link is pasted.
  await paso('instalada sin clave: un enlace sin clave avisa; el enlace pegado entra y pregunta quién eres', async () => {
    const pega = async (t) => { await ev(`(() => { const i = document.querySelector('.portada input'); i.focus(); i.value = '' })()`); await cdp('Input.insertText', { text: t }); await ev(`document.querySelector('form.clave button').click()`); await espera(2500) }
    await pega(`http://127.0.0.1:${PUERTO}/`)
    assert.match(await texto('.portada'), /no lleva la clave/)
    await pega(`http://127.0.0.1:${PUERTO}/#clave=casa-123`)
    assert.match(await texto('.portada'), /¿Quién eres\?/)
    await foto('1b-pegada')
    await ev(`localStorage.clear()`)
  })
  await paso('con el enlace: la clave se guarda, sale de la dirección y pregunta quién eres', async () => {
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PUERTO}/#clave=casa-123` }); await espera(2500)
    assert.equal(await ev('location.hash'), '')
    assert.match(await texto('.portada'), /¿Quién eres\?/)
    await foto('2-quien')
    await toca('.portada [data-n="Ana"]'); await espera(600)
    assert.equal(await ev(`document.querySelector('.portada')`), null)
  })
  await paso('la nevera: los siete días con su cena; lunes y martes, festivos', async () => {
    assert.equal(await ev(`document.querySelectorAll('.dia').length`), 7)
    assert.match(await texto('.dia'), /lunes.*7/is)
    assert.match(await ev(`document.querySelectorAll('.dia')[1].textContent`), /festivo/)
    // School days, only dinner; weekends and holidays, lunch and dinner (5 Dec).
    assert.doesNotMatch(await ev(`document.querySelectorAll('.dia')[2].textContent`), /Comida/)
    assert.equal(await ev(`document.querySelectorAll('.dia')[2].querySelectorAll('.cl').length`), 0)
    // 5 Dec, his rule: the dishes on the cards are read whole, never cut with «…» (a bigger card is fine).
    const cortados = await ev(`[...document.querySelectorAll('.dia .cn, .dia .cl')].filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis' || getComputedStyle(e).webkitLineClamp !== 'none').map((e) => e.textContent.slice(0, 40))`)
    assert.deepEqual(cortados, [], 'platos cortados en las fichas')
    for (const i of [1, 5, 6]) assert.equal(await ev(`[...document.querySelectorAll('.dia')[${i}].querySelectorAll('.cl span')].map(s => s.textContent).join(',')`), 'Comida,Cena', `día ${i}`)
    await foto('3-nevera')
  })
  // Ronda 5, B «Hoy, en grande» (10 Dec, his pick): the menus lead. Today first, across and big; the days gone,
  // faded; Arzak's note folded to two lines with «Leer todo». With today outside the week, the plain fridge.
  await paso('ronda 5 B: hoy primero, a todo el ancho y en grande; lo pasado, apagado; la nota de Arzak plegada', async () => {
    await ev(`document.getElementById('cuerpo').scrollTop = 0`)
    const hoyI = await ev(`[...document.querySelectorAll('.dia')].findIndex((d) => d.classList.contains('hoy'))`)
    if (hoyI >= 0) {
      const r = await ev(`(() => {
        const ds = [...document.querySelectorAll('.dia')], h = document.querySelector('.dia.hoy').getBoundingClientRect(), g = document.querySelector('.rejilla'), cs = getComputedStyle(g), gw = g.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        return { primero: ds.every((d) => d.classList.contains('hoy') || d.getBoundingClientRect().top > h.top + 1), ancho: h.width / gw, plato: parseFloat(getComputedStyle(document.querySelector('.dia.hoy .cn, .dia.hoy .cl')).fontSize), otro: parseFloat(getComputedStyle(document.querySelector('.dia:not(.hoy) .cn, .dia:not(.hoy) .cl')).fontSize), apagados: ds.slice(0, ${hoyI}).every((d) => Number(getComputedStyle(d).opacity) < 0.7), vivos: ds.slice(${hoyI}).every((d) => Number(getComputedStyle(d).opacity) === 1) }
      })()`)
      assert.ok(r.primero, 'hoy va primero')
      assert.ok(r.ancho > 0.98, `hoy a todo el ancho (${r.ancho.toFixed(2)})`)
      assert.ok(r.plato >= 22 && r.plato > r.otro + 5, `el plato de hoy, grande (${r.plato} frente a ${r.otro})`)
      assert.ok(r.apagados && r.vivos, 'lo pasado, apagado; hoy y lo que viene, no')
    } else console.log('  (hoy no está en esta semana: la nevera normal)')
    const plegada = await ev(`(() => { const p = document.querySelector('.resumen'), lh = parseFloat(getComputedStyle(p).lineHeight); return { alto: p.clientHeight, lh, boton: document.querySelector('.leer')?.textContent } })()`)
    assert.ok(plegada.alto < plegada.lh * 2 + 24, `la nota, en dos líneas (${plegada.alto} px)`)
    assert.equal(plegada.boton, 'Leer todo')
    assert.equal(await ev(`document.querySelector('.editar-barra .ayuda')`), null, 'sin la ayuda fuera de «Cambiar cenas»')
    // 11 Dec (his ask): the note after the menus and before the questions; no hour in the header; the logo at 36 px.
    assert.ok(await ev(`(() => { const n = document.querySelector('.nota-semana'), r = document.querySelector('.rejilla'), q = document.querySelector('.preguntas'); return !!n && r.compareDocumentPosition(n) === Node.DOCUMENT_POSITION_FOLLOWING && n.compareDocumentPosition(q) === Node.DOCUMENT_POSITION_FOLLOWING })()`), 'la nota de la semana, entre los menús y las preguntas')
    assert.ok(!/al día/.test(await texto('.cab .sem')), 'sin la hora en la cabecera')
    assert.equal(await ev(`document.querySelector('.cab .marca svg').getBoundingClientRect().width`), 36, 'el logo, a 36 px')
    await foto('3d-menu-hoy')
    await toca('.leer')
    // Open, the whole note shows (on a wide iPad it may only gain a line).
    assert.ok(await ev(`(() => { const p = document.querySelector('.resumen'); return p.scrollHeight <= p.clientHeight + 1 && p.clientHeight > ${plegada.alto} })()`), 'con «Leer todo» se lee entera')
    assert.equal(await texto('.leer'), 'Plegar')
    await toca('.leer')
    assert.equal(await texto('.leer'), 'Leer todo')
  })
  // 5 Dec: with the hold-to-lift gesture the page froze whenever a finger paused while scrolling. His idea: the cards
  // move only in «Cambiar cenas» mode. Out of it, a swipe or a still finger moves nothing; in it, a card follows the
  // finger at once, the swaps stay on screen, and «Hecho» asks once and sends them together.
  await paso('fuera del modo las fichas no se mueven; con «Cambiar cenas» se arrastran y «Hecho» lo pide todo junto', async () => {
    const eventos = () => H.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.length
    const antes = eventos()
    const t = (type, x, y) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    await ev(`document.getElementById('cuerpo').scrollTop = 0`)
    const [ax, ay] = await centro('.dia', 2)
    await t('touchStart', ax, ay); for (let k = 1; k <= 8; k++) { await t('touchMove', ax + k * 4, ay - k * 25); await espera(16) } await t('touchEnd')
    await espera(400)
    const [bx, by] = await centro('.dia', 2)
    await t('touchStart', bx, by); await espera(800)
    assert.equal(await ev(`document.querySelectorAll('.dia.arrastra').length`), 0, 'fuera del modo, un dedo quieto levantó la ficha')
    await t('touchEnd'); await espera(400)
    await ev(`document.querySelector('[data-a="cierraDia"].cerrar')?.click(); 1`); await espera(300)
    assert.equal(eventos(), antes, 'fuera del modo se mandó un cambio')
    assert.equal(await ev(`getComputedStyle(document.querySelector('.dia')).touchAction`), 'pan-y', 'fuera del modo, la página se desliza sobre las fichas')
    await toca('[data-a="editar"]')
    assert.equal(await ev(`document.querySelector('[data-a="editar"]').textContent`), 'Hecho')
    assert.equal(await ev(`getComputedStyle(document.querySelector('.dia')).touchAction`), 'none')
    // Ronda 5 B: in this mode the week goes back to its order and nothing is faded (dragging needs it as it is).
    assert.ok(await ev(`(() => { const ds = [...document.querySelectorAll('.dia')]; return ds.every((d, i) => i === 0 || d.getBoundingClientRect().top >= ds[i - 1].getBoundingClientRect().top - 1) && ds.every((d) => Number(getComputedStyle(d).opacity) === 1) && !ds.some((d) => getComputedStyle(d).gridColumnStart === '1' && getComputedStyle(d).gridColumnEnd === '-1') })()`), 'en «Cambiar cenas», la semana en su orden y sin apagar')
    assert.ok(await ev(`!!document.querySelector('.editar-barra .ayuda')`), 'en «Cambiar cenas», la ayuda de arrastrar')
    const cena = (i) => ev(`document.querySelectorAll('.dia')[${i}].querySelector('.cn, .cl:last-of-type')?.textContent`)
    const [c2, c3] = [await cena(2), await cena(3)]
    const [x1, y1] = await centro('.dia', 2), [x2, y2] = await centro('.dia', 3)
    await t('touchStart', x1, y1); for (let k = 1; k <= 10; k++) { await t('touchMove', x1 + ((x2 - x1) * k) / 10, y1 + ((y2 - y1) * k) / 10); await espera(16) } await t('touchEnd'); await espera(500)
    assert.deepEqual([await cena(2), await cena(3)], [c3, c2], 'las cenas cambian en pantalla')
    assert.equal(await ev(`document.querySelectorAll('.dia.movida').length`), 2)
    assert.equal(eventos(), antes, 'en el modo no se manda nada hasta Hecho')
    await foto('3b-cambiando')
    await toca('[data-a="editar"]'); await espera(400)
    assert.match(await texto('.hoja.ver'), /¿Apuntar estos cambios\?/)
    await foto('3c-confirmar')
    await toca('[data-a="cambiaSi"]'); await espera(800)
    // 6 Dec: apuntados, not sent; they go with the rest on «Aplicar cambios».
    assert.equal(eventos(), antes, 'las cenas movidas no salen hasta «Aplicar cambios»')
    assert.match(await texto('.aplicar-barra'), /2 cambios sin enviar/)
    assert.equal(await ev(`document.querySelectorAll('.dia .et.apuntado').length`), 2)
    assert.equal(await ev(`document.querySelector('[data-a="editar"]').textContent`), 'Cambiar cenas', 'sale del modo')
    assert.equal(await ev(`document.querySelectorAll('.dia.movida').length`), 0)
  })
  // 5 Dec: a notice on the phone when Arzak changes the menu. The phone's push service is faked inside the page.
  await paso('activar avisos: pide permiso, se suscribe con la clave pública y deja la dirección en la hoja', async () => {
    await ev(`(() => {
      Object.defineProperty(Notification, 'requestPermission', { value: async () => 'granted', configurable: true })
      Object.defineProperty(navigator.serviceWorker, 'ready', { value: Promise.resolve({ pushManager: { getSubscription: async () => null, subscribe: async (o) => { window.__clave = o.applicationServerKey.length; return { toJSON: () => ({ endpoint: 'https://web.push.apple.com/prueba-123456', keys: { p256dh: 'p1', auth: 'a1' } }) } } } }), configurable: true })
    })()`)
    await toca('[data-a="avisos"]'); await espera(1200)
    assert.equal(await ev('window.__clave'), 65, 'la clave pública, en bytes')
    const v = H.get({ clave: 'pc-456', que: 'avisos' }).avisos
    assert.deepEqual([v.length, v[0].endpoint, v[0].por], [1, 'https://web.push.apple.com/prueba-123456', 'Ana'])
    assert.match(await texto('.avisos-si'), /Avisos activados en este móvil/)
    await foto('3c-avisos')
  })
  await paso('al tocar un día se abre con los ingredientes y los pasos de cada plato', async () => {
    await toca('.dia', 1)
    assert.match(await texto('.hoja.dia-abierto.ver'), /Martes 8/)
    assert.ok(await ev(`document.querySelectorAll('.hoja.dia-abierto .rec li').length`) > 4)
    await foto('4-dia')
  })
  const eventosDesde = (n) => H.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.slice(n)
  let antesDeAplicar = 0
  await paso('pedir un cambio: se apunta en el móvil, sin enviar', async () => {
    antesDeAplicar = H.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.length - 0
    await toca('.hoja.dia-abierto [data-a="hoja"]', 1)
    await toca('[data-a="chip"]', 2)
    await foto('5-cambio')
    await toca('[data-a="envia"]'); await espera(500)
    assert.equal(eventosDesde(antesDeAplicar).length, 0, 'apuntar no manda nada')
    assert.match(await texto('.hoja.dia-abierto'), /Apuntado, sin enviar: «Con pasta»/)
    assert.match(await texto('.aplicar-barra'), /3 cambios sin enviar/)
    await toca('.dia-abierto .cerrar'); await espera(400)
  })
  // 6 Dec, his ask: the changes of the week go together, once. Two moved dinners, a meal, two answers and a note wait in
  // the phone (even after reloading), approving waits for them, and «Aplicar cambios» sends the six in one go.
  await paso('contestar, anotar, aplicar todo junto y aprobar la semana', async () => {
    await toca('[data-a="resp"][data-i="0"][data-r="No"]')
    assert.equal(await ev(`document.querySelector('[data-a="resp"][data-i="0"][data-r="No"]').getAttribute('aria-pressed')`), 'true', 'el No no se marca al momento')
    await ev(`(() => { const f = document.querySelector('form[data-f="resp"][data-i="3"]'); f.r.value = 'Medio pollo y nata'; f.requestSubmit(); return 1 })()`); await espera(300)
    assert.match(await ev(`document.querySelectorAll('.pregunta')[3].textContent`), /Contestada: «Medio pollo y nata»sin enviar/)
    await ev(`(() => { const f = document.querySelector('form[data-f="nota"]'); f.t.value = 'El jueves viene la abuela a cenar'; f.requestSubmit() })()`); await espera(300)
    assert.match(await texto('.nota-extra'), /«El jueves viene la abuela a cenar»sin enviar/)
    assert.equal(eventosDesde(antesDeAplicar).length, 0, 'nada ha salido todavía')
    await cdp('Page.reload'); await espera(2500)
    assert.match(await texto('.aplicar-barra'), /6 cambios sin enviar/, 'lo apuntado sigue tras volver a abrir')
    await toca('[data-a="aprobar"]'); await espera(500)
    assert.ok(!H.get({ clave: 'casa-123' }).estado.aprobado, 'aprobó con cambios sin enviar')
    await toca('[data-a="verPend"]'); await espera(400)
    assert.equal(await ev(`document.querySelectorAll('.pend-hoja.ver .pend li').length`), 6)
    await foto('5b-sin-enviar')
    await toca('.pend-hoja.ver [data-a="aplicar"]'); await espera(4000)
    const evs = eventosDesde(antesDeAplicar)
    assert.deepEqual(evs.map((e) => e.tipo), ['cambio', 'cambio', 'cambio', 'respuesta', 'respuesta', 'nota'])
    assert.ok(evs.every((e) => e.datos.por === 'Ana'), 'con quién lo pidió')
    assert.deepEqual(evs.slice(0, 3).map((e) => e.datos.k).sort(), ['2026-12-08-cena', '2026-12-09-cena', '2026-12-10-cena'])
    assert.ok(evs.some((e) => e.datos.texto === 'Con pasta') && evs.some((e) => /^Poner aquí la cena del jueves 10: «/.test(e.datos.texto || '')))
    assert.equal(await ev(`document.querySelectorAll('.aplicar-barra').length`), 0, 'la barra se va')
    assert.equal(H.get({ clave: 'casa-123' }).estado.resp[3], 'Medio pollo y nata')
    assert.match(await ev(`document.querySelectorAll('.pregunta')[3].textContent`), /Contestada: «Medio pollo y nata»/)
    // 5 Dec, asked from home: answered questions stay answered when the app is opened again, struck through, still open to change.
    await cdp('Page.reload'); await espera(2500)
    const hecha = await ev(`(() => { const p = document.querySelectorAll('.pregunta')[0]; return [p.classList.contains('hecha'), getComputedStyle(p.querySelector('.q')).textDecorationLine, p.querySelector('.dicho')?.textContent, p.querySelector('input').placeholder] })()`)
    assert.deepEqual(hecha, [true, 'line-through', 'Contestada: «No»', 'Cambiar la respuesta'])
    assert.equal(await ev(`document.querySelectorAll('.pregunta')[1].classList.contains('hecha')`), false, 'una sin contestar no se tacha')
    await ev(`document.querySelectorAll('.pregunta')[0].scrollIntoView({ block: 'start' })`); await espera(300)
    await foto('6b-contestadas')
    // 5 Dec: under the questions, a box for anything else important for Arzak (sent above with the rest).
    assert.match(await texto('.nota-extra'), /Ana: «El jueves viene la abuela a cenar»/)
    await ev(`document.querySelector('.nota-extra').scrollIntoView({ block: 'center' })`); await espera(300)
    await foto('6c-nota')
    await toca('[data-a="aprobar"]'); await espera(800)
    assert.equal(H.get({ clave: 'casa-123' }).estado.aprobado.por, 'Ana')
    assert.match(await texto('.aprobado'), /Aprobada por Ana/)
    await foto('6-aprobada')
  })
  // His pick (5 Dec): a shopping list never shows a product twice: one view at a time, «Por plato | Por sección | Por súper».
  const repetidos = () => ev(`(() => { const n = {}; document.querySelectorAll('.lista .caja').forEach((b) => { n[b.dataset.id] = (n[b.dataset.id] || 0) + 1 }); return Object.values(n) })()`)
  await paso('la compra: un interruptor entre por plato y por pasillo; en pantalla, cada producto una sola vez', async () => {
    await toca('[data-a="vista"][data-v="compra"]')
    assert.equal(await ev(`document.querySelector('[data-a="vistaCompra"][aria-pressed="true"]').textContent`), 'Por plato')
    assert.equal(await ev(`document.querySelectorAll('details.seccion').length`), 0, 'los pasillos, solo en su vista')
    const veces = await repetidos()
    assert.ok(veces.length > 10 && veces.every((v) => v === 1), `repetidos por plato: ${veces.filter((v) => v > 1).length}`)
    await toca('[data-a="vistaCompra"][data-v="pasillo"]')
    assert.equal(await ev(`document.querySelectorAll('.grupo').length`), 0, 'los platos, solo en su vista')
    const enPasillos = await repetidos()
    assert.ok(enPasillos.every((v) => v === 1), 'repetidos por pasillo')
    assert.equal(enPasillos.length, veces.length, 'las dos vistas, con los mismos productos')
    assert.equal(await ev(`document.querySelectorAll('details.seccion .ast').length`), 0, 'el asterisco, solo por plato')
    await foto('7-pasillo')
    await cdp('Page.reload'); await espera(2500)
    assert.equal(await ev(`document.querySelector('[data-a="vistaCompra"][aria-pressed="true"]')?.textContent`), 'Por sección', 'recuerda la última vista')
    await toca('[data-a="vistaCompra"][data-v="plato"]')
    // His pick: a gold asterisk opens «también para…»; tapping the name still strikes (and the asterisk does not).
    assert.equal(await ev(`document.querySelectorAll('.grupo .tambien').length`), 0, 'nada de la línea larga')
    assert.ok(await ev(`document.querySelectorAll('.grupo .ast').length`) > 2)
    await foto('7-compra')
    const ida = await ev(`document.querySelector('.grupo .ast').dataset.id`)
    await toca('.grupo .ast'); await espera(500)
    assert.match(await texto('.tambien-hoja.ver'), /También para:/)
    assert.ok(await ev(`document.querySelectorAll('.tambien-hoja.ver li').length`) >= 1)
    assert.equal(H.get({ clave: 'casa-123' }).compra.find((x) => x.id === ida).tachado, false, 'el asterisco no tacha')
    await foto('7a-tambien')
    await toca('.tambien-hoja [data-a="cierraTambien"]'); await espera(400)
    assert.equal(await ev(`document.querySelector('.tambien-hoja.ver')`), null)
  })
  await paso('cambiar la cantidad: se toca, se escribe y llega a la hoja', async () => {
    const id = await ev(`document.querySelector('.grupo .item [data-a="cant"]').dataset.id`)
    await toca(`.grupo [data-a="cant"][data-id="${id}"]`); await espera(300)
    assert.equal(await ev(`document.activeElement?.name`), 'c', 'el campo, listo para escribir')
    await ev(`(() => { const f = document.querySelector('form[data-f="cant"]'); f.c.value = '3 kg'; f.requestSubmit() })()`); await espera(900)
    assert.equal(H.get({ clave: 'casa-123' }).compra.find((x) => x.id === id).cantidad, '3 kg')
    assert.equal(await ev(`document.querySelector('.grupo [data-a="cant"][data-id="${id}"]').textContent`), '3 kg')
    await foto('7b-cantidad')
  })
  await paso('marcar un producto lo deja tachado, no lo borra, y sale tachado también en la otra vista', async () => {
    const id = await ev(`document.querySelector('.item [data-a="tacha"]').dataset.id`)
    await toca('.item [data-a="tacha"]'); await espera(600)
    assert.equal(H.get({ clave: 'casa-123' }).compra.find((x) => x.id === id).tachado, true)
    assert.ok(await ev(`[...document.querySelectorAll('.item.hecho [data-id="${id}"]')].length >= 1`))
    assert.ok(await ev(`document.querySelectorAll('[data-a="tacha"][data-id="${id}"]').length >= 1`), 'sigue en la lista')
    await foto('8-tachado')
    await toca('[data-a="vistaCompra"][data-v="pasillo"]')
    await ev(`document.querySelectorAll('details.seccion').forEach((d) => { d.open = true }); 1`); await espera(300)
    assert.ok(await ev(`Boolean(document.querySelector('details.seccion .item.hecho [data-id="${id}"]'))`), 'tachado también por pasillo')
  })
  await paso('añadir algo dentro de su sección del súper', async () => {
    await ev(`document.querySelector('details.seccion[data-sec="Lácteos y huevos"]').open = true; 1`); await espera(300)
    await ev(`(() => { const f = document.querySelector('form[data-sec="Lácteos y huevos"]'); f.cosa.value = 'leche sin lactosa'; f.requestSubmit(); return 1 })()`); await espera(800)
    const x = H.get({ clave: 'casa-123' }).compra.find((y) => y.cosa === 'Leche sin lactosa')
    assert.deepEqual([x.seccion, x.de, x.por], ['Lácteos y huevos', 'casa', 'Ana'])
    assert.match(await texto('details.seccion[data-sec="Lácteos y huevos"]'), /Leche sin lactosa.*añadido por Ana/s)
    await foto('9-anadido')
  })
  // 10 Dec (web-design-guidelines review, his «arregla esas 5 cosas»).
  await paso('10 dic · lo que escribes sobrevive a un repintado; lo enviado no vuelve; casilla de 44 px; letra de 16; descartes con dos toques', async () => {
    const sel = 'form[data-f="anadir"]:not([data-sec]) input'
    await ev(`(() => { const i = document.querySelector('${sel}'); i.focus(); i.value = 'a medias'; i.setSelectionRange(2, 2); return 1 })()`)
    await ev(`document.querySelector('.tab[data-v="compra"]').click(); 1`); await espera(400)
    const tras = await ev(`(() => { const i = document.querySelector('${sel}'); return [i.value, document.activeElement === i, i.selectionStart] })()`)
    assert.deepEqual(tras, ['a medias', true, 2], 'el texto, el foco y el cursor siguen tras repintar')
    // A section's own field keeps its text in its own section, not in another one.
    await ev(`document.querySelector('details.seccion[data-sec="Panadería"]').open = true; 1`); await espera(200)
    await ev(`(() => { const i = document.querySelector('form[data-sec="Panadería"] input'); i.focus(); i.value = 'pan de'; return 1 })()`)
    await ev(`document.querySelector('.tab[data-v="compra"]').click(); 1`); await espera(400)
    assert.equal(await ev(`document.querySelector('form[data-sec="Panadería"] input').value`), 'pan de')
    assert.equal(await ev(`document.querySelector('${sel}').value`), '', 'el de arriba, vacío')
    // Sent: its text was added on purpose and stays gone.
    await ev(`(() => { const f = document.querySelector('form[data-f="anadir"]:not([data-sec])'); const i = f.querySelector('input'); i.focus(); i.value = 'servilletas'; f.requestSubmit(); return 1 })()`); await espera(900)
    assert.equal(await ev(`document.querySelector('${sel}').value`), '', 'lo enviado no se vuelve a escribir')
    // The tick box: a touch 8 px to its left, or in the gap before the name, still lands on it.
    const caja = await ev(`(() => { const c = document.querySelector('.item .caja'); const r = c.getBoundingClientRect(); const y = r.top + r.height / 2; const en = (x) => { const e = document.elementFromPoint(x, y); return e === c || c.contains(e) }; return [Math.round(r.width), en(r.left - 8), en(r.right + 6)] })()`)
    assert.deepEqual(caja, [24, true, true], `la casilla se ve igual y su zona táctil es mayor (${JSON.stringify(caja)})`)
    const css = fs.readFileSync(`${RAIZ}/app.css`, 'utf8')
    assert.match(css, /\.item form\.cant input\{[^}]*font:400 16px/, 'el campo de cantidad a 16 px: el iPhone no hace zoom')
    assert.match(css, /button:active:not\(:disabled\)\{opacity:\.62\}/, 'al tocar, el botón se nota')
    const js = fs.readFileSync(`${RAIZ}/app.js`, 'utf8')
    assert.match(js, /if \(a === 'vaciaPend'\) \{ if \(!seguro\(el\)\) return;/)
    assert.match(js, /if \(a === 'cambiaNo'\) \{ if \(!seguro\(el\)\) return;/)
    assert.match(js, /aviso\(`Quitado: \$\{x\.cosa\}`, 6000\)/, 'el deshacer de quitar dura seis segundos')
  })
  // 5 Dec, a fault he found: several things dictated in one go went in as one thing in Otros.
  await paso('dictar varias cosas de golpe: cada una aparte, con su cantidad y en su sección', async () => {
    const antes = H.get({ clave: 'casa-123' }).compra.length
    await ev(`(() => { const f = document.querySelector('form[data-f="anadir"]:not([data-sec])'); f.cosa.value = 'dos litros de leche, una barra de pan y papel higiénico también tomate frito y tomates'; f.requestSubmit() })()`); await espera(3500)
    const nuevas = H.get({ clave: 'casa-123' }).compra.slice(antes).map((x) => [x.cosa, x.cantidad, x.seccion])
    assert.deepEqual(nuevas, [['Leche', '2 litros', 'Lácteos y huevos'], ['Pan', '1 barra', 'Panadería'], ['Papel higiénico', '', 'Droguería y limpieza'], ['Tomate frito', '', 'Despensa'], ['Tomates', '', 'Fruta y verdura']])
    await ev(`(() => { const f = document.querySelector('form[data-f="anadir"]:not([data-sec])'); f.cosa.value = 'Cosa rara sin sección'; f.requestSubmit() })()`); await espera(1500)
    assert.equal(H.get({ clave: 'casa-123' }).compra.at(-1).seccion, 'Otros', 'lo que no conoce, a Otros')
  })
  await paso('quitar y deshacer', async () => {
    const id = await ev(`document.querySelector('.item [data-a="quita"]').dataset.id`)
    await toca('.item [data-a="quita"]'); await espera(700)
    assert.equal(H.get({ clave: 'casa-123' }).compra.find((x) => x.id === id).quitado, true)
    await foto('10-quitado')
    await ev(`[...document.querySelectorAll('#toast button')].find((b) => b.textContent === 'Deshacer')?.click(); 1`); await espera(700)
    assert.equal(H.get({ clave: 'casa-123' }).compra.find((x) => x.id === id).quitado, false)
  })
  await paso('Actualizar trae lo que cambió en la hoja (lo que tachó el otro móvil)', async () => {
    const x = H.get({ clave: 'casa-123' }).compra.find((y) => !y.tachado)
    H.post({ clave: 'casa-123', accion: 'compra', lunes: sem.lunes, op: 'tachar', id: x.id, por: 'Luis' })
    await toca('[data-a="act"]'); await espera(900)
    assert.ok(await ev(`document.querySelector('.item.hecho [data-id="${x.id}"]') !== null`))
  })
  // 5 Dec, Platos (ronda 3, his pick: P2 with P1's search): the real catalogue Arzak built, as the PC sends it.
  await paso('platos: el catálogo en fichas, buscar, filtrar, abrir con la receta, marcar, quitar, añadir y probar', async () => {
    const cat = JSON.parse(fs.readFileSync('C:/Users/alvar/Documents/JARVIS/registros/arzak/catalogo.json', 'utf8'))
    H.post({ clave: 'pc-456', accion: 'platos', platos: { catalogo: cat.catalogo, probar: [{ id: 'p-lubina-a-la-sal', nombre: 'Lubina a la sal', tipo: 'pescado', porque: 'Os gusta el pescado al horno y es de las fáciles.', cuando: 'cena', minutos: 35, estado: 'nueva' }] } })
    await toca('[data-a="vista"][data-v="platos"]'); await espera(1200)
    assert.equal(await ev(`document.querySelectorAll('.tab').length`), 4, 'cuatro pestañas abajo')
    const vivos = cat.catalogo.filter((p) => p.estado !== 'quitado').length
    assert.equal(await ev(`document.querySelectorAll('.ficha').length`), vivos)
    const cortados = await ev(`[...document.querySelectorAll('.ficha .nom')].filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).length`)
    assert.equal(cortados, 0, 'ningún plato cortado en sus fichas (su regla)')
    await foto('11-platos')
    await ev(`(() => { const i = document.getElementById('busca'); i.focus(); i.value = 'salmon'; i.dispatchEvent(new Event('input', { bubbles: true })) })()`); await espera(300)
    assert.deepEqual(await ev(`[...document.querySelectorAll('.ficha .nom')].map((e) => e.textContent)`), ['Salmón con soja y miel'], 'busca sin acentos')
    assert.equal(await ev(`document.activeElement?.id`), 'busca', 'el teclado sigue abierto')
    await ev(`(() => { const i = document.getElementById('busca'); i.value = 'garbanzo'; i.dispatchEvent(new Event('input', { bubbles: true })) })()`); await espera(300)
    assert.ok((await ev(`[...document.querySelectorAll('.ficha .nom')].map((e) => e.textContent).join('|')`)).includes('Pavo con garbanzos'), 'busca también por ingrediente')
    await ev(`(() => { const i = document.getElementById('busca'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })) })()`); await espera(300)
    await toca('[data-a="filtro"][data-v="cena"]')
    assert.ok(!(await ev(`[...document.querySelectorAll('.ficha .m3.cc')].some((e) => e.textContent === 'Comida')`)), 'con «Cena», ningún plato solo de comida')
    await toca('[data-a="filtro"][data-v="cena"]')
    const id = await ev(`document.querySelector('.ficha').dataset.id`)
    await toca('.ficha'); await espera(500)
    assert.match(await texto('.plato-abierto.ver'), /Ingredientes[\s\S]*Pasos/, 'la ficha abre con su receta')
    await foto('12-plato')
    await toca('.plato-abierto [data-a="marca"][data-campo="ninos"][data-v="true"]'); await espera(800)
    assert.equal(H.get({ clave: 'casa-123', que: 'platos' }).platos.catalogo.find((x) => x.id === id).ninos, true)
    // 6 Dec, E31: plato único in the ficha, its mark on the card and its filter.
    await toca('.plato-abierto [data-a="marca"][data-campo="unico"][data-v="true"]'); await espera(800)
    assert.equal(H.get({ clave: 'casa-123', que: 'platos' }).platos.catalogo.find((x) => x.id === id).unico, true)
    assert.equal(await ev(`document.querySelector('.plato-abierto [data-campo="unico"][data-v="true"]').getAttribute('aria-pressed')`), 'true')
    await foto('12b-plato-unico')
    await toca('.plato-abierto [data-a="cierraPlato"]'); await espera(400)
    await toca('[data-a="filtro"][data-v="unico"]')
    const unicos = H.get({ clave: 'casa-123', que: 'platos' }).platos.catalogo.filter((x) => x.estado !== 'quitado' && x.unico === true).length
    assert.equal(await ev(`document.querySelectorAll('.ficha').length`), unicos, 'el filtro deja solo los platos únicos')
    assert.equal(await ev(`[...document.querySelectorAll('.ficha')].every((f) => f.querySelector('.m3.un')?.textContent === 'Plato único')`), true, 'cada uno con su marca')
    await toca('[data-a="filtro"][data-v="unico"]')
    await toca(`.ficha[data-id="${id}"]`); await espera(500)
    await toca('.plato-abierto [data-a="quitarPlato"]'); await espera(800)
    assert.equal(H.get({ clave: 'casa-123', que: 'platos' }).platos.catalogo.find((x) => x.id === id).estado, 'quitado')
    assert.equal(await ev(`document.querySelectorAll('.ficha').length`), vivos - 1)
    await ev(`(() => { const f = document.querySelector('form[data-f="anadirPlato"]'); f.plato.value = 'pollo al ajillo'; f.requestSubmit() })()`); await espera(900)
    assert.ok(H.get({ clave: 'casa-123', que: 'platos' }).platos.catalogo.some((x) => x.nombre === 'Pollo al ajillo' && x.estado === 'nuevo'))
    await toca('[data-a="seg"][data-v="probar"]')
    assert.match(await texto('.reco'), /Lubina a la sal[\s\S]*Os gusta el pescado al horno/)
    await foto('13-probar')
    await toca('[data-a="probarPlato"][data-v="probar"]'); await espera(800)
    const ev2 = H.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.at(-1)
    assert.deepEqual([ev2.tipo, ev2.datos.op, ev2.datos.nombre], ['plato', 'probar', 'Lubina a la sal'])
    assert.match(await texto('.reco'), /Pedido a Arzak: lo pone esta semana/)
    await toca('[data-a="vista"][data-v="comparador"]')
    assert.match(await texto('.igual'), /se enciende con vuestros tickets/)
  })
  // 6 Dec: on a 390-wide iPhone the X of a ficha was hard to hit. Opened on the dish with the longest name, the X keeps
  // its 44×44 and stays in sight when the recipe is scrolled.
  await paso('la X de una ficha: 44×44 con el nombre más largo, y a la vista al bajar por la receta', async () => {
    await toca('[data-a="vista"][data-v="platos"]'); await espera(800)
    await toca('[data-a="seg"][data-v="cat"]'); await espera(300)
    // By kind (6 Dec): «Pescado» leaves only fish; with «Carne» too, both; off again, all.
    const tipos = () => ev(`[...new Set([...document.querySelectorAll('.ficha .tipo')].map((e) => e.textContent))].sort().join(',')`)
    const todas = await ev(`document.querySelectorAll('.ficha').length`)
    await toca('[data-a="tipo"][data-v="pescado"]')
    assert.equal(await tipos(), 'pescado', 'con «Pescado», solo pescado')
    await foto('11b-platos-pescado')
    await toca('[data-a="tipo"][data-v="carne"]')
    assert.equal(await tipos(), 'carne,pescado', 'con los dos, carne y pescado')
    await toca('[data-a="tipo"][data-v="pescado"]'); await toca('[data-a="tipo"][data-v="carne"]')
    assert.equal(await ev(`document.querySelectorAll('.ficha').length`), todas, 'sin tipos, todas')
    const largo = await ev(`(() => { const fs = [...document.querySelectorAll('.ficha')]; const n = (f) => f.querySelector('.nom').textContent.length; return fs.indexOf([...fs].sort((a, b) => n(b) - n(a))[0]) })()`)
    assert.ok(largo >= 0, 'hay fichas')
    await toca('.ficha', largo); await espera(500)
    const medir = () => ev(`(() => { const b = document.querySelector('.plato-abierto.ver .cerrar'); const r = b.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), suya: b === h || b.contains(h) } })()`)
    let m = await medir()
    assert.ok(m.w >= 44 && m.h >= 44, `la X mide ${m.w}×${m.h}`)
    assert.ok(m.suya, 'el centro de la X es la X')
    await ev(`document.querySelector('.plato-abierto.ver').scrollTop = 9999; 1`); await espera(300)
    m = await medir()
    assert.ok(m.top >= 0 && m.top < 140 && m.suya, `al bajar, la X sigue arriba y se puede tocar (top ${m.top})`)
    await foto('12b-plato-x-al-bajar')
    await ev(`document.querySelector('.plato-abierto.ver .cerrar').click(); 1`); await espera(400)
    assert.equal(await ev(`document.querySelectorAll('.plato-abierto.ver').length`), 0, 'la X cierra la ficha')
    // A day is long (two meals with their recipes): scrolled to the end, its X is still at the top and closes it.
    await toca('[data-a="vista"][data-v="menu"]'); await espera(500)
    await toca('.dia', 1); await espera(500)
    await ev(`document.querySelector('.dia-abierto.ver').scrollTop = 9999; 1`); await espera(300)
    // At the end of what it can scroll (10 Dec: on the upright iPad a day scrolls less than 300 px, so the old «> 300»
    // failed and took the next five steps with it; the app was fine).
    const s = await ev(`(() => { const e = document.querySelector('.dia-abierto.ver'); return { top: e.scrollTop, max: e.scrollHeight - e.clientHeight } })()`)
    console.log(`     el día: baja ${Math.round(s.top)} de ${Math.round(s.max)} px`)
    assert.ok(s.max > 0 && s.top >= s.max - 2, `el día se ha desplazado hasta el final (${Math.round(s.top)} de ${Math.round(s.max)})`)
    const d = await ev(`(() => { const b = document.querySelector('.dia-abierto.ver .cerrar'); const r = b.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: Math.round(r.width), top: Math.round(r.top), suya: b === h || b.contains(h) } })()`)
    assert.ok(d.w >= 44 && d.top >= 0 && d.top < 140 && d.suya, `la X del día, a la vista al bajar (${JSON.stringify(d)})`)
    await foto('4b-dia-x-al-bajar')
    await ev(`document.querySelector('.dia-abierto.ver .cerrar').click(); 1`); await espera(400)
    assert.equal(await ev(`document.querySelectorAll('.dia-abierto.ver').length`), 0, 'la X cierra el día')
    await toca('[data-a="vista"][data-v="comparador"]'); await espera(500)
  })
  // 5 Dec, «Subir ticket» (A1): a real photo through the button, made smaller, to the sheet's Drive folder.
  await paso('subir ticket: la foto llega, reducida a JPEG, a la carpeta de tickets, con quién la subió', async () => {
    const archivo = `${OUT}/11-platos.png`
    const { root } = (await cdp('DOM.getDocument')).result
    const { nodeId } = (await cdp('DOM.querySelector', { nodeId: root.nodeId, selector: '#ticket' })).result
    await cdp('DOM.setFileInputFiles', { nodeId, files: [archivo.replace(/\//g, '\\')] })
    for (let i = 0; i < 20 && !(H.carpetas.get('Arzak · tickets')?.archivos.length); i++) await espera(300)
    const a = H.carpetas.get('Arzak · tickets').archivos
    assert.equal(a.length, 1)
    assert.equal(a[0].b.mime, 'image/jpeg', 'reducida a JPEG')
    assert.ok(a[0].b.bytes.length > 5000 && a[0].b.bytes.length < fs.statSync(archivo).size, 'más pequeña que la foto')
    const ev = H.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.at(-1)
    assert.deepEqual([ev.tipo, ev.datos.por], ['ticket', 'Ana'])
    await espera(600)
    assert.match(await texto('.ticket'), /Subir ticket/, 'el botón vuelve a estar listo')
    await foto('14-comparador')
  })
  // 6 Dec, El comparador (A1): the month per supermarket, a suggestion accepted, «Esta semana» from the despensa.
  // Made-up figures only: this repository is public, and their real spending never goes in it.
  await paso('comparador: el mes por súper, aceptar una sugerencia y «Esta semana» desde la despensa', async () => {
    H.post({ clave: 'pc-456', accion: 'comparador', comparador: {
      mes: { mes: '2026-01', etiqueta: 'enero de 2026', total: 412.3, porSuper: { Mercadona: 300, 'Ahorramás': 70, Alcampo: 42.3 } },
      ahorrado: 0,
      sugerencias: [{ id: 'prueba-fruta@Alcampo', tipo: 'otro súper', super: 'Alcampo', titulo: 'Fruta de prueba', texto: 'En Alcampo está a 1,00 €/kg; la última vez la pagasteis a 2,00 €/kg en Mercadona.', ahorroMes: 1.5, estado: 'nueva' }],
      ofertas: [{ nombre: 'Producto de prueba', producto: 'MARCA Producto de prueba 1 l', precio: 3.33, super: 'Alcampo' }],
      despensa: [{ id: 'prueba-despensa', nombre: 'Cosa de prueba', seccion: 'Lácteos y huevos', cadaDias: 14, ultima: '2026-01-01', pasan: 16, toca: true }],
    } })
    await toca('[data-a="act"]'); await espera(1500)
    assert.match(await texto('.mes'), /enero de 2026[\s\S]*412,30 €[\s\S]*Mercadona[\s\S]*300,00 €/)
    assert.equal(await ev(`document.querySelectorAll('.barra-mes i').length`), 3)
    assert.match(await texto('.ofertas'), /Producto de prueba[\s\S]*3,33 €/)
    await foto('15-comparador')
    await toca('[data-a="sugerencia"][data-v="aceptar"]'); await espera(900)
    assert.equal(H.get({ clave: 'casa-123', que: 'comparador' }).comparador.sugerencias[0].estado, 'aceptada')
    assert.match(await texto('.sug'), /Aceptada: Arzak la pone así en la compra/)
    await toca('[data-a="reponer"]'); await espera(900)
    const x = H.get({ clave: 'casa-123' }).compra.at(-1)
    assert.deepEqual([x.cosa, x.seccion, x.de], ['Cosa de prueba', 'Lácteos y huevos', 'despensa'])
    assert.match(await texto('.desp'), /En la compra/)
  })
  // 6 Dec, his yes: four sizes at a time, «Sí», «Otro tamaño» or «No lo sé». Made-up products (public repo).
  await paso('el tamaño: «Sí» al propuesto, otro escrito (lo mal escrito avisa y no se envía) y «No lo sé»; cada uno llega a la hoja', async () => {
    const c = H.get({ clave: 'casa-123', que: 'comparador' }).comparador
    H.post({ clave: 'pc-456', accion: 'comparador', comparador: { ...c, tamanosQuedan: 5, tamanos: [
      { id: 'prueba-a', nombre: 'Producto A', propuesta: '450 g', producto: 'MARCA Producto A 450 g', estado: 'nueva' },
      { id: 'prueba-b', nombre: 'Producto B', propuesta: '1 l', producto: 'MARCA Producto B 1 l', estado: 'nueva' },
      { id: 'prueba-c', nombre: 'Producto C', propuesta: '250 g', producto: 'MARCA Producto C 250 g', estado: 'nueva' },
    ] } })
    await toca('[data-a="act"]'); await espera(1500)
    assert.match(await ev(`[...document.querySelectorAll('h2.tit')].map((h) => h.textContent).join('|')`), /¿De qué tamaño lo compráis\? 3 de 8/)
    assert.equal(await ev(`document.querySelectorAll('.sug.tam').length`), 3)
    assert.match(await texto('.sug.tam'), /Producto A[\s\S]*En Ahorramás: 450 g/)
    await ev(`document.querySelector('.sug.tam').scrollIntoView({ block: 'center' })`); await espera(300)
    await foto('16-tamanos')
    await toca('[data-a="tamano"][data-id="prueba-a"][data-v="si"]'); await espera(900)
    let t = H.get({ clave: 'casa-123', que: 'comparador' }).comparador.tamanos
    assert.deepEqual([t[0].estado, t[0].formato], ['si', '450 g'])
    assert.equal(await ev(`document.querySelectorAll('.sug.tam').length`), 2, 'la contestada se va')
    await toca('[data-a="tamano"][data-id="prueba-b"][data-v="otro"]'); await espera(300)
    assert.equal(await ev(`document.activeElement?.name`), 't', 'la caja, lista para escribir')
    await ev(`(() => { const f = document.querySelector('form[data-f="tamano"]'); f.t.value = 'grande'; f.requestSubmit() })()`); await espera(500)
    assert.match(await texto('.tam-mal'), /cifra y la unidad/)
    assert.equal(H.get({ clave: 'casa-123', que: 'comparador' }).comparador.tamanos[1].estado, 'nueva', 'lo mal escrito no se envía')
    await foto('17-tamano-otro')
    await ev(`(() => { const f = document.querySelector('form[data-f="tamano"]'); f.t.value = '1,5L'; f.requestSubmit() })()`); await espera(900)
    t = H.get({ clave: 'casa-123', que: 'comparador' }).comparador.tamanos
    assert.deepEqual([t[1].estado, t[1].formato], ['otro', '1,5 l'])
    await toca('[data-a="tamano"][data-id="prueba-c"][data-v="nose"]'); await espera(900)
    t = H.get({ clave: 'casa-123', que: 'comparador' }).comparador.tamanos
    assert.deepEqual([t[2].estado, t[2].formato], ['nose', null])
    assert.equal(await ev(`document.querySelectorAll('.sug.tam').length`), 0)
    const evs = H.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.filter((e) => e.tipo === 'tamano')
    assert.deepEqual(evs.map((e) => e.datos.op), ['si', 'otro', 'nose'])
  })
  // 7 Dec, his pick (B «Dibujos que cuentan»): the month's report as a short film of line drawings, last in the
  // comparador, from the script the PC fills (informe.guion). Made-up figures only (public repo).
  await paso('el informe del mes, animado: al final del comparador, arranca al verse, pausa, pasa de escena, el resumen; sin guion, una línea', async () => {
    const c = H.get({ clave: 'casa-123', que: 'comparador' }).comparador
    const guion = { version: 1, mes: '2026-01', periodo: '5 ene – 3 feb 2026', escenas: [
      { id: 'portada', tipo: 'portada', dur: 5, titulo: 'Vuestra compra de enero', sub: 'Del 5 de enero al 3 de febrero', linea: 'Una prueba.' },
      { id: 'total', tipo: 'contador', dur: 8, antes: 'Este mes gastasteis', cifra: 100, tickets: 3, dias: 2, datos: [{ k: 'A la semana', n: 23, dec: 0, pre: 'unos ' }, { k: 'Por ticket, de media', n: 33.33, dec: 2, pre: '' }] },
      { id: 'supers', tipo: 'reparto', dur: 8, titulo: 'Casi todo, en Mercadona', partes: [{ nombre: 'Mercadona', eur: 70, pct: 70, tickets: 2 }, { nombre: 'Alcampo', eur: 30, pct: 30, tickets: 1 }], frase: 'Una frase de prueba.' },
      { id: 'repetidos', tipo: 'repetidos', dur: 9, titulo: 'Lo que más repetís', items: [{ nombre: 'Pipas de prueba', veces: 3, unidad: 'bolsas', eur: 4, icono: 'bolsa' }], frase: 'Otra frase.' },
      { id: 'idea', tipo: 'texto', dur: 6, titulo: 'Una idea <sin dibujo>', frase: 'Llegará con su dibujo.' },
    ], resumen: { titulo: 'Enero, en corto', puntos: [{ k: 'Gastado', v: '100,00 €', d: '3 tickets en 2 días' }] } }
    H.post({ clave: 'pc-456', accion: 'comparador', comparador: { ...c, informe: { desde: '2026-01-05', hasta: '2026-02-03', guion } } })
    await toca('[data-a="act"]'); await espera(1500)
    assert.ok(await ev(`(() => { const l = document.querySelector('.lista'); return l.lastElementChild.classList.contains('informe-anim') && Boolean(l.lastElementChild.querySelector('.iv')) })()`), 'el informe va el último')
    assert.equal(await ev(`document.querySelectorAll('.itipo, .ical, .irep').length`), 0, 'nada de la vista vieja')
    await ev(`document.querySelector('.iv').scrollIntoView({ block: 'end' })`); await espera(1500)
    let e = await ev('ArzakInforme.reproductor.estado()')
    assert.ok(e.visto && e.sonando && e.t > 500 && e.total === 5, `arranca al verse ${JSON.stringify(e)}`)
    const tocaCaja = async (fx) => { const r = await ev(`(() => { const r = document.querySelector('.iv').getBoundingClientRect(); return [r.x + r.width * ${fx}, r.y + r.height * 0.55] })()`); await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r[0], y: r[1] }] }); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await espera(300) }
    await tocaCaja(0.5)
    e = await ev('ArzakInforme.reproductor.estado()')
    assert.equal(e.sonando, false, 'el centro pausa')
    await tocaCaja(0.9)
    assert.equal((await ev('ArzakInforme.reproductor.estado()')).escena, 1, 'el lado derecho pasa')
    await ev('ArzakInforme.reproductor.ir(3, 9000)'); await espera(200)
    assert.match(await texto('.iv-escena'), /Pipas ×3[\s\S]*4,00/)
    assert.doesNotMatch(await texto('.iv-escena'), /días/, 'veces compradas, no días')
    await foto('15b-informe')
    await ev('ArzakInforme.reproductor.ir(4, 6000)'); await espera(200)
    assert.match(await texto('.iv-txt h2'), /Una idea <sin dibujo>/, 'el texto del guion, escapado')
    await ev('ArzakInforme.reproductor.fin()'); await espera(700)
    assert.match(await texto('.iv-fin'), /Enero, en corto[\s\S]*100,00 €[\s\S]*Volver a ver/)
    await foto('15c-informe-resumen')
    // an older comparador, without the script: a short line, never the old charts
    H.post({ clave: 'pc-456', accion: 'comparador', comparador: { ...c, informe: { desde: '2026-01-05', hasta: '2026-02-03', total: 100, porTipo: [{ tipo: 'Carne', eur: 100, pct: 100 }] } } })
    await toca('[data-a="act"]'); await espera(1500)
    assert.equal(await texto('.informe-anim'), 'El informe animado llega con el próximo cálculo del comparador.')
  })
  // 6 Dec, his idea: «Por súper», a block per shop with its sections; what goes elsewhere is tagged in the other views.
  await paso('por súper: lo de una sugerencia aceptada va a su súper, cada cosa una vez, con su etiqueta en las otras vistas', async () => {
    const lista = H.get({ clave: 'casa-123' }).compra.filter((x) => !x.quitado)
    const cosa = lista.find((x) => /^[A-Za-zÁÉÍÓÚáéíóúñ]{5,}/.test(x.cosa))
    const clave = cosa.cosa.split(/\s+/)[0].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    const c = H.get({ clave: 'casa-123', que: 'comparador' }).comparador
    H.post({ clave: 'pc-456', accion: 'comparador', comparador: { ...c, sugerencias: [{ id: 'prueba@Alcampo', tipo: 'otro súper', super: 'Alcampo', titulo: 'Prueba', texto: 'Prueba', ahorroMes: 1, estado: 'aceptada', claves: [clave] }] } })
    await toca('[data-a="vista"][data-v="compra"]'); await toca('[data-a="act"]'); await espera(1500)
    await toca('[data-a="vistaCompra"][data-v="super"]'); await espera(800)
    assert.deepEqual(await ev(`[...document.querySelectorAll('[data-a="vistaCompra"]')].map((b) => b.textContent)`), ['Por plato', 'Por sección', 'Por súper'])
    assert.deepEqual(await ev(`[...document.querySelectorAll('.super-t')].map((h) => h.firstChild.textContent)`), ['Mercadona', 'Alcampo'])
    assert.ok(await ev(`Boolean([...document.querySelectorAll('.super')][1].querySelector('.caja[data-id="${cosa.id}"]'))`), 'la cosa, en el bloque de Alcampo')
    assert.equal(await ev(`(() => { const n = {}; document.querySelectorAll('.lista .caja').forEach((b) => { n[b.dataset.id] = (n[b.dataset.id] || 0) + 1 }); return Object.values(n).every((v) => v === 1) })()`), true, 'cada cosa una sola vez')
    await ev(`document.querySelectorAll('.super details').forEach((d) => { d.open = true }); 1`); await espera(300)
    await foto('16-por-super')
    await toca('[data-a="vistaCompra"][data-v="plato"]')
    assert.match(await ev(`[...document.querySelectorAll('.item')].find((i) => i.querySelector('.caja[data-id="${cosa.id}"]'))?.querySelector('.en-super')?.textContent || ''`), /Alcampo/, 'su etiqueta en «Por plato»')
  })
  console.log('errores de la página:', errores.length ? errores : 'ninguno')
  if (errores.length) mal.push('errores de la página')
  ws.close()
} finally {
  try { process.kill(ch.pid) } catch {}
  srv.close()
}
console.log(`\n${ok} ok, ${mal.length} mal`)
if (mal.length) process.exit(1)

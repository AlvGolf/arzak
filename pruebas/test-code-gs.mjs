// The Apps Script (apps-script/Code.gs) run in node with a fake spreadsheet: keys, the week from the PC, what Ana
// does (approve, change, answer, the shopping), the events the PC collects, a stale app, long JSON in chunks.
// Uso: node pruebas/test-code-gs.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function hojaFalsa() {
  const hojas = new Map()
  const hoja = (nombre) => {
    const filas = []
    return { filas, appendRow: (r) => filas.push(r.map((x) => x)), deleteRow: (i) => filas.splice(i - 1, 1), setFrozenRows() {}, getDataRange: () => ({ getValues: () => filas.map((r) => [...r]) }) }
  }
  return { hojas, ss: { getSheetByName: (n) => hojas.get(n) ?? null, insertSheet: (n) => { const h = hoja(n); hojas.set(n, h); return h } } }
}
function cargar(props = { CLAVE_CASA: 'casa-123', CLAVE_PC: 'pc-456', NOMBRES: 'Ana,Luis', NOMBRE_PC: 'Luis', DIARIO: 'Luis' }) {
  const f = hojaFalsa()
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => f.ss },
    ContentService: { createTextOutput: (t) => ({ t, setMimeType() { return this } }), MimeType: { JSON: 'json' } },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null }) },
    JSON, Date, Number, String, Math, Error,
  }
  vm.createContext(ctx)
  vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), ctx)
  const get = (p) => JSON.parse(ctx.doGet({ parameter: p }).t)
  const post = (d) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(d) } }).t)
  return { ctx, f, get, post }
}
let ok = 0
const mal = []
const check = (n, fn) => {
  try {
    fn()
    ok++
    console.log('ok', n)
  } catch (e) {
    mal.push(n)
    console.log('MAL', n, '\n ', e.message)
  }
}
const L = '2026-12-07'
const SEMANA = { lunes: L, titulo: 'Semana del 7 al 13 de diciembre 2026', preguntas: ['¿Cenáis en casa el miércoles?'], dias: { [L]: { cena: { platos: [{ nombre: 'Merluza' }] } } } }
const COMPRA = [{ id: 'a1', cosa: 'Merluza', cantidad: '800 g', seccion: 'Pescadería', platos: ['Merluza'] }, { id: 'a2', cosa: 'Patatas', cantidad: '3 kg', seccion: 'Fruta y verdura', platos: ['Merluza'] }]

check('sin la clave buena no se lee ni se escribe nada', () => {
  const a = cargar()
  assert.deepEqual(a.get({}), { ok: false, error: 'clave' })
  assert.deepEqual(a.get({ clave: 'otra' }), { ok: false, error: 'clave' })
  assert.equal(a.post({ clave: 'nada', accion: 'aprobar' }).error, 'clave')
  const sinProps = cargar({})
  assert.equal(sinProps.get({ clave: '' }).error, 'clave', 'sin claves puestas, nadie entra')
})

check('la semana la escribe solo el PC; la app la lee entera', () => {
  const a = cargar()
  assert.equal(a.post({ clave: 'casa-123', accion: 'semana', semana: SEMANA, compra: COMPRA }).error, 'clave')
  const r = a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  assert.deepEqual(r, { ok: true, version: 1 })
  const t = a.get({ clave: 'casa-123' })
  assert.equal(t.semana.lunes, L)
  assert.deepEqual(t.compra.map((x) => [x.id, x.cosa, x.de, x.tachado]), [['a1', 'Merluza', 'arzak', false], ['a2', 'Patatas', 'arzak', false]])
  assert.equal(t.version, 1)
})

check('Ana aprueba (una vez), pide un cambio y contesta: todo queda en el estado y en eventos', () => {
  const a = cargar()
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  const r = a.post({ clave: 'casa-123', accion: 'aprobar', lunes: L, por: 'Luis' })
  assert.equal(r.estado.aprobado.por, 'Luis', 'la app es de los dos: apunta quién aprobó')
  a.post({ clave: 'casa-123', accion: 'aprobar', lunes: L })
  a.post({ clave: 'casa-123', accion: 'cambio', lunes: L, k: '2026-12-10-cena', texto: 'mejor pasta', por: 'Ana' })
  a.post({ clave: 'casa-123', accion: 'respuesta', lunes: L, i: 0, r: 'No, cenamos fuera' })
  const t = a.get({ clave: 'casa-123' })
  assert.equal(t.estado.cambios['2026-12-10-cena'], 'mejor pasta')
  assert.equal(t.estado.resp[0], 'No, cenamos fuera')
  assert.equal(a.get({ clave: 'casa-123', que: 'eventos' }).error, 'clave', 'los eventos, solo el PC')
  const ev = a.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos
  assert.deepEqual(ev.map((e) => e.tipo), ['aprobar', 'cambio', 'respuesta'], 'aprobar dos veces apunta una')
  assert.equal(ev[2].datos.pregunta, '¿Cenáis en casa el miércoles?')
  assert.equal(ev[1].datos.por, 'Ana')
  assert.equal(ev[2].datos.por, 'alguien de casa', 'sin nombre, no se inventa')
  assert.deepEqual(a.get({ clave: 'pc-456', que: 'eventos', desde: ev[1].n }).eventos.map((e) => e.tipo), ['respuesta'])
})

// 5 Dec: Arzak redid the week with its questions in another order and her «Sí» showed under another question.
check('rehecha la semana con las preguntas en otro orden, cada respuesta sigue con su pregunta', () => {
  const a = cargar()
  const S1 = { ...SEMANA, preguntas: ['¿Cenáis en casa el miércoles?', '¿Sonia cena el jueves?', '¿Qué hay en la nevera?'] }
  a.post({ clave: 'pc-456', accion: 'semana', semana: S1, compra: COMPRA })
  a.post({ clave: 'casa-123', accion: 'respuesta', lunes: L, i: 0, r: 'Sí' })
  a.post({ clave: 'casa-123', accion: 'respuesta', lunes: L, i: 2, r: 'Pollo' })
  const S2 = { ...SEMANA, preguntas: ['¿Qué se cenó el domingo?', '¿Sonia cena el jueves?', '¿Cenáis en casa el miércoles?'] }
  a.post({ clave: 'pc-456', accion: 'semana', semana: S2, compra: COMPRA })
  assert.deepEqual(a.get({ clave: 'casa-123' }).estado.resp, { 2: 'Sí' }, 'el Sí, con su pregunta; la de la nevera ya no está')
})

check('avisos al móvil: cada móvil deja su dirección (sin repetir); solo el PC las lee y quita las caducadas', () => {
  const a = cargar()
  const sub = (n) => ({ endpoint: `https://web.push.apple.com/abc${n}xyz`, keys: { p256dh: `p${n}`, auth: `a${n}` } })
  assert.equal(a.post({ clave: 'casa-123', accion: 'aviso', sub: sub(1), por: 'Ana' }).ok, true, 'sin semana también')
  a.post({ clave: 'casa-123', accion: 'aviso', sub: sub(1), por: 'Ana' })
  a.post({ clave: 'casa-123', accion: 'aviso', sub: sub(2), por: 'Luis' })
  assert.equal(a.get({ clave: 'casa-123', que: 'avisos' }).error, 'clave', 'las direcciones, solo el PC')
  assert.equal(a.get({ clave: 'casa-123' }).avisos, undefined, 'ni en lo que lee la app')
  const v = a.get({ clave: 'pc-456', que: 'avisos' }).avisos
  assert.deepEqual(v.map((x) => [x.endpoint.slice(-6), x.por]), [['bc1xyz', 'Ana'], ['bc2xyz', 'Luis']])
  assert.match(a.post({ clave: 'casa-123', accion: 'aviso', sub: { endpoint: 'http://mal' } }).error, /sin dirección/)
  assert.equal(a.post({ clave: 'casa-123', accion: 'avisoFuera', endpoint: sub(1).endpoint }).error, 'clave')
  a.post({ clave: 'pc-456', accion: 'avisoFuera', endpoint: sub(1).endpoint })
  assert.equal(a.get({ clave: 'pc-456', que: 'avisos' }).avisos.length, 1)
})

check('una nota para Arzak: queda en el estado (con quién) y en eventos; vacía, no', () => {
  const a = cargar()
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  const r = a.post({ clave: 'casa-123', accion: 'nota', lunes: L, texto: 'El jueves viene la abuela a cenar', por: 'Ana' })
  assert.deepEqual(r.estado.notas.map((n) => [n.texto, n.por]), [['El jueves viene la abuela a cenar', 'Ana']])
  const ev = a.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.at(-1)
  assert.deepEqual([ev.tipo, ev.datos.texto, ev.datos.por], ['nota', 'El jueves viene la abuela a cenar', 'Ana'])
  assert.match(a.post({ clave: 'casa-123', accion: 'nota', lunes: L, texto: '  ' }).error, /vacía/)
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  assert.equal(a.get({ clave: 'casa-123' }).estado.notas.length, 1, 'la misma semana rehecha conserva las notas')
})

check('la compra: tachar, destachar, añadir, quitar y cambiar cantidad', () => {
  const a = cargar()
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'tachar', id: 'a1' })
  a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'anadir', cosa: 'Leche', cantidad: '6 l' })
  a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'quitar', id: 'a2' })
  const t = a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'cantidad', id: 'a1', cantidad: '1 kg' })
  assert.equal(t.compra.find((x) => x.id === 'a1').tachado, true)
  assert.equal(t.compra.find((x) => x.id === 'a1').cantidad, '1 kg')
  assert.equal(t.compra.find((x) => x.id === 'a2').quitado, true)
  assert.equal(a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'reponer', id: 'a2' }).compra.find((x) => x.id === 'a2').quitado, false, 'deshacer un quitar')
  assert.equal(t.compra.find((x) => x.cosa === 'Leche').de, 'casa')
  assert.equal(a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'tachar', id: 'no-existe' }).error, 'ya no está')
})

check('una app con la semana vieja no cambia la nueva; la misma semana rehecha conserva lo suyo', () => {
  const a = cargar()
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'tachar', id: 'a2' })
  a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'anadir', cosa: 'Pan' })
  a.post({ clave: 'casa-123', accion: 'aprobar', lunes: L })
  // Arzak rehace la misma semana tras un cambio: lo tachado y lo de Ana siguen; hay que volver a aprobar.
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: [...COMPRA, { id: 'a3', cosa: 'Espaguetis', cantidad: '500 g', seccion: 'Despensa', platos: ['Pasta'] }] })
  const t = a.get({ clave: 'casa-123' })
  assert.equal(t.compra.find((x) => x.cosa === 'Patatas').tachado, true)
  assert.ok(t.compra.find((x) => x.cosa === 'Pan' && x.de === 'casa'))
  assert.equal(t.estado.aprobado, null)
  assert.equal(t.version, 2)
  // Una semana nueva empieza limpia, y una app abierta en la vieja recibe «otra semana».
  a.post({ clave: 'pc-456', accion: 'semana', semana: { ...SEMANA, lunes: '2026-12-14' }, compra: COMPRA })
  assert.equal(a.get({ clave: 'casa-123' }).compra.length, 2)
  assert.equal(a.post({ clave: 'casa-123', accion: 'aprobar', lunes: L }).error, 'otra semana')
})

check('un JSON largo se guarda en trozos y se vuelve a leer igual', () => {
  const a = cargar()
  const grande = { ...SEMANA, relleno: 'x'.repeat(95000) }
  a.post({ clave: 'pc-456', accion: 'semana', semana: grande, compra: COMPRA })
  const claves = a.f.hojas.get('Datos').filas.map((r) => r[0])
  assert.ok(claves.includes('semana#2'), claves.join())
  assert.equal(a.get({ clave: 'casa-123' }).semana.relleno.length, 95000)
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  assert.ok(!a.f.hojas.get('Datos').filas.some((r) => r[0] === 'semana#2'), 'los trozos viejos se van')
})

check('lo que no vale se rechaza en palabras: acción, cambio sin texto, pregunta fuera de rango, sin semana', () => {
  const a = cargar()
  assert.equal(a.post({ clave: 'casa-123', accion: 'aprobar' }).error, 'no hay semana')
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  assert.equal(a.post({ clave: 'casa-123', accion: 'borrar todo' }).error, 'acción desconocida')
  assert.match(a.post({ clave: 'casa-123', accion: 'cambio', k: '2026-12-10-cena', texto: '' }).error, /sin texto/)
  assert.match(a.post({ clave: 'casa-123', accion: 'cambio', k: 'x', texto: 'pasta' }).error, /sin comida/)
  assert.match(a.post({ clave: 'casa-123', accion: 'respuesta', i: 99, r: 'sí' }).error, /no válida/)
  assert.equal(a.post({ clave: 'pc-456', accion: 'semana', semana: { titulo: 'x' } }).error, 'semana sin lunes')
  const t = a.post({ clave: 'casa-123', accion: 'compra', op: 'anadir', cosa: '<script>alert(1)</script>' })
  assert.ok(!/[<>]/.test(t.compra.at(-1).cosa))
})

console.log(`\n${ok} ok, ${mal.length} mal`)
if (mal.length) process.exit(1)

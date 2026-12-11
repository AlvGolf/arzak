// The Apps Script (apps-script/Code.gs) run in node with a fake spreadsheet: keys, the week from the PC, what Ana
// does (approve, change, answer, the shopping), the events the PC collects, a stale app, long JSON in chunks.
// Uso: node pruebas/test-code-gs.mjs
import assert from 'node:assert/strict'
import { hojaFalsa } from './hoja-falsa.mjs'

// One fake sheet for every test (pruebas/hoja-falsa.mjs, with its fake Drive since 5 Dec).
function cargar(props) {
  const h = hojaFalsa(props)
  return { ...h, f: { hojas: h.hojas } }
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
  const S1 = { ...SEMANA, preguntas: ['¿Cenáis en casa el miércoles?', '¿Ana cena el jueves?', '¿Qué hay en la nevera?'] }
  a.post({ clave: 'pc-456', accion: 'semana', semana: S1, compra: COMPRA })
  a.post({ clave: 'casa-123', accion: 'respuesta', lunes: L, i: 0, r: 'Sí' })
  a.post({ clave: 'casa-123', accion: 'respuesta', lunes: L, i: 2, r: 'Pollo' })
  const S2 = { ...SEMANA, preguntas: ['¿Qué se cenó el domingo?', '¿Ana cena el jueves?', '¿Cenáis en casa el miércoles?'] }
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

// 5 Dec: Platos and El comparador. The PC writes them; the app reads them apart and acts on them.
check('platos: el PC escribe el catálogo; la app lo lee aparte, cambia marcas, quita, añade y dice probar o no', () => {
  const a = cargar()
  const platos = { catalogo: [{ id: 'p1', nombre: 'Lentejas con verduras', estado: 'catalogo', cuando: 'comida' }], probar: [{ id: 'r1', nombre: 'Merluza a la gallega', estado: 'nueva' }] }
  assert.equal(a.post({ clave: 'casa-123', accion: 'platos', platos }).error, 'clave', 'el catálogo lo escribe solo el PC')
  assert.equal(a.post({ clave: 'pc-456', accion: 'platos', platos }).ok, true)
  assert.equal(a.get({ clave: 'casa-123' }).platos, undefined, 'no va en lo de cada semana')
  assert.equal(a.get({ clave: 'casa-123', que: 'platos' }).platos.catalogo[0].nombre, 'Lentejas con verduras')
  let r = a.post({ clave: 'casa-123', accion: 'plato', op: 'marcas', id: 'p1', campos: { ninos: true, minutos: 45, temporada: 'invierno', cuando: 'cena?' }, por: 'Ana' })
  assert.deepEqual([r.platos.catalogo[0].ninos, r.platos.catalogo[0].minutos, r.platos.catalogo[0].temporada, r.platos.catalogo[0].cuando], [true, 45, 'invierno', 'comida'], 'un valor que no vale no entra')
  r = a.post({ clave: 'casa-123', accion: 'plato', op: 'quitar', id: 'p1', por: 'Ana' })
  assert.equal(r.platos.catalogo[0].estado, 'quitado')
  r = a.post({ clave: 'casa-123', accion: 'plato', op: 'probar', id: 'r1', por: 'Luis' })
  assert.equal(r.platos.probar[0].estado, 'probar')
  r = a.post({ clave: 'casa-123', accion: 'plato', op: 'anadir', nombre: 'Pollo al ajillo', por: 'Ana' })
  assert.deepEqual(r.platos.catalogo.at(-1).nombre, 'Pollo al ajillo')
  assert.equal(a.post({ clave: 'casa-123', accion: 'plato', op: 'marcas', id: 'nada' }).error, 'ya no está')
  const ev = a.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.filter((e) => e.tipo === 'plato')
  assert.deepEqual(ev.map((e) => e.datos.op), ['marcas', 'quitar', 'probar', 'anadir'])
})

check('comparador: el PC lo escribe; aceptar o no una sugerencia queda con quién; la despensa añade a la compra marcada', () => {
  const a = cargar()
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  a.post({ clave: 'pc-456', accion: 'comparador', comparador: { sugerencias: [{ id: 's1', texto: 'Aceite en Ahorramás', ahorroMes: 1.3 }] } })
  const r = a.post({ clave: 'casa-123', accion: 'sugerencia', id: 's1', op: 'aceptar', por: 'Ana' })
  assert.deepEqual([r.comparador.sugerencias[0].estado, r.comparador.sugerencias[0].por], ['aceptada', 'Ana'])
  assert.equal(a.get({ clave: 'casa-123', que: 'comparador' }).comparador.sugerencias[0].estado, 'aceptada')
  const c = a.post({ clave: 'casa-123', accion: 'compra', lunes: L, op: 'anadir', cosa: 'Leche', seccion: 'Lácteos y huevos', origen: 'despensa', por: 'Ana' })
  assert.equal(c.compra.find((x) => x.cosa === 'Leche').de, 'despensa')
})

check('plato único (6 dic): se marca, se quita, y al añadir un plato van sus marcas a la vez; lo que no vale no entra', () => {
  const a = cargar()
  a.post({ clave: 'pc-456', accion: 'platos', platos: { catalogo: [{ id: 'p1', nombre: 'Paella', estado: 'catalogo' }], probar: [] } })
  let r = a.post({ clave: 'casa-123', accion: 'plato', op: 'marcas', id: 'p1', campos: { unico: true }, por: 'Ana' })
  assert.equal(r.platos.catalogo[0].unico, true)
  r = a.post({ clave: 'casa-123', accion: 'plato', op: 'marcas', id: 'p1', campos: { unico: 'sí' }, por: 'Ana' })
  assert.equal(r.platos.catalogo[0].unico, true, 'un «sí» de texto no cambia nada')
  r = a.post({ clave: 'casa-123', accion: 'plato', op: 'marcas', id: 'p1', campos: { unico: false }, por: 'Ana' })
  assert.equal(r.platos.catalogo[0].unico, false)
  r = a.post({ clave: 'casa-123', accion: 'plato', op: 'anadir', nombre: 'Arroz blanco con huevo frito y chistorra', campos: { unico: true, ninos: true, cuando: 'comida', minutos: 'veinte' }, por: 'Luis' })
  const x = r.platos.catalogo.at(-1)
  assert.deepEqual([x.nombre, x.unico, x.ninos, x.cuando, x.minutos], ['Arroz blanco con huevo frito y chistorra', true, true, 'comida', undefined])
  const ev = a.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.filter((e) => e.tipo === 'plato').at(-1)
  assert.deepEqual([ev.datos.op, ev.datos.id, ev.datos.campos.unico], ['anadir', x.id, true], 'el PC recibe el plato nuevo con su id y sus marcas')
})

check('el tamaño (6 dic): «sí» al propuesto, otro escrito y ordenado, «no lo sé»; lo que no es un tamaño no entra; el PC lo recoge', () => {
  const a = cargar()
  const tamanos = [{ id: 'pan', nombre: 'Pan de molde', propuesta: '450 g', estado: 'nueva' }, { id: 'aceite', nombre: 'Aceite', propuesta: '1 l', estado: 'nueva' }, { id: 'sobaos', nombre: 'Sobaos', propuesta: '340 g', estado: 'nueva' }]
  a.post({ clave: 'pc-456', accion: 'comparador', comparador: { sugerencias: [], tamanos } })
  let r = a.post({ clave: 'casa-123', accion: 'tamano', id: 'pan', op: 'si', por: 'Ana' })
  assert.deepEqual([r.comparador.tamanos[0].estado, r.comparador.tamanos[0].formato, r.comparador.tamanos[0].por], ['si', '450 g', 'Ana'])
  assert.match(a.post({ clave: 'casa-123', accion: 'tamano', id: 'aceite', op: 'otro', formato: 'grande' }).error, /cifra/)
  r = a.post({ clave: 'casa-123', accion: 'tamano', id: 'aceite', op: 'otro', formato: ' 1,5L ', por: 'Ana' })
  assert.equal(r.comparador.tamanos[1].formato, '1,5 l')
  r = a.post({ clave: 'casa-123', accion: 'tamano', id: 'sobaos', op: 'nose', por: 'Ana' })
  assert.deepEqual([r.comparador.tamanos[2].estado, r.comparador.tamanos[2].formato], ['nose', null])
  assert.equal(a.post({ clave: 'casa-123', accion: 'tamano', id: 'no-esta', op: 'si' }).error, 'ya no está')
  const ev = a.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.filter((e) => e.tipo === 'tamano')
  assert.deepEqual(ev.map((e) => [e.datos.id, e.datos.op, e.datos.formato]), [['pan', 'si', '450 g'], ['aceite', 'otro', '1,5 l'], ['sobaos', 'nose', null]])
})

check('subir ticket: la foto va a la carpeta «Arzak · tickets» de Drive; solo el PC la lee; lo que no es foto o PDF, no', () => {
  const a = cargar()
  const datos = Buffer.from('ticket de prueba').toString('base64')
  const r = a.post({ clave: 'casa-123', accion: 'ticket', nombre: 'Mercadona 5 dic', mime: 'image/jpeg', datos, por: 'Ana' })
  assert.equal(r.ok, true)
  assert.equal(a.carpetas.get('Arzak · tickets').archivos.length, 1)
  assert.equal(a.get({ clave: 'casa-123', que: 'ticket', id: r.ticket }).error, 'clave')
  const t = a.get({ clave: 'pc-456', que: 'ticket', id: r.ticket })
  assert.deepEqual([t.nombre, t.mime, Buffer.from(t.datos, 'base64').toString()], ['Mercadona 5 dic', 'image/jpeg', 'ticket de prueba'])
  const ev = a.get({ clave: 'pc-456', que: 'eventos', desde: 0 }).eventos.at(-1)
  assert.deepEqual([ev.tipo, ev.datos.id, ev.datos.por], ['ticket', r.ticket, 'Ana'])
  assert.match(a.post({ clave: 'casa-123', accion: 'ticket', mime: 'text/html', datos }).error, /foto o un PDF/)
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

check('la semana que se va queda como «anterior»; rehacer la misma no la toca (11 dic)', () => {
  const a = cargar()
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  assert.equal(a.get({ clave: 'casa-123' }).anterior, null, 'la primera semana no deja anterior')
  const L2 = '2026-12-14'
  const S2 = { ...SEMANA, lunes: L2, dias: { [L2]: { cena: { platos: [{ nombre: 'Lentejas' }] } } } }
  a.post({ clave: 'pc-456', accion: 'semana', semana: S2, compra: COMPRA })
  let t = a.get({ clave: 'casa-123' })
  assert.equal(t.semana.lunes, L2)
  assert.equal(t.anterior.lunes, L)
  assert.equal(t.anterior.dias[L].cena.platos[0].nombre, 'Merluza')
  a.post({ clave: 'pc-456', accion: 'semana', semana: { ...S2, resumen: 'rehecha' }, compra: COMPRA })
  t = a.get({ clave: 'casa-123' })
  assert.equal(t.anterior.lunes, L, 'rehacer la nueva no pisa la anterior')
  a.post({ clave: 'pc-456', accion: 'semana', semana: SEMANA, compra: COMPRA })
  assert.equal(a.get({ clave: 'casa-123' }).anterior.lunes, L, 'volver a una semana más vieja no la guarda como anterior')
})

console.log(`\n${ok} ok, ${mal.length} mal`)
if (mal.length) process.exit(1)

/**
 * Arzak, la app de casa (5 dic 2026). La hoja guarda la semana que propone Arzak (el menú, las recetas, la compra
 * y sus preguntas) y lo que hacéis en la app: aprobar, pedir un cambio, contestar y llevar la compra. La instaláis
 * los de casa; vale lo que haga el primero, y se apunta quién fue.
 *
 * Dos claves, en Propiedades del script (Configuración del proyecto · Propiedades del script):
 *   CLAVE_CASA  la de la app, en vuestros dos móviles: leer, aprobar, cambios, respuestas y compra.
 *   CLAVE_PC    la de la interfaz en tu PC: además, escribir una semana nueva y leer el registro de eventos.
 * Y tres más, con los nombres de casa (así el código, que es público, no lleva ninguno):
 *   NOMBRES     quiénes usan la app, separados por comas: «Ana,Luis». La app pregunta cuál eres.
 *   NOMBRE_PC   quién firma lo que hace la interfaz del PC.
 *   DIARIO      quién come en casa los días de diario (la comida de diario es la suya).
 * Sin la clave buena no se lee ni se escribe nada.
 *
 * Pestañas (se crean solas):
 *   Datos    clave · valor (JSON): «semana», «compra», «estado», «version». Un JSON largo se parte en trozos.
 *   Eventos  n · fecha · tipo · lunes · datos: lo que hacéis en la app, para que la interfaz lo recoja una vez.
 */
const DATOS = 'Datos';
const EVENTOS = 'Eventos';
const TROZO = 40000;
const ACCIONES_CASA = ['aprobar', 'cambio', 'respuesta', 'compra', 'nota'];

function hoja_(nombre, cabecera) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(nombre);
  if (!s) {
    s = ss.insertSheet(nombre);
    s.appendRow(cabecera);
    s.setFrozenRows(1);
  }
  return s;
}
const datos_ = () => hoja_(DATOS, ['clave', 'valor']);
const eventos_ = () => hoja_(EVENTOS, ['n', 'fecha', 'tipo', 'lunes', 'datos']);

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Lee un valor JSON de Datos, juntando sus trozos («semana», «semana#1», …). */
function leer_(clave, defecto) {
  const filas = datos_().getDataRange().getValues().slice(1);
  const trozos = filas.filter((f) => f[0] === clave || String(f[0]).indexOf(clave + '#') === 0)
    .sort((a, b) => (Number(String(a[0]).split('#')[1]) || 0) - (Number(String(b[0]).split('#')[1]) || 0))
    .map((f) => String(f[1]));
  if (!trozos.length) return defecto;
  try { return JSON.parse(trozos.join('')); } catch (e) { return defecto; }
}

/** Escribe un valor JSON en Datos, en trozos si pasa del límite de una celda. */
function escribir_(clave, valor) {
  const s = datos_();
  const texto = JSON.stringify(valor);
  const partes = [];
  for (let i = 0; i < texto.length; i += TROZO) partes.push(texto.slice(i, i + TROZO));
  if (!partes.length) partes.push('null');
  const filas = s.getDataRange().getValues();
  // Fuera las filas viejas de esta clave (de abajo arriba, para no mover las que quedan).
  for (let i = filas.length - 1; i >= 1; i--) {
    const k = String(filas[i][0]);
    if (k === clave || k.indexOf(clave + '#') === 0) s.deleteRow(i + 1);
  }
  partes.forEach((p, i) => s.appendRow([i ? clave + '#' + i : clave, p]));
}

function siguienteEvento_() {
  const filas = eventos_().getDataRange().getValues().slice(1);
  return filas.reduce((m, f) => Math.max(m, Number(f[0]) || 0), 0) + 1;
}
function apuntar_(tipo, lunes, d) {
  const n = siguienteEvento_();
  eventos_().appendRow([n, new Date().toISOString(), tipo, lunes, JSON.stringify(d || {})]);
  return n;
}

const limpio_ = (t, n) => String(t == null ? '' : t).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const props_ = () => PropertiesService.getScriptProperties();
/** The names of the house, from the script's properties (never in the public code). */
function nombres_() {
  return String(props_().getProperty('NOMBRES') || '').split(',').map((n) => limpio_(n, 20)).filter(Boolean).slice(0, 6);
}
/** Who did it: one of the house's names as the app says it, NOMBRE_PC from the PC, «alguien de casa» if not. */
function quienDice_(por, q) {
  if (q === 'pc') return limpio_(props_().getProperty('NOMBRE_PC'), 20) || 'el PC';
  const n = limpio_(por, 20);
  return nombres_().indexOf(n) >= 0 ? n : 'alguien de casa';
}
function quien_(clave) {
  const p = props_();
  const pc = p.getProperty('CLAVE_PC'), casa = p.getProperty('CLAVE_CASA');
  if (!clave) return null;
  if (pc && clave === pc) return 'pc';
  if (casa && clave === casa) return 'casa';
  return null;
}

/** Todo lo que necesita la app: la semana, la compra, el estado y su versión. */
function todo_() {
  return { ok: true, version: leer_('version', 0), nombres: nombres_(), diario: limpio_(props_().getProperty('DIARIO'), 20), semana: leer_('semana', null), anterior: leer_('anterior', null), compra: leer_('compra', []), estado: leer_('estado', {}) };
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const q = quien_(p.clave);
  if (!q) return json_({ ok: false, error: 'clave' });
  if (p.que === 'eventos') {
    if (q !== 'pc') return json_({ ok: false, error: 'clave' });
    const desde = Number(p.desde) || 0;
    const filas = eventos_().getDataRange().getValues().slice(1).filter((f) => Number(f[0]) > desde);
    return json_({ ok: true, eventos: filas.map((f) => ({ n: Number(f[0]), fecha: String(f[1]), tipo: String(f[2]), lunes: String(f[3]), datos: JSON.parse(String(f[4]) || '{}') })) });
  }
  if (p.que === 'avisos') {
    if (q !== 'pc') return json_({ ok: false, error: 'clave' });
    return json_({ ok: true, avisos: leer_('avisos', []) });
  }
  if (p.que === 'platos') return json_({ ok: true, platos: leer_('platos', null) });
  if (p.que === 'comparador') return json_({ ok: true, comparador: leer_('comparador', null) });
  // Un ticket subido desde la app, para que el PC lo lea (solo los de su carpeta, solo con la clave del PC).
  if (p.que === 'ticket') {
    if (q !== 'pc') return json_({ ok: false, error: 'clave' });
    const it = carpetaTickets_().getFiles();
    while (it.hasNext()) {
      const f = it.next();
      if (f.getId() === String(p.id || '')) {
        const b = f.getBlob();
        return json_({ ok: true, nombre: f.getName(), mime: b.getContentType(), datos: Utilities.base64Encode(b.getBytes()) });
      }
    }
    return json_({ ok: false, error: 'no está' });
  }
  return json_(todo_());
}

/**
 * Para dar el permiso de Drive una vez: en el editor, elige «autorizarDrive» arriba y pulsa Ejecutar. Google pide el
 * permiso (Drive) y crea la carpeta «Arzak · tickets». Publicar no lo pide: hace falta ejecutarlo a mano.
 */
function autorizarDrive() {
  return 'Carpeta lista: ' + carpetaTickets_().getName();
}

/** La carpeta de los tickets en vuestro Drive, «Arzak · tickets» (se crea sola la primera vez). */
function carpetaTickets_() {
  const it = DriveApp.getFoldersByName('Arzak · tickets');
  return it.hasNext() ? it.next() : DriveApp.createFolder('Arzak · tickets');
}

/** Un tamaño escrito: «800g», «1,5 L», «4 x 125 g» → «800 g», «1,5 l», «4 x 125 g»; sin cifra o sin unidad → null. */
function tamano_(t) {
  const s = String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!s || s.length > 20) return null;
  const m = /^(?:(\d+) ?[x×] ?)?(\d+(?:[.,]\d+)?) ?(kg|gr|g|ml|cl|l)$/.exec(s);
  if (!m || !(Number(m[2].replace(',', '.')) > 0)) return null;
  return (m[1] ? m[1] + ' x ' : '') + m[2] + ' ' + (m[3] === 'gr' ? 'g' : m[3]);
}

/** Una cosa de la compra que viene del PC: con su id fijo. */
function cosa_(x, i) {
  return { id: limpio_(x.id || 'a' + i, 40), cosa: limpio_(x.cosa, 60), cantidad: limpio_(x.cantidad, 30), seccion: limpio_(x.seccion, 30) || 'Otros', platos: (x.platos || []).map((p) => limpio_(p, 90)).slice(0, 6), de: 'arzak', tachado: false };
}

/** El corazón, sin la petición: q («pc» o «casa») y la acción. Devuelve la respuesta. Lo usan las pruebas. */
function actuar_(q, d) {
  const accion = String(d.accion || '');
  if (accion === 'semana') {
    if (q !== 'pc') throw new Error('clave');
    const s = d.semana;
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(String(s.lunes || ''))) throw new Error('semana sin lunes');
    const antes = leer_('semana', null);
    const misma = antes && antes.lunes === s.lunes;
    // La misma semana rehecha (un cambio): lo que tachasteis o añadisteis se conserva; una semana nueva empieza limpia.
    const vieja = misma ? leer_('compra', []) : [];
    const tachadas = {};
    vieja.forEach((x) => { if (x.tachado) tachadas[(x.cosa + '|' + x.cantidad).toLowerCase()] = true; });
    const compra = (d.compra || []).slice(0, 150).map(cosa_).filter((x) => x.cosa);
    compra.forEach((x) => { if (tachadas[(x.cosa + '|' + x.cantidad).toLowerCase()]) x.tachado = true; });
    const suyas = vieja.filter((x) => x.de === 'casa' && !x.quitado);
    // 11 dic (su petición): la semana que se va se guarda aparte, para ver lo que queda de ella hasta el domingo.
    if (antes && !misma && String(antes.lunes) < String(s.lunes)) escribir_('anterior', antes);
    escribir_('semana', s);
    escribir_('compra', compra.concat(suyas));
    const estado = misma ? leer_('estado', {}) : {};
    estado.aprobado = null;
    estado.cambios = {};
    // Las respuestas van con su pregunta, no con su sitio en la lista (5 dic: al rehacer la semana, Arzak cambió el
    // orden y el «Sí» de una pregunta salía debajo de otra). Se queda la de una pregunta que sigue igual, en su sitio
    // nuevo; la de una pregunta que ya no está, se va (Arzak ya la recibió).
    const plano = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const viejas = {};
    if (misma) (antes.preguntas || []).forEach((p, i) => { const r = (estado.resp || {})[i]; if (r) viejas[plano(p)] = r; });
    estado.resp = {};
    (s.preguntas || []).forEach((p, i) => { if (viejas[plano(p)]) estado.resp[i] = viejas[plano(p)]; });
    escribir_('estado', estado);
    const v = Number(leer_('version', 0)) + 1;
    escribir_('version', v);
    return { ok: true, version: v };
  }
  // Los avisos al móvil (5 dic): cada móvil que los activa deja aquí su dirección de aviso; el PC las lee para avisar
  // cuando Arzak sube el menú, y quita las que ya no valen.
  if (accion === 'aviso') {
    const sub = d.sub || {};
    const endpoint = String(sub.endpoint || '');
    if (!/^https:\/\/[^\s]{10,700}$/.test(endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) throw new Error('aviso sin dirección');
    const avisos = leer_('avisos', []).filter((x) => x.endpoint !== endpoint);
    avisos.push({ endpoint: endpoint, keys: { p256dh: limpio_(sub.keys.p256dh, 200), auth: limpio_(sub.keys.auth, 100) }, por: quienDice_(d.por, q), desde: new Date().toISOString() });
    escribir_('avisos', avisos.slice(-10));
    return { ok: true, avisos: avisos.length };
  }
  if (accion === 'avisoFuera') {
    if (q !== 'pc') throw new Error('clave');
    const quedan = leer_('avisos', []).filter((x) => x.endpoint !== String(d.endpoint || ''));
    escribir_('avisos', quedan);
    return { ok: true, avisos: quedan.length };
  }
  // Platos y El comparador (5 dic). El PC escribe el catálogo y el comparador; la app los lee aparte (que=platos,
  // que=comparador) para que lo de cada semana siga ligero.
  if (accion === 'platos' || accion === 'comparador') {
    if (q !== 'pc') throw new Error('clave');
    escribir_(accion, d[accion] || null);
    return { ok: true };
  }
  // Lo que hacéis en Platos: cambiar las marcas de un plato, quitarlo o volverlo a poner, añadir uno, y «probar» o
  // «no» a una recomendación. Se ve al momento en la hoja y el PC lo recoge (Arzak lo tiene en cuenta).
  if (accion === 'plato') {
    const p = leer_('platos', null) || { catalogo: [], probar: [] };
    const op = String(d.op || '');
    const id = limpio_(d.id, 70); // 70, como el PC (7 dic: con 40, los platos de nombre largo daban «ya no está»)
    const buscar = (lista) => (p[lista] || []).find((x) => x.id === id);
    // Las marcas de un plato, validadas una a una; «unico» (6 dic): plato único, que se sirve solo, sin otro plato.
    const marcar = (x, c) => {
      c = c || {};
      if (['comida', 'cena', 'las dos'].indexOf(c.cuando) >= 0) x.cuando = c.cuando;
      if (typeof c.ninos === 'boolean') x.ninos = c.ninos;
      if (typeof c.unico === 'boolean') x.unico = c.unico;
      if (Number(c.minutos) > 0) x.minutos = Math.min(600, Math.round(Number(c.minutos)));
      if (['fácil', 'media', 'elaborada'].indexOf(c.dificultad) >= 0) x.dificultad = c.dificultad;
      if (['todo el año', 'invierno', 'verano'].indexOf(c.temporada) >= 0) x.temporada = c.temporada;
    };
    let nuevoId = '';
    if (op === 'marcas') {
      const x = buscar('catalogo');
      if (!x) return { ok: false, error: 'ya no está' };
      marcar(x, d.campos);
    } else if (op === 'quitar' || op === 'volver') {
      const x = buscar('catalogo');
      if (!x) return { ok: false, error: 'ya no está' };
      x.estado = op === 'quitar' ? 'quitado' : 'catalogo';
    } else if (op === 'probar' || op === 'no') {
      const x = buscar('probar');
      if (!x) return { ok: false, error: 'ya no está' };
      x.estado = op === 'probar' ? 'probar' : 'no';
    } else if (op === 'anadir') {
      const nombre = limpio_(d.nombre, 90);
      if (!nombre) throw new Error('falta el plato');
      // Con sus marcas a la vez si se dicen al añadirlo (6 dic: «es plato único y les gusta a los niños»).
      const x = { id: 'c' + Date.now().toString(36), nombre: nombre, estado: 'nuevo', por: quienDice_(d.por, q) };
      marcar(x, d.campos);
      nuevoId = x.id;
      p.catalogo = (p.catalogo || []).concat([x]);
    } else throw new Error('operación desconocida');
    escribir_('platos', p);
    apuntar_('plato', '', { op: op, id: id || nuevoId, nombre: limpio_(d.nombre, 90), campos: d.campos || null, por: quienDice_(d.por, q) });
    return { ok: true, platos: p };
  }
  // El comparador: aceptar o no una sugerencia de ahorro.
  if (accion === 'sugerencia') {
    const c = leer_('comparador', null);
    const x = c && (c.sugerencias || []).find((s) => s.id === limpio_(d.id, 70));
    if (!x) return { ok: false, error: 'ya no está' };
    const op = String(d.op || '');
    if (op !== 'aceptar' && op !== 'no') throw new Error('operación desconocida');
    x.estado = op === 'aceptar' ? 'aceptada' : 'no';
    x.por = quienDice_(d.por, q);
    escribir_('comparador', c);
    apuntar_('sugerencia', '', { id: x.id, op: op, por: x.por });
    return { ok: true, comparador: c };
  }
  // El comparador: de qué tamaño compráis algo (6 dic). «si» al tamaño que propone, «otro» con el vuestro o «nose»
  // (no vuelve a preguntarse). Con el tamaño, el PC compara por kilo o por litro.
  if (accion === 'tamano') {
    const c = leer_('comparador', null);
    const x = c && (c.tamanos || []).find((t) => t.id === limpio_(d.id, 60));
    if (!x) return { ok: false, error: 'ya no está' };
    const op = String(d.op || '');
    let formato = null;
    if (op === 'si') formato = tamano_(x.propuesta);
    else if (op === 'otro') {
      formato = tamano_(d.formato);
      if (!formato) throw new Error('escribe el tamaño con su cifra, por ejemplo 800 g o 1 l');
    } else if (op !== 'nose') throw new Error('operación desconocida');
    x.estado = op;
    x.formato = formato;
    x.por = quienDice_(d.por, q);
    escribir_('comparador', c);
    apuntar_('tamano', '', { id: x.id, op: op, formato: formato, por: x.por });
    return { ok: true, comparador: c };
  }
  // «Subir ticket»: la foto (o el PDF) del ticket, a una carpeta de vuestro Drive; el PC la recoge y la lee.
  if (accion === 'ticket') {
    const b64 = String(d.datos || '');
    const mime = String(d.mime || '');
    if (!/^(image\/(jpeg|png|webp|heic)|application\/pdf)$/.test(mime)) throw new Error('el ticket tiene que ser una foto o un PDF');
    if (!b64 || b64.length > 14000000) throw new Error('ticket vacío o demasiado grande');
    const nombre = limpio_(d.nombre, 80) || ('ticket ' + new Date().toISOString().slice(0, 10));
    const f = carpetaTickets_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nombre));
    apuntar_('ticket', '', { id: f.getId(), nombre: nombre, mime: mime, por: quienDice_(d.por, q) });
    return { ok: true, ticket: f.getId() };
  }
  if (ACCIONES_CASA.indexOf(accion) < 0) throw new Error('acción desconocida');
  const semana = leer_('semana', null);
  if (!semana) throw new Error('no hay semana');
  // Una app con la semana vieja abierta no cambia la nueva: tiene que actualizar.
  if (d.lunes && d.lunes !== semana.lunes) return { ok: false, error: 'otra semana', version: leer_('version', 0) };
  const estado = leer_('estado', {});
  const lunes = semana.lunes;
  if (accion === 'aprobar') {
    if (!estado.aprobado) {
      estado.aprobado = { cuando: new Date().toISOString(), por: quienDice_(d.por, q) };
      escribir_('estado', estado);
      apuntar_('aprobar', lunes, { por: estado.aprobado.por });
    }
  } else if (accion === 'cambio') {
    const k = limpio_(d.k, 20), texto = limpio_(d.texto, 300);
    if (!/^\d{4}-\d{2}-\d{2}-(comida|cena)$/.test(k) || !texto) throw new Error('cambio sin comida o sin texto');
    estado.cambios = estado.cambios || {};
    estado.cambios[k] = texto;
    escribir_('estado', estado);
    apuntar_('cambio', lunes, { k: k, texto: texto, por: quienDice_(d.por, q) });
  } else if (accion === 'respuesta') {
    const i = Number(d.i), r = limpio_(d.r, 200);
    if (!(i >= 0 && i < 20)) throw new Error('pregunta no válida');
    estado.resp = estado.resp || {};
    estado.resp[i] = r;
    escribir_('estado', estado);
    apuntar_('respuesta', lunes, { i: i, r: r, por: quienDice_(d.por, q), pregunta: limpio_((semana.preguntas || [])[i], 200) });
  } else if (accion === 'nota') {
    // Algo más para Arzak, fuera de las preguntas (5 dic): «el jueves viene la abuela», «hay pollo que gastar».
    const texto = limpio_(d.texto, 400);
    if (!texto) throw new Error('nota vacía');
    estado.notas = (estado.notas || []).concat([{ texto: texto, por: quienDice_(d.por, q), cuando: new Date().toISOString() }]).slice(-10);
    escribir_('estado', estado);
    apuntar_('nota', lunes, { texto: texto, por: quienDice_(d.por, q) });
  } else if (accion === 'compra') {
    const compra = leer_('compra', []);
    const op = String(d.op || '');
    if (op === 'anadir') {
      const cosa = limpio_(d.cosa, 60);
      if (!cosa) throw new Error('falta la cosa');
      // «Esta semana» desde la despensa del comparador: entra marcada como de la despensa (5 dic, su pregunta).
      compra.push({ id: 's' + Date.now().toString(36), cosa: cosa, cantidad: limpio_(d.cantidad, 30), seccion: limpio_(d.seccion, 30) || 'Otros', platos: [], de: d.origen === 'despensa' ? 'despensa' : 'casa', por: quienDice_(d.por, q), tachado: false });
    } else {
      const x = compra.find((y) => y.id === String(d.id));
      if (!x) return { ok: false, error: 'ya no está', version: leer_('version', 0) };
      if (op === 'tachar') x.tachado = true;
      else if (op === 'destachar') x.tachado = false;
      else if (op === 'quitar') x.quitado = true;
      else if (op === 'reponer') x.quitado = false;
      else if (op === 'cantidad') x.cantidad = limpio_(d.cantidad, 30);
      else throw new Error('operación desconocida');
    }
    escribir_('compra', compra);
  }
  return todo_();
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const d = JSON.parse(e.postData.contents);
    const q = quien_(d.clave);
    if (!q) return json_({ ok: false, error: 'clave' });
    return json_(actuar_(q, d));
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

{
  // Arzak · la app de casa (5 dic 2026). Lee la semana de la hoja de Google, y aprueba, pide cambios,
  // contesta y lleva la compra a través de su script. La clave llega una vez por el enlace y se queda en este móvil.
  const URL_HOJA = window.ARZAK_URL || ''
  const $ = (id) => document.getElementById(id)
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
  const plano = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
  const guarda = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
  const lee = (k) => { try { return localStorage.getItem(k) } catch { return null } }

  // The key, once, from the link (#clave=…), then out of the address.
  const m = /[#&]clave=([A-Za-z0-9_-]{8,80})/.exec(location.hash)
  if (m) { guarda('arzak-clave', m[1]); history.replaceState(null, '', location.pathname + location.search) }
  const CLAVE = lee('arzak-clave') || ''
  // The link opened while the app was already open: take the key and start again with it.
  addEventListener('hashchange', () => { const k = /[#&]clave=([A-Za-z0-9_-]{8,80})/.exec(location.hash); if (k) { guarda('arzak-clave', k[1]); history.replaceState(null, '', location.pathname + location.search); location.reload() } })

  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  const COLOR = { pescado: '#2f8fdc', carne: '#d9735a', legumbre: '#b8913a', arroz: '#c99a2e', pasta: '#c4892f', huevo: '#8a6cf0', crema: '#5fae7a', verdura: '#5fae7a', ensalada: '#5fae7a' }
  const SECCIONES = ['Fruta y verdura', 'Carnicería', 'Pescadería', 'Charcutería y quesos', 'Lácteos y huevos', 'Panadería', 'Despensa', 'Congelados', 'Bebidas', 'Droguería y limpieza', 'Otros']
  const CHIPS = ['Algo más rápido', 'Sin pescado', 'Con pasta', 'Más ligero', 'Ese día no cocinamos']
  const ICO = {
    act: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="3.5"/><path d="M3 4v6M5 4v6M4 10v10M20 4c-1.5 1.5-1.5 4 0 6v10"/></svg>',
    compra: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.2 11h10.5L20 7H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
    platos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/></svg>',
    comparador: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12.5V5h7.5l9 9-7.5 7.5-9-9z"/><circle cx="8" cy="9" r="1.4"/></svg>',
    camara: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
    lupa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
    nino: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M9 14.5c1.6 1.6 4.4 1.6 6 0"/><circle cx="9.5" cy="10" r=".9" fill="currentColor"/><circle cx="14.5" cy="10" r=".9" fill="currentColor"/></svg>',
    reloj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4L19 7"/></svg>',
  }
  const LOGO = '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="86" fill="none" stroke="#b8892c" stroke-width="10"/><path d="M60 128 A 52 52 0 0 1 120 50" fill="none" stroke="#13241f" stroke-width="16" stroke-linecap="round"/><circle cx="138" cy="66" r="9" fill="#b8892c"/><circle cx="150" cy="86" r="6" fill="#b8892c"/></svg>'

  const est = { datos: null, error: '', cargando: false, hora: '', vista: lee('arzak-vista') || 'menu', yo: lee('arzak-yo') || '', hojaDia: null, hoja: null, chip: null, gira: false, cambio: null, editando: false, orden: null, platos: null, seg: 'cat', filtros: new Set(), tipos: new Set(), busca: '', plato: null, subiendo: false, comparador: null, vistaCompra: ['pasillo', 'super'].includes(lee('arzak-vista-compra')) ? lee('arzak-vista-compra') : 'plato', avisos: lee('arzak-avisos') === 'si' && typeof Notification !== 'undefined' && Notification.permission === 'granted' }

  // ---------------------------------------------------------------- the sheet's script
  // «Aplicar cambios» (6 Dec, his ask: in 15 minutes the menu was redone five or six times, one per change). A change
  // to a meal, the dinners moved, an answer or a note for Arzak wait here, in this phone, marked «sin enviar»; the
  // bar «Aplicar cambios» sends them all at once and Arzak redoes the week once. They are kept for their week only.
  const PEND0 = (lunes = '') => ({ lunes, cambios: {}, resp: {}, notas: [] })
  est.pend = (() => { try { return { ...PEND0(), ...JSON.parse(lee('arzak-pend') || '{}') } } catch { return PEND0() } })()
  function pend() {
    const l = (est.datos && est.datos.semana && est.datos.semana.lunes) || ''
    if (l && est.pend.lunes !== l) { est.pend = PEND0(l); guardaPend() }
    return est.pend
  }
  const guardaPend = () => guarda('arzak-pend', JSON.stringify(est.pend))
  const nPend = () => { const p = pend(); return Object.keys(p.cambios).length + Object.keys(p.resp).length + p.notas.length }
  const listaPend = () => {
    const p = pend(), out = []
    for (const [k, t] of Object.entries(p.cambios)) out.push({ tipo: 'cambio', id: k, que: `${cap(nombreDia(k.slice(0, 10)))} ${fecha(k.slice(0, 10)).getUTCDate()}, ${k.slice(11)}`, texto: t })
    for (const [i, r] of Object.entries(p.resp)) out.push({ tipo: 'resp', id: i, que: (est.datos.semana.preguntas || [])[i] || 'Pregunta', texto: r })
    p.notas.forEach((t, i) => out.push({ tipo: 'nota', id: String(i), que: 'Algo más para Arzak', texto: t }))
    return out
  }
  async function aplicar() {
    if (est.aplicando || !nPend()) return
    const p = pend(), total = nPend()
    est.aplicando = true; est.verPend = false; pinta()
    let ok = true
    for (const [k, texto] of Object.entries(p.cambios)) { if (!(await enviar('cambio', { k, texto }))) { ok = false; break } delete p.cambios[k]; guardaPend() }
    if (ok) for (const [i, r] of Object.entries(p.resp)) { if (!(await enviar('respuesta', { i: +i, r }))) { ok = false; break } delete p.resp[i]; guardaPend() }
    while (ok && p.notas.length) { if (!(await enviar('nota', { texto: p.notas[0] }))) { ok = false; break } p.notas.shift(); guardaPend() }
    est.aplicando = false; pinta()
    if (ok) aviso(`Enviado a Arzak: rehace el menú una vez con ${total === 1 ? 'el cambio' : `los ${total} cambios`} y os avisa`)
  }
  async function leerHoja() {
    if (!URL_HOJA) { est.error = 'Falta la dirección de la hoja en la app.'; return pinta() }
    if (!CLAVE) return pinta()
    est.cargando = true
    try {
      const r = await fetch(`${URL_HOJA}?clave=${encodeURIComponent(CLAVE)}&que=todo`, { cache: 'no-store' })
      const d = await r.json()
      if (!d.ok) throw new Error(d.error === 'clave' ? 'La clave de este móvil no vale: vuelve a abrir el enlace.' : d.error || 'no contesta')
      est.datos = d
      est.error = ''
      const h = new Date()
      est.hora = `${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`
    } catch (e) {
      est.error = /clave/.test(String(e.message)) ? e.message : 'Sin conexión con la hoja: lo de la pantalla puede no estar al día.'
    }
    est.cargando = false
    pinta()
  }
  async function enviar(accion, extra = {}) {
    try {
      const r = await fetch(URL_HOJA, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ clave: CLAVE, accion, por: est.yo, lunes: est.datos?.semana?.lunes, ...extra }) })
      const d = await r.json()
      if (d.error === 'otra semana') { aviso('Hay una semana nueva: la he cargado.'); return leerHoja() }
      if (!d.ok) throw new Error(d.error || 'no se ha guardado')
      if (d.semana !== undefined) est.datos = d
      if (d.platos !== undefined) est.platos = d.platos
      if (d.comparador !== undefined) est.comparador = d.comparador
      pinta()
      return true
    } catch (e) {
      aviso(`No se ha guardado: ${String(e.message || e).slice(0, 80)}`)
      return leerHoja()
    }
  }
  let tAviso = null
  function aviso(t, ms = 2600) {
    let el = $('toast')
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el) }
    el.textContent = t
    el.classList.add('ver')
    clearTimeout(tAviso)
    tAviso = setTimeout(() => el.classList.remove('ver'), ms)
  }
  // 10 Dec (review): a discard that wipes changes asks for a second tap within a few seconds, so a thumb cannot do it
  // by mistake. true = go ahead; false = the button now asks.
  function seguro(el) {
    if (el.dataset.seguro === '1') return true
    const antes = el.textContent
    el.dataset.seguro = '1'
    el.textContent = '¿Seguro? Toca otra vez'
    setTimeout(() => { if (el.isConnected) { el.dataset.seguro = ''; el.textContent = antes } }, 3500)
    return false
  }

  // ---------------------------------------------------------------- reading the week
  const fecha = (f) => new Date(`${f}T12:00:00Z`)
  const nombreDia = (f) => DIAS[fecha(f).getUTCDay()]
  const findeDe = (f) => [0, 6].includes(fecha(f).getUTCDay())
  const tituloSemana = (lunes) => {
    const a = fecha(lunes), b = new Date(a.getTime() + 6 * 86400000)
    return a.getUTCMonth() === b.getUTCMonth() ? `Semana del ${a.getUTCDate()} al ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}` : `Semana del ${a.getUTCDate()} de ${MESES[a.getUTCMonth()]} al ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`
  }
  const dias = () => { const s = est.datos?.semana; return s ? Object.keys(s.dias || {}).sort().map((f) => ({ f, ...s.dias[f], fest: (s.festivos || []).includes(f) })) : [] }
  /** 11 Dec (his ask): from Friday's new week until Sunday, the days left of this week stay in sight, only to read. */
  const quedan = () => {
    const a = est.datos?.anterior, s = est.datos?.semana, h = hoy()
    if (!a || !s || !(a.lunes < s.lunes)) return []
    return Object.keys(a.dias || {}).sort().filter((f) => f >= h && f < s.lunes).map((f) => ({ f, ...a.dias[f], fest: (a.festivos || []).includes(f) }))
  }
  const txt = (c) => (!c ? 'Sin plan' : c.fuera ? `Fuera${c.evento ? ': ' + c.evento : ''}` : c.congelado ? 'De congelados' : (c.platos || []).map((p) => p.nombre).join(' y ') || 'Sin plan')
  const principal = (c) => (c && c.platos ? c.platos.find((p) => COLOR[p.tipo] && !['crema', 'ensalada'].includes(p.tipo)) || c.platos[0] : null)
  const colorDia = (d) => { const p = principal(d.cena && d.cena.platos ? d.cena : d.comida); return p ? COLOR[p.tipo] || '#8aa0b0' : '#8aa0b0' }
  const deCuatro = (d) => findeDe(d.f) || d.fest
  // The names come from the sheet (its script's properties): the public code carries none.
  const nombres = () => est.datos?.nombres || []
  const diario = () => est.datos?.diario || ''
  const quien = (d, cual) => (cual === 'comida' && !deCuatro(d) ? (diario() && est.yo === diario() ? 'la tuya' : diario() || 'de diario') : d[cual] && d[cual].faltan && d[cual].faltan.length ? `sin ${d[cual].faltan.join(' ni ')}` : 'los cuatro')
  const clave = (f, cual) => `${f}-${cual}`
  /** The arc of sauce along the rim, its reductions falling away and two spheres opposite (the card «El emplatado»). */
  const salsa = (stroke, gotas, k = 0) => {
    const a0 = 200 + k * 9, a1 = a0 + 115, r = 52, P = (a) => [100 + r * Math.cos((a * Math.PI) / 180), 100 + r * Math.sin((a * Math.PI) / 180)]
    const [x0, y0] = P(a0), [x1, y1] = P(a1), [ex, ey] = P(a0 + 200)
    const g = [0, 1, 2, 3].map((n) => { const [x, y] = P(a1 + 14 + n * 11); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(5 - n * 1.1).toFixed(1)}" fill="${gotas}"/>` }).join('')
    return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="12" stroke-linecap="round"/>${g}<circle cx="${(ex - 9).toFixed(1)}" cy="${(ey - 4).toFixed(1)}" r="9" fill="${stroke}"/><circle cx="${(ex + 8).toFixed(1)}" cy="${(ey + 9).toFixed(1)}" r="5.5" fill="${stroke}" opacity=".8"/>`
  }
  const mini = (d, k) => `<svg class="mini" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="#fff" stroke="#d9e2de" stroke-width="5"/><circle cx="100" cy="100" r="66" fill="none" stroke="#eef2f0" stroke-width="4"/>${d.cena && d.cena.fuera ? '' : salsa(colorDia(d), '#b8892c', k)}</svg>`
  const hoy = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}` }

  // ---------------------------------------------------------------- the menu: the fridge
  function menu() {
    const s = est.datos.semana, e = est.datos.estado || {}, ds = dias(), cambios = e.cambios || {}, p = pend(), resp = { ...(e.resp || {}), ...p.resp }
    const apuntado = (d) => p.cambios[clave(d.f, 'cena')] || p.cambios[clave(d.f, 'comida')]
    // In «Cambiar cenas» mode the dinners move between the cards here, and go to Arzak together on «Hecho».
    const orden = est.editando ? est.orden : ds.map((_, i) => i)
    // Ronda 5, B «Hoy, en grande» (10 Dec): the menus lead. Arzak's note folds to two lines with «Leer todo»; the help
    // line only explains dragging in «Cambiar cenas»; today's card goes first and big (app.css).
    // 11 Dec (his ask): Arzak's note of the week goes after the week's menus, before the questions; the menus open.
    const nota = s.resumen ? `<div class="nota-semana"><p class="resumen${est.resumenAbierto ? ' abierto' : ''}">${esc(s.resumen)}</p><button class="leer" data-a="leer" aria-expanded="${!!est.resumenAbierto}">${est.resumenAbierto ? 'Plegar' : 'Leer todo'}</button></div>` : ''
    const q = quedan()
    const resto = q.length ? `<h3 class="tramo">Lo que queda de esta semana</h3><div class="rejilla quedan">${q.map((d, i) => `<button class="dia${d.f === hoy() ? ' hoy' : ''}" data-a="diaAnt" data-i="${i}" aria-label="${esc(cap(nombreDia(d.f)))}: ${esc(txt(d.cena))}">
        <div class="cd"><div><div class="nd">${esc(nombreDia(d.f))}</div><div class="num">${fecha(d.f).getUTCDate()}</div></div>${mini(d, i)}</div>
        ${deCuatro(d) ? `${d.fest ? '<div class="et">festivo</div>' : ''}<div class="cl"><span>Comida</span>${esc(txt(d.comida))}</div><div class="cl"><span>Cena</span>${esc(txt(d.cena))}</div>` : `<div class="cn">${esc(txt(d.cena))}</div>`}</button>`).join('')}</div>
      <h3 class="tramo">La semana que viene · ${esc(tituloSemana(s.lunes).replace(/^Semana /, ''))}</h3>` : ''
    return `${resto}<div class="editar-barra">${est.editando ? '<p class="ayuda">Arrastra una ficha sobre otra para cambiar sus cenas. Al terminar, pulsa Hecho.</p>' : ''}<button class="editar${est.editando ? ' si' : ''}" data-a="editar" aria-pressed="${est.editando}">${est.editando ? 'Hecho' : 'Cambiar cenas'}</button></div>
      <div class="rejilla${est.editando ? ' editando' : ''}" id="puerta">${ds.map((d, i) => { const cena = ds[orden[i]].cena, dd = { ...d, cena }, movida = orden[i] !== i; return `<button class="dia${d.f === hoy() ? ' hoy' : ''}${movida ? ' movida' : ''}${apuntado(d) || cambios[clave(d.f, 'cena')] || cambios[clave(d.f, 'comida')] ? ' pedido' : ''}" data-a="dia" data-i="${i}" aria-label="${esc(cap(nombreDia(d.f)))}: ${esc(txt(cena))}">
        <div class="cd"><div><div class="nd">${esc(nombreDia(d.f))}</div><div class="num">${fecha(d.f).getUTCDate()}</div></div>${mini(dd, i)}</div>
        ${deCuatro(d) /* weekends and holidays at home, the four of you: lunch and dinner; school days, only dinner (5 Dec) */
          ? `${d.fest ? '<div class="et">festivo</div>' : ''}<div class="cl"><span>Comida</span>${esc(txt(d.comida))}</div><div class="cl"><span>Cena</span>${esc(txt(cena))}</div>`
          : `<div class="cn">${esc(txt(cena))}</div>`}
        ${movida ? `<div class="et">antes, la del ${esc(nombreDia(ds[orden[i]].f))}</div>` : apuntado(d) ? '<div class="et apuntado">cambio sin enviar</div>' : cambios[clave(d.f, 'cena')] || cambios[clave(d.f, 'comida')] ? '<div class="et">cambio pedido a Arzak</div>' : ''}</button>` }).join('')}</div>
      ${nota}
      <div class="preguntas">${/* Answered: struck through with its answer, and still open to change (5 Dec, asked from home). */ (s.preguntas || []).map((q, i) => `<div class="pregunta${resp[i] ? ' hecha' : ''}"><span class="q">${esc(q)}</span>${resp[i] ? `<p class="dicho">${ICO.ok}Contestada: «${esc(resp[i])}»${p.resp[i] !== undefined ? '<em class="sin">sin enviar</em>' : ''}</p>` : ''}<div class="resp">${['Sí', 'No'].map((r) => `<button data-a="resp" data-i="${i}" data-r="${r}" aria-pressed="${plano(resp[i]) === plano(r)}">${r}</button>`).join('')}</div><form data-f="resp" data-i="${i}"><input name="r" placeholder="${resp[i] ? 'Cambiar la respuesta' : 'O escribe la respuesta'}" autocomplete="off" enterkeyhint="send"><button type="submit">Apuntar</button></form></div>`).join('')}
      <div class="pregunta nota-extra"><span class="q">¿Algo más que deba saber Arzak?</span>${(e.notas || []).map((n) => `<p class="dicho">${ICO.ok}${esc(n.por ? `${n.por}: ` : '')}«${esc(n.texto)}»</p>`).join('')}${p.notas.map((t) => `<p class="dicho">${ICO.ok}«${esc(t)}»<em class="sin">sin enviar</em></p>`).join('')}<form data-f="nota"><textarea name="t" rows="2" placeholder="Cualquier cosa importante: «el jueves viene la abuela», «hay pollo que gastar»…"></textarea><button type="submit">Apuntar</button></form></div></div>
      ${e.aprobado ? `<div class="aprobado"><small>Aprobada por ${esc(e.aprobado.por)}</small>La compra está lista</div>` : '<button class="aprobar" data-a="aprobar">Aprobar la semana</button>'}
      ${puedeAvisar() ? (est.avisos ? '<p class="ayuda avisos-si">Avisos activados en este móvil: te llega uno cuando Arzak cambia el menú.</p>' : '<button class="avisar" data-a="avisos">Avisarme cuando Arzak cambie el menú</button>') : ''}`
  }
  function diaAbierto(i) {
    const ant = !!est.hojaAnt, d = ant ? quedan()[i] : dias()[i], cambios = ant ? {} : (est.datos.estado || {}).cambios || {}, p = ant ? { cambios: {} } : pend()
    if (!d) return ''
    return `<button class="cerrar flota" data-a="cierraDia" aria-label="Cerrar">×</button><div class="hd">${mini(d, i).replace('class="mini"', '')}<div><small>${d.fest ? 'Festivo · coméis los cuatro' : findeDe(d.f) ? 'Fin de semana' : 'Día de cole'}</small><h2>${esc(cap(nombreDia(d.f)))} ${fecha(d.f).getUTCDate()}</h2></div></div>
      ${['comida', 'cena'].map((cual) => { const c = d[cual], k = clave(d.f, cual); return `<div class="comida"><span class="t">${cual === 'comida' ? 'Comida' : 'Cena'} · ${esc(quien(d, cual))}</span>
        ${!c || !c.platos ? `<div class="plato"><h3>${esc(txt(c))}</h3><div class="meta">${c && c.fuera ? 'en el calendario · no se cocina' : esc(c && c.nota ? c.nota : '')}</div></div>` : c.platos.map((p) => `<div class="plato"><h3>${esc(p.nombre)}</h3><div class="meta">${esc([p.tipo && p.tipo !== 'otro' ? p.tipo : '', p.receta && p.receta.minutos ? p.receta.minutos + ' min' : ''].filter(Boolean).join(' · '))}</div>${p.receta && (p.receta.ingredientes || []).length ? `<div class="rec"><h4>Ingredientes</h4><ul>${p.receta.ingredientes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h4>Pasos</h4><ol>${(p.receta.pasos || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}</div>`).join('')}
        ${c && c.nota && c.platos ? `<p class="nota">${esc(c.nota)}</p>` : ''}${p.cambios[k] ? `<p class="pedido apuntado">Apuntado, sin enviar: «${esc(p.cambios[k])}»</p>` : cambios[k] ? `<p class="pedido">Pedido a Arzak: «${esc(cambios[k])}»</p>` : ''}
        ${ant ? '' : `<button class="lnk" data-a="hoja" data-k="${k}">${p.cambios[k] ? 'Cambiar lo apuntado' : cambios[k] ? 'Cambiar lo pedido' : 'Pedir un cambio'}</button>`}</div>` }).join('')}`
  }

  // ---------------------------------------------------------------- the shopping
  function fila(x, extra = '') {
    // The quantity is a button: touched, it becomes a field to change it (5 Dec, his ask). Only one row at a time.
    const cant = est.editCant === x.id
      ? `<form class="cant" data-f="cant" data-id="${esc(x.id)}"><input name="c" value="${esc(x.cantidad)}" aria-label="Cantidad de ${esc(x.cosa)}" autocomplete="off" enterkeyhint="done"><button type="submit">OK</button></form>`
      : `<button class="q" data-a="cant" data-id="${esc(x.id)}" aria-label="Cambiar la cantidad de ${esc(x.cosa)}">${esc(x.cantidad) || '+ cantidad'}</button>`
    return `<div class="item${x.tachado ? ' hecho' : ''}"><button class="caja" data-a="tacha" data-id="${esc(x.id)}" aria-label="${x.tachado ? 'Destachar' : 'Tachar'} ${esc(x.cosa)}" aria-pressed="${x.tachado}">${ICO.ok}</button><span class="nn"><span class="n" data-a="tacha" data-id="${esc(x.id)}">${esc(x.cosa)}${x.de === 'casa' && x.por ? `<span class="por">añadido por ${esc(x.por)}</span>` : ''}</span>${extra}</span>${cant}<button class="x" data-a="quita" data-id="${esc(x.id)}" aria-label="Quitar ${esc(x.cosa)}">×</button></div>`
  }
  /** The week's dishes in order (Monday lunch first), to place each product under the first dish that needs it. */
  const ordenPlatos = () => dias().flatMap((d) => ['comida', 'cena'].flatMap((c) => ((d[c] && d[c].platos) || []).map((p) => plano(p.nombre))))
  function compra() {
    const xs = (est.datos.compra || []).filter((x) => !x.quitado)
    const h = xs.filter((x) => x.tachado).length
    // Each product once (5 Dec: carrots came out under the six dishes that use them): under the first dish of the
    // week that needs it. The others, behind a gold asterisk that opens a small sheet (his pick: tapping the name
    // keeps striking it, as in every row).
    const orden = ordenPlatos()
    const sitio = (p) => { const i = orden.indexOf(plano(p)); return i < 0 ? 1e6 : i }
    const porPlato = new Map()
    xs.forEach((x) => {
      const ps = x.platos && x.platos.length ? [...x.platos].sort((a, b) => sitio(a) - sitio(b)) : [x.de === 'casa' ? 'Lo que habéis añadido' : 'Varios']
      porPlato.set(ps[0], [...(porPlato.get(ps[0]) || []), { x, otros: ps.slice(1) }])
    })
    const grupos = [...porPlato].sort((a, b) => sitio(a[0]) - sitio(b[0]))
    return `<div class="lista"><p class="cuenta">${h} de ${xs.length} en el carro</p><div class="barra"><i style="width:${xs.length ? (h / xs.length) * 100 : 0}%"></i></div>
      <form class="anadir" data-f="anadir"><input name="cosa" placeholder="Añadir algo a la compra" autocomplete="off" enterkeyhint="done"><button type="submit">Añadir</button></form>
      <div class="vistas" role="group" aria-label="Ver la compra">${[['plato', 'Por plato'], ['pasillo', 'Por sección'], ['super', 'Por súper']].map(([v, t]) => `<button data-a="vistaCompra" data-v="${v}" aria-pressed="${est.vistaCompra === v}">${t}</button>`).join('')}</div>
      ${/* One view at a time (his pick, 5 Dec: a shopping list never shows a product twice) */ est.vistaCompra === 'plato' ? grupos.map(([p, v]) => `<div class="grupo"><h3>${esc(p)}<small>${v.filter((y) => y.x.tachado).length} de ${v.length}</small></h3>${v.map((y) => fila(y.x, (y.otros.length ? `<button class="ast" data-a="tambien" data-id="${esc(y.x.id)}" data-p="${esc(JSON.stringify(y.otros))}" aria-label="${esc(y.x.cosa)}: también para otros ${y.otros.length} platos">*</button>` : '') + etiquetaSuper(y.x))).join('')}</div>`).join('') : est.vistaCompra === 'super' ? porSuper(xs) : secciones(xs, '', etiquetaSuper)}</div>`
  }
  /** The supermarket sections, foldable; `k` keeps each block's open sections apart (Por súper has one per shop). */
  function secciones(xs, k, extra = () => '') {
    return SECCIONES.map((sec) => { const v = xs.filter((x) => (SECCIONES.includes(x.seccion) ? x.seccion : 'Otros') === sec); if (k && !v.length) return ''; const clave = k ? `${k}|${sec}` : sec; return `<details class="seccion" data-sec="${esc(clave)}"${est.abiertas?.has(clave) ? ' open' : ''}><summary>${esc(sec)}<small>${v.filter((x) => x.tachado).length} de ${v.length}</small></summary>${v.map((x) => fila(x, extra(x))).join('')}${k ? '' : `<form class="anadir" data-f="anadir" data-sec="${esc(sec)}"><input name="cosa" placeholder="Añadir en ${esc(sec.toLowerCase())}" autocomplete="off" enterkeyhint="done"><button type="submit">Añadir</button></form>`}</details>` }).join('')
  }
  // «Por súper» (his idea, 6 Dec): where to buy each thing. A thing goes to the shop of a suggestion they accepted
  // (its claves in the thing's name); the rest, to Mercadona, where they buy almost everything. Inside each shop, its
  // sections, so in the shop things come in order. In the other views, a small gold tag on what goes elsewhere.
  const SUPERS_COMPRA = ['Mercadona', 'Ahorramás', 'Alcampo']
  function superDe(x) {
    if (x.super && SUPERS_COMPRA.includes(x.super)) return x.super
    const nom = ` ${plano(x.cosa)} `
    const s = ((est.comparador && est.comparador.sugerencias) || []).find((y) => y.estado === 'aceptada' && (y.claves || []).length && y.claves.every((k) => nom.includes(` ${k} `) || nom.includes(` ${k}s `) || nom.includes(` ${k}es `)))
    return s ? s.super : 'Mercadona'
  }
  const etiquetaSuper = (x) => { const s = superDe(x); return s === 'Mercadona' ? '' : `<span class="en-super">${esc(s)}</span>` }
  function porSuper(xs) {
    if (est.comparador === null) leerComparador()
    const bloques = SUPERS_COMPRA.map((s) => [s, xs.filter((x) => superDe(x) === s)]).filter(([, v]) => v.length)
    const solo = bloques.length === 1 && bloques[0][0] === 'Mercadona'
    return `${solo ? '<p class="nota-super">Todo va a Mercadona. Cuando aceptéis una sugerencia del comparador, lo que toque comprar en otro súper saldrá aquí aparte.</p>' : ''}${bloques.map(([s, v]) => `<section class="super"><h3 class="super-t">${esc(s)}<small>${v.filter((x) => x.tachado).length} de ${v.length}</small></h3>${secciones(v, s)}</section>`).join('')}`
  }

  // ---------------------------------------------------------------- adding to the shopping by voice or by hand
  // «dos litros de leche, una barra de pan y papel higiénico» → three things, each with its quantity and its section.
  const NUMEROS = { un: '1', una: '1', uno: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8', nueve: '9', diez: '10', doce: '12', media: '1/2', medio: '1/2' }
  const UNIDAD = '(?:kilos?|kg|gramos|gr?|litros?|l|ml|unidades|ud|paquetes?|latas?|botes?|bolsas?|docenas?|barras?|botellas?|tarrinas?|cajas?|bandejas?|briks?|bricks?|piezas?|manojos?|mallas?)'
  function trocear(texto) {
    return String(texto)
      .split(/\s*(?:,|;|\n|\s+y\s+|\s+e\s+(?=[^aeiou\s])|\s+tambi[eé]n\s+|\s+adem[aá]s\s+)\s*/i)
      .map((t) => t.trim().replace(/^(?:y|e|tambi[eé]n|adem[aá]s)\s+/i, '').replace(/[.]+$/, ''))
      .filter(Boolean)
      .map((t) => {
        const pal = t.split(/\s+/)
        if (NUMEROS[plano(pal[0])]) pal[0] = NUMEROS[plano(pal[0])]
        const s = pal.join(' ')
        const m = new RegExp(`^(\\d+(?:[.,/]\\d+)?\\s*(?:${UNIDAD})?)(?:\\s+de)?\\s+(.+)$`, 'i').exec(s)
        const cosa = (m ? m[2] : s).replace(/^(?:de|el|la|los|las|unos|unas)\s+/i, '')
        return { cosa: (cosa.charAt(0).toUpperCase() + cosa.slice(1)).slice(0, 60), cantidad: m ? m[1].trim().slice(0, 30) : '' }
      })
      .filter((x) => x.cosa.length > 1)
  }
  // The section of a thing by its words; the longest match wins («tomate frito» is Despensa, «tomate» is Fruta).
  const POR_SECCION = {
    'Fruta y verdura': ['manzana', 'platano', 'pera', 'naranja', 'mandarina', 'limon', 'lima', 'fresa', 'uva', 'kiwi', 'melon', 'sandia', 'pina', 'melocoton', 'cereza', 'ciruela', 'aguacate', 'tomate', 'lechuga', 'cebolla', 'cebolleta', 'ajo', 'patata', 'zanahoria', 'calabacin', 'berenjena', 'pimiento', 'pepino', 'espinaca', 'brocoli', 'coliflor', 'judia verde', 'judias verdes', 'puerro', 'seta', 'perejil', 'cilantro', 'apio', 'calabaza', 'alcachofa', 'esparrago', 'rucula', 'canonigo', 'fruta', 'verdura', 'ensalada', 'boniato', 'jengibre', 'champinon', 'col', 'repollo', 'remolacha', 'nabo', 'hierbabuena', 'albahaca'],
    'Carnicería': ['pollo', 'pechuga', 'muslo', 'contramuslo', 'ternera', 'cerdo', 'lomo', 'solomillo', 'chuleta', 'costilla', 'carne', 'picada', 'hamburguesa', 'filete', 'cordero', 'conejo', 'pavo', 'albondiga', 'salchicha', 'panceta', 'secreto', 'presa', 'entrecot', 'alitas', 'higado', 'morcilla'],
    'Pescadería': ['merluza', 'lubina', 'dorada', 'salmon', 'atun fresco', 'bacalao', 'gamba', 'langostino', 'mejillon', 'calamar', 'sepia', 'pulpo', 'almeja', 'boqueron', 'sardina', 'pescado', 'rape', 'emperador', 'trucha', 'lenguado', 'gallo', 'chipiron', 'navaja', 'berberecho'],
    'Charcutería y quesos': ['jamon', 'chorizo', 'salchichon', 'fuet', 'fiambre', 'pavo en lonchas', 'queso', 'mortadela', 'lomo embuchado', 'bacon', 'beicon', 'paleta', 'cecina', 'sobrasada', 'lonchas'],
    'Lácteos y huevos': ['leche', 'yogur', 'huevo', 'mantequilla', 'nata', 'kefir', 'batido', 'natillas', 'flan', 'cuajada', 'queso fresco', 'requeson', 'margarina', 'actimel'],
    'Panadería': ['pan', 'barra', 'baguette', 'pan de molde', 'picos', 'regana', 'tostadas', 'bolleria', 'croissant', 'cruasan', 'magdalena', 'bizcocho', 'pan integral', 'chapata', 'hogaza', 'napolitana', 'donut'],
    'Despensa': ['arroz', 'pasta', 'macarron', 'espagueti', 'spaghetti', 'fideo', 'tallarin', 'lenteja', 'garbanzo', 'alubia', 'judion', 'harina', 'azucar', 'sal', 'aceite', 'vinagre', 'tomate frito', 'tomate triturado', 'atun', 'conserva', 'lata', 'maiz', 'cafe', 'cacao', 'cola cao', 'colacao', 'galleta', 'cereal', 'especia', 'pimienta', 'oregano', 'pimenton', 'comino', 'caldo', 'mayonesa', 'ketchup', 'mostaza', 'miel', 'mermelada', 'chocolate', 'frutos secos', 'nuez', 'nueces', 'almendra', 'aceituna', 'cous cous', 'cuscus', 'quinoa', 'avena', 'pan rallado', 'levadura', 'infusion', 'manzanilla', 'legumbre', 'pure de patata', 'sopa', 'gazpacho', 'tortitas', 'snack', 'patatas fritas', 'palomitas'],
    'Congelados': ['congelado', 'congelada', 'helado', 'pizza', 'guisantes', 'croqueta', 'varitas', 'rebozado', 'nuggets', 'hielo', 'empanadilla', 'san jacobo', 'verduras congeladas', 'pescado congelado'],
    'Bebidas': ['agua', 'zumo', 'refresco', 'coca cola', 'cocacola', 'cerveza', 'vino', 'gaseosa', 'tonica', 'aquarius', 'nestea', 'bebida', 'fanta', 'sidra', 'cava', 'mosto', 'leche de avena', 'bebida de avena'],
    'Droguería y limpieza': ['papel higienico', 'papel de cocina', 'servilleta', 'detergente', 'suavizante', 'lavavajillas', 'friegasuelos', 'fregasuelos', 'lejia', 'jabon', 'champu', 'gel', 'pasta de dientes', 'dentifrico', 'cepillo', 'desodorante', 'bolsas de basura', 'bolsa de basura', 'estropajo', 'bayeta', 'panuelos', 'colonia', 'compresa', 'cuchilla', 'insecticida', 'ambientador', 'limpiacristales', 'papel de aluminio', 'papel aluminio', 'film', 'toallitas', 'panales'],
  }
  const PALABRAS = Object.entries(POR_SECCION).flatMap(([sec, ps]) => ps.map((p) => [p, sec])).sort((a, b) => b[0].length - a[0].length)
  function seccionDe(cosa) {
    const t = ` ${plano(cosa).replace(/[^a-z0-9ñ]+/g, ' ')} `
    // Something already in this week's list keeps the section it has there.
    const ya = ((est.datos && est.datos.compra) || []).find((x) => plano(x.cosa) === plano(cosa) && x.seccion && x.seccion !== 'Otros')
    if (ya) return ya.seccion
    const hit = PALABRAS.find(([p]) => new RegExp(` ${p}(?:s|es)? `).test(t))
    return hit ? hit[1] : 'Otros'
  }

  // ---------------------------------------------------------------- Platos (his pick, ronda 3: P2 + P1's search)
  // Cards with filters that combine, «Catálogo | Para probar», a search by name or ingredient, and a tapped card opens
  // the whole dish: ingredients, recipe and its marks (that can be changed). The catalogue is the PC's, read apart.
  async function leerPlatos() {
    if (!URL_HOJA || !CLAVE) return
    try {
      const d = await (await fetch(`${URL_HOJA}?clave=${encodeURIComponent(CLAVE)}&que=platos`, { cache: 'no-store' })).json()
      if (d.ok) { est.platos = d.platos || { catalogo: [], probar: [] }; pinta() }
    } catch { /* the screen keeps what it had */ }
  }
  const miniTipo = (tipo, k) => `<svg class="mini" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="#fff" stroke="#d9e2de" stroke-width="5"/><circle cx="100" cy="100" r="66" fill="none" stroke="#eef2f0" stroke-width="4"/>${salsa(COLOR[tipo] || '#8aa0b0', '#b8892c', k)}</svg>`
  const temporadaHoy = () => ([11, 0, 1, 2].includes(new Date().getMonth()) ? 'invierno' : [5, 6, 7, 8].includes(new Date().getMonth()) ? 'verano' : '')
  const etiq = (p) => `<span class="mm">${p.cuando ? `<span class="m3 cc">${p.cuando === 'las dos' ? 'Comida y cena' : cap(p.cuando)}</span>` : ''}${p.unico === true ? '<span class="m3 un">Plato único</span>' : ''}${p.ninos === true ? `<span class="m3 ni">${ICO.nino}Niños</span>` : ''}${p.minutos ? `<span class="m3">${ICO.reloj}${p.minutos} min</span>` : ''}${p.temporada && p.temporada !== 'todo el año' ? `<span class="m3 tem">${esc(p.temporada)}</span>` : ''}${p.estado === 'nuevo' ? '<span class="m3 nuevo">nuevo</span>' : ''}</span>`
  const FILTROS = [['comida', 'Comida'], ['cena', 'Cena'], ['unico', 'Plato único'], ['ninos', 'Gusta a los niños'], ['rapido', 'Rápido'], ['temporada', 'De temporada']]
  // By kind of dish (his ask, 6 Dec: «carne, y que salgan todas las recetas de carne»). Several at once add up (carne
  // or pescado); with the other filters and the search, all must hold. Only the kinds the catalogue has are shown.
  const TIPOS = [['carne', 'Carne', ['carne']], ['pescado', 'Pescado', ['pescado']], ['legumbre', 'Legumbre', ['legumbre']], ['arroz', 'Arroz', ['arroz']], ['pasta', 'Pasta', ['pasta']], ['huevo', 'Huevo', ['huevo']], ['verdura', 'Verdura y ensalada', ['verdura', 'ensalada']], ['crema', 'Cremas y sopas', ['crema', 'sopa']]]
  const grupoDe = (tipo) => (TIPOS.find((x) => x[2].includes(tipo)) || [])[0] || ''
  function platosVisibles() {
    const q = plano(est.busca), f = est.filtros, t = temporadaHoy()
    return ((est.platos && est.platos.catalogo) || []).filter((p) => p.estado !== 'quitado').filter((p) => {
      if (est.tipos.size && !est.tipos.has(grupoDe(p.tipo))) return false
      if (q && !plano(p.nombre).includes(q) && !((p.receta && p.receta.ingredientes) || []).some((i) => plano(i).includes(q))) return false
      if (f.has('comida') && p.cuando === 'cena') return false
      if (f.has('cena') && p.cuando === 'comida') return false
      if (f.has('ninos') && p.ninos !== true) return false
      if (f.has('unico') && p.unico !== true) return false
      if (f.has('rapido') && !(p.minutos && p.minutos <= 30)) return false
      if (f.has('temporada') && t && p.temporada && p.temporada !== 'todo el año' && p.temporada !== t) return false
      return true
    }).sort((a, b) => (b.veces || 0) - (a.veces || 0) || a.nombre.localeCompare(b.nombre, 'es'))
  }
  const fichasHtml = (vs) => `<div class="fichas">${vs.map((p, i) => `<button class="ficha" data-a="plato" data-id="${esc(p.id)}"><span class="ar">${miniTipo(p.tipo, i)}<span class="tipo" style="color:${COLOR[p.tipo] || '#8aa0b0'}">${esc(p.tipo || '')}</span></span><span class="nom">${esc(p.nombre)}</span>${etiq(p)}</button>`).join('') || `<p class="vacio">${est.busca || est.filtros.size || est.tipos.size ? 'Ningún plato con eso. Quita algún filtro o cambia la búsqueda.' : 'El catálogo está vacío todavía.'}</p>`}</div>`
  function platosVista() {
    if (!est.platos) { leerPlatos(); return '<p class="aviso">Leyendo vuestros platos…</p>' }
    const probar = (est.platos.probar || []).filter((r) => r.estado !== 'no')
    const seg = `<div class="vistas" role="group" aria-label="Ver los platos"><button data-a="seg" data-v="cat" aria-pressed="${est.seg === 'cat'}">Catálogo</button><button data-a="seg" data-v="probar" aria-pressed="${est.seg === 'probar'}">Para probar${probar.length ? ` <b>${probar.length}</b>` : ''}</button></div>`
    if (est.seg === 'probar') {
      return `<div class="lista platos">${seg}${probar.length ? `<div class="recos">${probar.map((r, i) => `<article class="reco">${miniTipo(r.tipo, i + 3)}<div><h4>${esc(r.nombre)}</h4>${r.porque ? `<p class="por">${esc(r.porque)}</p>` : ''}<p class="de">Idea de ${esc(r.fuente || 'Arzak')}${r.cuando ? ` · ${esc(r.cuando)}` : ''}${r.minutos ? ` · ${r.minutos} min` : ''}</p>${r.estado === 'probar' ? '<p class="dicho">Pedido a Arzak: lo pone esta semana. Si os gusta, pasa al catálogo.</p>' : `<div class="dos"><button class="b3 si" data-a="probarPlato" data-id="${esc(r.id)}" data-v="probar">Probar esta semana</button><button class="b3" data-a="probarPlato" data-id="${esc(r.id)}" data-v="no">No, gracias</button></div>`}</div></article>`).join('')}</div>` : '<p class="vacio">Todavía no hay platos para probar. Arzak trae dos o tres cada viernes con el menú.</p>'}</div>`
    }
    const vs = platosVisibles()
    const quitados = (est.platos.catalogo || []).filter((p) => p.estado === 'quitado')
    return `<div class="lista platos">${seg}
      <label class="busca">${ICO.lupa}<input id="busca" placeholder="Buscar un plato o un ingrediente" value="${esc(est.busca)}" autocomplete="off" enterkeyhint="search"></label>
      <div class="filtros tipos" role="group" aria-label="Por tipo de plato">${TIPOS.filter(([k]) => (est.platos.catalogo || []).some((p) => p.estado !== 'quitado' && grupoDe(p.tipo) === k)).map(([k, t, ts]) => `<button data-a="tipo" data-v="${k}" aria-pressed="${est.tipos.has(k)}"><i style="background:${COLOR[ts[0]] || '#8aa0b0'}"></i>${t}</button>`).join('')}</div>
      <div class="filtros">${FILTROS.map(([k, t]) => `<button data-a="filtro" data-v="${k}" aria-pressed="${est.filtros.has(k)}">${t}</button>`).join('')}</div></div>
      ${fichasHtml(vs)}
      <div class="lista platos"><form class="anadir" data-f="anadirPlato"><input name="plato" placeholder="Añadir un plato que hacéis" autocomplete="off" enterkeyhint="done"><button type="submit">Añadir</button></form>
      ${quitados.length ? `<details class="seccion quitados"><summary>Quitados del catálogo<small>${quitados.length}</small></summary>${quitados.map((p) => `<div class="item"><span></span><span class="n">${esc(p.nombre)}</span><span></span><button class="q" data-a="volverPlato" data-id="${esc(p.id)}">Volver a poner</button></div>`).join('')}</details>` : ''}</div>`
  }
  function fichaPlato() {
    const p = ((est.platos && est.platos.catalogo) || []).find((x) => x.id === est.plato)
    if (!p) return ''
    const opc = (campo, valores, actual) => `<div class="opc">${valores.map(([v, t]) => `<button data-a="marca" data-campo="${campo}" data-v="${v}" aria-pressed="${actual === (v === 'true' ? true : v === 'false' ? false : v)}">${t}</button>`).join('')}</div>`
    const r = p.receta || {}
    return `<button class="cerrar flota" data-a="cierraPlato" aria-label="Cerrar">×</button><div class="hd">${miniTipo(p.tipo, 2).replace('class="mini"', '')}<div><small>${esc(p.tipo || '')} · ${p.veces ? `hecho ${p.veces} ${p.veces === 1 ? 'vez' : 'veces'}` : 'aún sin hacer con Arzak'}</small><h2>${esc(p.nombre)}</h2></div></div>
      ${(r.ingredientes || []).length || (r.pasos || []).length ? `<div class="rec"><h4>Ingredientes</h4><ul>${(r.ingredientes || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h4>Pasos</h4><ol>${(r.pasos || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>` : '<p class="meta">Arzak completará su receta en la próxima vuelta.</p>'}
      <p class="meta">${[p.minutos ? `${p.minutos} min` : '', p.dificultad || ''].filter(Boolean).join(' · ')}</p>
      <h4 class="marca-t">Cuándo</h4>${opc('cuando', [['comida', 'Comida'], ['cena', 'Cena'], ['las dos', 'Las dos']], p.cuando)}
      <h4 class="marca-t">Plato único</h4>${opc('unico', [['true', 'Sí, va solo'], ['false', 'No']], p.unico)}
      <h4 class="marca-t">A los niños</h4>${opc('ninos', [['true', 'Les gusta'], ['false', 'No']], p.ninos)}
      <h4 class="marca-t">Temporada</h4>${opc('temporada', [['todo el año', 'Todo el año'], ['invierno', 'Invierno'], ['verano', 'Verano']], p.temporada)}
      <div class="chips"><button class="chip" data-a="cierraPlato">Hecho</button><button class="chip quitar" data-a="quitarPlato" data-id="${esc(p.id)}">Quitar del catálogo</button></div>`
  }
  /** One change in Platos: shown at once, then to the sheet (which answers with the whole catalogue). */
  function cambiaPlato(op, extra) {
    const c = (est.platos && est.platos.catalogo) || [], pr = (est.platos && est.platos.probar) || []
    const x = c.find((y) => y.id === extra.id), r = pr.find((y) => y.id === extra.id)
    if (op === 'marcas' && x) Object.assign(x, extra.campos)
    if (op === 'quitar' && x) x.estado = 'quitado'
    if (op === 'volver' && x) x.estado = 'catalogo'
    if ((op === 'probar' || op === 'no') && r) r.estado = op
    pinta()
    return enviar('plato', { op, ...extra })
  }

  // ---------------------------------------------------------------- El comparador (his pick, ronda 3: A1)
  // The month and what each supermarket took, two suggestions with what they save (Aceptar / No), this week's offers
  // on their things, and the despensa with «Esta semana», which puts it in the shopping (his question: yes, directly).
  // Before the PC's first run there is nothing to show: it says so and invents nothing.
  async function leerComparador() {
    if (!URL_HOJA || !CLAVE) return
    try {
      const d = await (await fetch(`${URL_HOJA}?clave=${encodeURIComponent(CLAVE)}&que=comparador`, { cache: 'no-store' })).json()
      if (d.ok) { est.comparador = d.comparador || false; pinta() }
    } catch { /* the screen keeps what it had */ }
  }
  const eur = (n) => `${Number(n || 0).toFixed(2).replace('.', ',')} €`
  const SUP_ORDEN = ['Mercadona', 'Ahorramás', 'Alcampo']
  function comparadorVista() {
    if (est.comparador === null) { leerComparador(); return `<div class="lista">${botonTicket()}<p class="aviso">Leyendo el comparador…</p></div>` }
    const c = est.comparador
    if (!c || !c.mes) return `<div class="lista">${botonTicket()}<div class="igual">${ICO.comparador}<p><b>El comparador se enciende con vuestros tickets</b>Cada jueves por la noche Arzak lee los tickets nuevos y los precios de Ahorramás y Alcampo. Entonces saldrá aquí lo gastado en el mes, dos sugerencias para ahorrar y la despensa con lo que toca reponer.</p></div></div>`
    const m = c.mes
    const sups = SUP_ORDEN.filter((s) => m.porSuper && m.porSuper[s])
    const nuevas = (c.sugerencias || []).filter((s) => s.estado !== 'no').slice(0, 4)
    const enCompra = new Set(((est.datos && est.datos.compra) || []).filter((x) => !x.quitado).map((x) => plano(x.cosa)))
    const desp = (c.despensa || []).slice(0, 10)
    return `<div class="lista">${botonTicket()}
      <div class="mes"><div class="fila-mes"><span>${esc(m.etiqueta)}</span><b>${eur(m.total)}</b></div>
        <div class="barra-mes">${sups.map((s, i) => `<i class="s${i}" style="flex:${m.porSuper[s]}" title="${esc(s)}"></i>`).join('')}</div>
        <ul class="sup">${sups.map((s, i) => `<li><i class="s${i}"></i>${esc(s)}<b>${eur(m.porSuper[s])}</b></li>`).join('')}</ul>
        <p class="ahorrado">${c.ahorrado ? `Ahorrado con lo aceptado: <b>${eur(c.ahorrado)} al mes</b>` : 'Ahorrado con lo aceptado: nada todavía'}</p></div>
      <h2 class="tit">Esta semana <small>${nuevas.length ? (nuevas.length === 1 ? 'una sugerencia' : `${nuevas.length} sugerencias`) : 'sin sugerencias'}</small></h2>
      ${nuevas.length ? `<div class="sugs">${nuevas.map((s) => `<article class="sug${s.estado === 'aceptada' ? ' si' : ''}"><div class="sug-cab"><span class="tipo">${esc(s.tipo || '')}</span><b class="ah">−${eur(s.ahorroMes)}<small>al mes</small></b></div><h4>${esc(s.titulo)}</h4><p>${esc(s.texto)}</p>${s.estado === 'aceptada' ? '<p class="dicho">Aceptada: Arzak la pone así en la compra.</p>' : `<div class="dos"><button class="b3 si" data-a="sugerencia" data-id="${esc(s.id)}" data-v="aceptar">Aceptar</button><button class="b3" data-a="sugerencia" data-id="${esc(s.id)}" data-v="no">No</button></div>`}</article>`).join('')}</div>` : '<p class="vacio">Esta semana no hay nada claramente más barato en otro súper. Cada ticket nuevo afina los precios.</p>'}
      ${tamanosVista(c)}
      ${(c.ofertas || []).length ? `<h2 class="tit">Ofertas en lo vuestro <small>de esta semana</small></h2><div class="ofertas">${c.ofertas.slice(0, 8).map((o) => `<div class="ofe"><span><b>${esc(o.nombre)}</b><small>${esc(o.producto || '')}</small></span><em>${eur(o.precio)}<small>${esc(o.super)}</small></em></div>`).join('')}</div>` : ''}
      ${desp.length ? `<h2 class="tit">La despensa <small>sale sola de los tickets</small></h2><div class="desp">${desp.map((d) => { const ya = enCompra.has(plano(d.nombre)); return `<div class="dfila${d.toca ? ' toca' : ''}"><span><b>${esc(d.nombre)}</b><small>Lo compráis cada ${d.cadaDias} días · la última, hace ${d.pasan}</small></span>${ya ? '<em class="ya">En la compra</em>' : `<button class="b3${d.toca ? ' si' : ''}" data-a="reponer" data-id="${esc(d.id)}">Esta semana</button>`}</div>` }).join('')}</div>` : ''}
      ${informeVista(c.informe)}
    </div>`
  }
  // ---------------------------------------------------------------- ¿De qué tamaño lo compráis? (6 Dec)
  // The tickets almost never say how much a package holds. Four at a time, what you buy most first: «Sí» to the size
  // Ahorramás sells, «Otro tamaño» with yours, or «No lo sé» (never asked again). With it the PC compares by the kilo
  // or the litre, redoes the comparador at once and the next ones come.
  function tamanosVista(c) {
    const ts = (c.tamanos || []).filter((t) => !t.estado || t.estado === 'nueva')
    if (!ts.length) return ''
    const total = ts.length + (Number(c.tamanosQuedan) || 0)
    return `<h2 class="tit">¿De qué tamaño lo compráis? <small>${total > ts.length ? `${ts.length} de ${total}` : ts.length === 1 ? 'uno por confirmar' : `${ts.length} por confirmar`}</small></h2>
      <p class="nota-tam">Los tickets casi nunca dicen el tamaño. Con él, Arzak compara por kilo o por litro. Se pregunta una sola vez.</p>
      <div class="sugs">${ts.map((t) => `<article class="sug tam"><h4>${esc(t.nombre)}</h4><p>En Ahorramás: <b>${esc(t.propuesta)}</b><small class="prod">${esc(t.producto || '')}</small></p>${est.tamOtro === t.id
        ? `<form data-f="tamano" data-id="${esc(t.id)}"><input name="t" placeholder="Por ejemplo, 800 g o 1 l" autocomplete="off" enterkeyhint="send" aria-label="El tamaño con que compráis ${esc(t.nombre)}"><button type="submit">Guardar</button></form>${est.tamMal === t.id ? '<p class="tam-mal">Escribe la cifra y la unidad: 800 g, 1 kg, 1,5 l…</p>' : ''}<button class="b3 vuelve" data-a="tamano" data-id="${esc(t.id)}" data-v="cancela">Volver</button>`
        : `<div class="dos"><button class="b3 si" data-a="tamano" data-id="${esc(t.id)}" data-v="si">Sí, <span class="tam-v">${esc(t.propuesta)}</span></button><button class="b3" data-a="tamano" data-id="${esc(t.id)}" data-v="otro">Otro tamaño</button><button class="b3" data-a="tamano" data-id="${esc(t.id)}" data-v="nose">No lo sé</button></div>`}</article>`).join('')}</div>`
  }
  /** A typed size, tidy: «800g» → «800 g», «1,5 L» → «1,5 l»; not a size → ''. The sheet checks it again. */
  function tamanoEscrito(v) {
    const s = String(v || '').toLowerCase().replace(/\s+/g, ' ').trim()
    const m = s.length <= 20 && /^(?:(\d+) ?[x×] ?)?(\d+(?:[.,]\d+)?) ?(kg|gr|g|ml|cl|l)$/.exec(s)
    return m && Number(m[2].replace(',', '.')) > 0 ? `${m[1] ? `${m[1]} x ` : ''}${m[2]} ${m[3] === 'gr' ? 'g' : m[3]}` : ''
  }
  async function contestaTamano(id, op, formato = '') {
    const t = ((est.comparador && est.comparador.tamanos) || []).find((y) => y.id === id)
    if (!t) return
    t.estado = op
    est.tamOtro = null
    est.tamMal = null
    pinta()
    const ok = await enviar('tamano', { id, op, formato })
    if (ok) aviso(op === 'nose' ? `${t.nombre}: no volverá a salir` : `${t.nombre}: ${op === 'si' ? t.propuesta : formato}. Arzak recalcula el comparador en unos minutos`)
    else { t.estado = 'nueva'; pinta() }
  }
  // ---------------------------------------------------------------- El informe del mes, animado (7 Dec, his pick: B)
  // Last in the comparador: the month told as a short film of line drawings (informe.js), from the script the PC fills
  // with the code's numbers (comparador.informe.guion). An older comparador without it says the film is on its way;
  // the old charts are gone. The box itself is put in by pinta(), so it keeps playing across the app's redraws.
  const guionDe = (inf) => {
    const g = inf && inf.guion
    if (Array.isArray(g)) return { escenas: g, resumen: inf.resumen, periodo: inf.etiqueta || '', mes: inf.mes || '' }
    return g && typeof g === 'object' && Array.isArray(g.escenas) && g.escenas.length ? g : null
  }
  function informeVista(inf) {
    if (!inf) return ''
    if (!guionDe(inf) || !window.ArzakInforme) return '<div class="informe-anim"><p class="iv-llega">El informe animado llega con el próximo cálculo del comparador.</p></div>'
    return '<div class="informe-anim" id="informe-anim"></div>'
  }
  const montaInforme = () => {
    if (!window.ArzakInforme) return
    const sitio = est.vista === 'comparador' ? $('informe-anim') : null
    window.ArzakInforme.monta(sitio, sitio && guionDe(est.comparador && est.comparador.informe), { esc, SUP_ORDEN })
  }
  // «Subir ticket» (A1): a photo of the ticket (or its PDF) to their Drive through the sheet; the PC reads it. A photo is
  // made smaller first (the long side to 1800 px, JPEG), so it travels fast and the text stays readable.
  const botonTicket = () => `<label class="ticket${est.subiendo ? ' subiendo' : ''}">${ICO.camara}<span><b>${est.subiendo ? 'Subiendo el ticket…' : 'Subir ticket'}</b>${est.subiendo ? 'No cierres la app' : 'Foto al salir del súper, o el PDF'}</span><input type="file" id="ticket" accept="image/*,application/pdf"${est.subiendo ? ' disabled' : ''}></label>`
  const aBase64 = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => mal(r.error); r.readAsDataURL(blob) })
  async function achicar(file) {
    if (!/^image\//.test(file.type) || /heic/i.test(file.type)) return file
    try {
      const img = await createImageBitmap(file)
      const k = Math.min(1, 1800 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      return await new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.85))
    } catch { return file }
  }
  async function subirTicket(file) {
    if (!file) return
    if (file.size > 25 * 1024 * 1024) return aviso('Ese archivo es demasiado grande para un ticket')
    est.subiendo = true
    pinta()
    try {
      const b = await achicar(file)
      const mime = b.type || file.type || 'image/jpeg'
      const hoy = new Date()
      const nombre = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')} ${est.yo || 'casa'} ${String(hoy.getHours()).padStart(2, '0')}${String(hoy.getMinutes()).padStart(2, '0')}`
      if (await enviar('ticket', { nombre, mime, datos: await aBase64(b) })) aviso('Ticket guardado: Arzak lo leerá')
    } catch (e) {
      aviso(`No se ha podido subir: ${String(e.message || e).slice(0, 60)}`)
    }
    est.subiendo = false
    pinta()
  }

  // ---------------------------------------------------------------- the screen
  function portada() {
    // The app on the home screen keeps its own storage (iPhone) and has no address bar: the link is pasted here.
    if (!CLAVE) return `<div class="portada">${LOGO}<h1>ARZAK</h1><p>Pega aquí el enlace con la clave de casa (cópialo del mensaje donde lo tengas).</p><form class="clave" data-f="clave"><input name="k" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pega el enlace" aria-label="Enlace con la clave de casa"><button class="chip" type="submit">Entrar</button></form>${est.claveMal ? '<p class="mal">Ese enlace no lleva la clave: cópialo entero.</p>' : ''}</div>`
    if (!est.yo || (nombres().length && !nombres().includes(est.yo))) return `<div class="portada">${LOGO}<h1>ARZAK</h1><p>El menú de la semana y la compra de casa. ¿Quién eres?</p><div class="chips">${nombres().length ? nombres().map((n) => `<button class="chip" data-a="yo" data-n="${esc(n)}">${esc(n)}</button>`).join('') : `<p>${est.error ? esc(est.error) : 'Leyendo…'}</p>`}</div></div>`
    return ''
  }
  // 10 Dec (web-design-guidelines review, his «arregla esas 5 cosas»): every repaint rewrote the whole app, so a
  // field being typed in lost its text and the keyboard closed when a reply arrived mid-typing. Its text, focus and
  // caret are kept, except for the form just sent (its text was added on purpose and must stay gone).
  const claveCampo = (el) => { const f = el.closest('form'); return `${f?.dataset.f || ''}|${f?.dataset.id || f?.dataset.sec || ''}|${el.name || el.id || el.getAttribute('placeholder') || ''}` }
  let enviado = { clave: '', t: 0 }
  document.addEventListener('submit', (e) => { const f = e.target; const c = f?.querySelector?.('input,textarea'); if (c) enviado = { clave: claveCampo(c), t: Date.now() } }, true)
  function guardaCampo() {
    const a = document.activeElement
    if (!a || !$('app')?.contains(a) || !['INPUT', 'TEXTAREA'].includes(a.tagName) || a.type === 'file') return null
    const clave = claveCampo(a)
    if (clave === enviado.clave && Date.now() - enviado.t < 1500) return null
    return { clave, valor: a.value, ini: a.selectionStart, fin: a.selectionEnd }
  }
  function devuelveCampo(g) {
    if (!g) return
    const el = [...$('app').querySelectorAll('input,textarea')].find((x) => claveCampo(x) === g.clave)
    if (!el) return
    el.value = g.valor
    try { el.focus({ preventScroll: true }); el.setSelectionRange(g.ini ?? g.valor.length, g.fin ?? g.valor.length) } catch {}
  }
  function pinta() {
    const campo = guardaCampo()
    const p = portada()
    const s = est.datos?.semana
    const hojaK = est.hoja
    const [hf, hc] = hojaK ? [hojaK.slice(0, 10), hojaK.slice(11)] : []
    const dHoja = hojaK ? dias().find((d) => d.f === hf) : null
    const top = $('cuerpo')?.scrollTop ?? 0
    $('app').innerHTML = `${p}
      <header class="cab"><div><div class="marca">${LOGO}ARZAK</div><div class="sem">${/* 11 Dec (his ask): no «al día HH:MM», so the line fits and the logo can grow */ s ? esc(tituloSemana(s.lunes)) : 'Sin semana todavía'}</div>
        <div class="yo" role="group" aria-label="Quién eres">${nombres().map((n) => `<button data-a="yo" data-n="${esc(n)}" aria-pressed="${est.yo === n}">${esc(n)}</button>`).join('')}</div></div>
        <button class="act${est.gira || est.cargando ? ' gira' : ''}" data-a="act" aria-label="Actualizar">${ICO.act}<span>Actualizar</span></button></header>
      <main class="cuerpo" id="cuerpo">${est.error ? `<p class="aviso mal">${esc(est.error)}</p>` : ''}${est.vista === 'platos' ? platosVista() : est.vista === 'comparador' ? comparadorVista() : !s ? `<p class="aviso">${est.cargando ? 'Leyendo la semana…' : 'Arzak todavía no ha dejado ninguna semana. Llega el viernes por la tarde.'}</p>` : est.vista === 'compra' ? compra() : menu()}</main>
      ${s && nPend() ? `<div class="aplicar-barra"><span><b>${nPend() === 1 ? 'Un cambio' : `${nPend()} cambios`}</b> sin enviar a Arzak</span><button class="chip" data-a="verPend">Ver</button><button class="chip si" data-a="aplicar"${est.aplicando ? ' disabled' : ''}>${est.aplicando ? 'Enviando…' : 'Aplicar cambios'}</button></div>` : ''}
      <nav class="tabs">${[['menu', 'Menú', ICO.menu], ['compra', 'Compra', ICO.compra], ['platos', 'Platos', ICO.platos], ['comparador', 'Comparador', ICO.comparador]].map(([v, t, ic]) => `<button class="tab" data-a="vista" data-v="${v}" aria-pressed="${est.vista === v}">${ic}${t}</button>`).join('')}</nav>
      <div class="velo${hojaK || est.hojaDia !== null || est.cambio || est.tambien || est.plato || est.verPend ? ' ver' : ''}" data-a="${est.verPend ? 'cierraPend' : est.plato ? 'cierraPlato' : est.tambien ? 'cierraTambien' : est.cambio ? 'cambiaSeguir' : hojaK ? 'cierra' : 'cierraDia'}"></div>
      <section class="hoja tambien-hoja${est.tambien ? ' ver' : ''}" role="dialog" aria-label="También para">${est.tambien ? `<b>${esc(est.tambien.cosa)}</b><div class="meta" style="margin-top:2px">También para:</div><ul>${est.tambien.platos.map((p) => `<li>${esc(p)}</li>`).join('')}</ul><div class="chips"><button class="chip" data-a="cierraTambien">Cerrar</button></div>` : ''}</section>
      <section class="hoja${est.cambio && s ? ' ver' : ''}" role="dialog" aria-label="Cambiar cenas">${est.cambio && s ? `<b>¿Apuntar estos cambios?</b><div class="meta" style="margin-top:6px">${movidas().map((m) => `${esc(cap(nombreDia(m.f)))} ${fecha(m.f).getUTCDate()}: ${esc(txt(m.cena))}`).join('<br>')}</div><p class="meta">Van a Arzak con los demás al pulsar «Aplicar cambios».</p><div class="chips"><button class="chip si" data-a="cambiaSi">Sí, apuntarlos</button><button class="chip" data-a="cambiaSeguir">Seguir cambiando</button><button class="chip" data-a="cambiaNo">Descartar</button></div>` : ''}</section>
      <section class="hoja pend-hoja${est.verPend && s ? ' ver' : ''}" role="dialog" aria-label="Cambios sin enviar">${est.verPend && s ? `<b>Sin enviar a Arzak</b><p class="meta">Al aplicar, Arzak rehace la semana una sola vez con todo esto.</p><ul class="pend">${listaPend().map((x) => `<li><span><small>${esc(x.que)}</small>«${esc(x.texto)}»</span><button class="x" data-a="quitaPend" data-t="${x.tipo}" data-id="${esc(x.id)}" aria-label="Quitar">×</button></li>`).join('')}</ul><div class="chips"><button class="chip si" data-a="aplicar">Aplicar cambios</button><button class="chip" data-a="cierraPend">Seguir</button><button class="chip quitar" data-a="vaciaPend">Descartar todo</button></div>` : ''}</section>
      <section class="hoja plato-abierto${est.plato ? ' ver' : ''}" role="dialog" aria-label="El plato, con su receta">${est.plato ? fichaPlato() : ''}</section>
      <section class="hoja dia-abierto${est.hojaDia !== null && !hojaK ? ' ver' : ''}" role="dialog" aria-label="El día, con sus recetas">${est.hojaDia !== null && s ? diaAbierto(est.hojaDia) : ''}</section>
      <section class="hoja${hojaK ? ' ver' : ''}" role="dialog" aria-label="Pedir un cambio"><b>Pedir un cambio</b><div class="meta" style="margin-top:2px">${dHoja ? esc(`${cap(nombreDia(hf))}, ${hc}: ${txt(dHoja[hc])}`) : ''}</div>
        <div class="chips">${CHIPS.map((c) => `<button class="chip" data-a="chip" data-c="${esc(c)}" aria-pressed="${est.chip === c}">${esc(c)}</button>`).join('')}</div>
        <textarea id="cambio" rows="2" placeholder="O escríbelo: «mejor pasta», «el jueves cenamos fuera»">${esc(hojaK ? (est.pend.cambios[hojaK] || (est.datos?.estado?.cambios || {})[hojaK] || est.chip || '') : '')}</textarea>
        <div class="chips"><button class="chip si" data-a="envia">Apuntar el cambio</button><button class="chip" data-a="cierra">Cancelar</button></div></section>`
    montaInforme()
    if ($('cuerpo')) $('cuerpo').scrollTop = top
    devuelveCampo(campo)
    if (s && est.vista === 'menu') arrastre()
  }

  /**
   * «Cambiar cenas» (his idea, 5 Dec): the cards only move while that mode is on. Out of it they are plain buttons and
   * the page scrolls like any other (the hold-to-lift gesture froze the scroll whenever a finger paused). In the mode a
   * card follows the finger at once; dropped on another, their dinners swap on screen; near the top or bottom edge the
   * page scrolls by itself, so Monday can reach Sunday. «Hecho» asks once and sends every moved dinner together.
   */
  const movidas = () => { const ds = dias(); return (est.orden || []).map((o, i) => (o !== i ? { f: ds[i].f, cena: ds[o].cena, de: ds[o].f } : null)).filter(Boolean) }
  let tragaClic = 0
  document.addEventListener('click', (e) => { if (Date.now() - tragaClic < 450) { e.stopPropagation(); e.preventDefault() } }, true)
  function arrastre() {
    const p = $('puerta')
    if (!p || !est.editando) return
    let origen = null, destino = null, x0 = 0, y0 = 0, top0 = 0, movio = false, rueda = null, ultimo = null
    const cuerpo = $('cuerpo')
    const parar = () => { cancelAnimationFrame(rueda); rueda = null }
    const sigue = () => {
      if (!origen || !ultimo) return parar()
      const y = ultimo.clientY, h = window.innerHeight, v = y < 140 ? -Math.ceil((140 - y) / 10) : y > h - 160 ? Math.ceil((y - (h - 160)) / 10) : 0
      if (v) { cuerpo.scrollTop += v; mover(ultimo) }
      rueda = requestAnimationFrame(sigue)
    }
    const mover = (e) => {
      origen.style.translate = `${e.clientX - x0}px ${e.clientY - y0 + (cuerpo.scrollTop - top0)}px`
      origen.style.pointerEvents = 'none'
      const bajo = document.elementFromPoint(e.clientX, e.clientY)?.closest('.dia')
      origen.style.pointerEvents = ''
      if (destino && destino !== bajo) destino.classList.remove('destino')
      destino = bajo && bajo !== origen ? bajo : null
      if (destino) destino.classList.add('destino')
    }
    p.addEventListener('contextmenu', (e) => e.preventDefault())
    p.addEventListener('pointerdown', (e) => {
      const n = e.target.closest('.dia'); if (!n) return
      origen = n; x0 = e.clientX; y0 = e.clientY; top0 = cuerpo.scrollTop; movio = false; ultimo = e
      try { n.setPointerCapture(e.pointerId) } catch {}
    })
    p.addEventListener('pointermove', (e) => {
      if (!origen) return
      ultimo = e
      if (!movio && Math.hypot(e.clientX - x0, e.clientY - y0) > 6) { movio = true; origen.classList.add('arrastra'); rueda = requestAnimationFrame(sigue) }
      if (movio) mover(e)
    })
    const fin = () => {
      if (!origen) return
      const a = +origen.dataset.i, b = destino ? +destino.dataset.i : null, arrastro = movio
      origen = destino = null; movio = false; parar()
      tragaClic = Date.now()
      if (arrastro && b !== null && b !== a) { const o = [...est.orden]; [o[a], o[b]] = [o[b], o[a]]; est.orden = o; try { navigator.vibrate?.(12) } catch {} }
      pinta()
    }
    p.addEventListener('pointerup', fin)
    p.addEventListener('pointercancel', fin)
  }

  // ---------------------------------------------------------------- what you touch
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-a]')
    if (!el) return
    const a = el.dataset.a
    const c = est.datos?.compra || []
    if (a === 'yo') { est.yo = el.dataset.n; guarda('arzak-yo', est.yo); return pinta() }
    if (a === 'act') { est.gira = true; pinta(); setTimeout(() => { est.gira = false }, 700); if (est.vista === 'platos') leerPlatos(); if (est.vista === 'comparador' || est.vista === 'compra') leerComparador(); return leerHoja() }
    if (a === 'vista') { est.vista = el.dataset.v; guarda('arzak-vista', est.vista); $('cuerpo') && ($('cuerpo').scrollTop = 0); if (est.vista === 'platos') leerPlatos(); if (est.vista === 'comparador' || est.vista === 'compra') leerComparador(); return pinta() }
    if (a === 'cierraDia') { est.hojaDia = null; return pinta() }
    if (a === 'hoja') { est.hoja = el.dataset.k; est.chip = null; return pinta() }
    if (a === 'cierra') { est.hoja = null; return pinta() }
    if (a === 'chip') { est.chip = el.dataset.c; const t = $('cambio'); if (t) t.value = el.dataset.c; document.querySelectorAll('[data-a="chip"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === est.chip))); return }
    if (a === 'envia') { const v = ($('cambio')?.value || '').trim(); if (!v) return aviso('Escribe qué cambiarías'); pend().cambios[est.hoja] = v.slice(0, 300); guardaPend(); est.hoja = null; pinta(); return aviso('Apuntado. Cuando tengas todos, pulsa «Aplicar cambios»') }
    // Marked at once (the sheet takes seconds to answer: with no mark, it looked as if nothing happened, 5 Dec).
    if (a === 'resp') { pend().resp[+el.dataset.i] = el.dataset.r; guardaPend(); pinta(); return aviso(`Apuntado: ${el.dataset.r}. Va a Arzak al pulsar «Aplicar cambios»`) }
    if (a === 'leer') { est.resumenAbierto = !est.resumenAbierto; return pinta() }
    // «Cambiar cenas»: on, the cards can be dragged; «Hecho» with nothing moved just leaves; with moves, asks once.
    if (a === 'editar') {
      if (!est.editando) { est.editando = true; est.orden = dias().map((_, i) => i); return pinta() }
      if (!movidas().length) { est.editando = false; est.orden = null; return pinta() }
      est.cambio = true; return pinta()
    }
    if (a === 'dia') { if (!est.editando) { est.hojaDia = +el.dataset.i; est.hojaAnt = false; pinta() } return }
    if (a === 'diaAnt') { if (!est.editando) { est.hojaDia = +el.dataset.i; est.hojaAnt = true; pinta() } return }
    if (a === 'cambiaSeguir') { est.cambio = null; return pinta() }
    if (a === 'cambiaNo') { if (!seguro(el)) return; est.cambio = null; est.editando = false; est.orden = null; return pinta() }
    if (a === 'cambiaSi') {
      const ms = movidas()
      est.cambio = null; est.editando = false; est.orden = null; pinta()
      for (const m of ms) pend().cambios[clave(m.f, 'cena')] = `Poner aquí la cena del ${nombreDia(m.de)} ${fecha(m.de).getUTCDate()}: «${txt(m.cena)}»`
      guardaPend(); pinta()
      return aviso(ms.length === 2 ? `Apuntado: cambiar las cenas del ${nombreDia(ms[0].f)} y el ${nombreDia(ms[1].f)}` : `Apuntado: ${ms.length} cenas cambiadas de día`)
    }
    if (a === 'avisos') return activarAvisos()
    if (a === 'aplicar') return aplicar()
    if (a === 'verPend') { est.verPend = true; return pinta() }
    if (a === 'cierraPend') { est.verPend = false; return pinta() }
    if (a === 'quitaPend') { const p = pend(), id = el.dataset.id; if (el.dataset.t === 'cambio') delete p.cambios[id]; else if (el.dataset.t === 'resp') delete p.resp[id]; else p.notas.splice(+id, 1); guardaPend(); if (!nPend()) est.verPend = false; return pinta() }
    if (a === 'vaciaPend') { if (!seguro(el)) return; est.pend = PEND0(est.pend.lunes); guardaPend(); est.verPend = false; pinta(); return aviso('Descartados: no se ha mandado nada a Arzak') }
    if (a === 'aprobar' && nPend()) return aviso('Hay cambios sin enviar: aplícalos o descártalos antes de aprobar')
    if (a === 'aprobar') { if (await enviar('aprobar')) aviso('Semana aprobada: la compra está lista'); return }
    if (a === 'tacha') { const x = c.find((y) => y.id === el.dataset.id); if (!x) return; x.tachado = !x.tachado; pinta(); return enviar('compra', { op: x.tachado ? 'tachar' : 'destachar', id: x.id }) }
    // El comparador: a suggestion accepted or not (shown at once), and «Esta semana» from the despensa to the shopping.
    if (a === 'sugerencia') {
      const sg = ((est.comparador && est.comparador.sugerencias) || []).find((y) => y.id === el.dataset.id)
      const op = el.dataset.v === 'aceptar' ? 'aceptar' : 'no'
      if (sg) sg.estado = op === 'aceptar' ? 'aceptada' : 'no'
      pinta()
      const ok = await enviar('sugerencia', { id: el.dataset.id, op })
      if (ok) aviso(op === 'aceptar' ? 'Aceptada: Arzak la tendrá en cuenta en la compra' : 'Descartada: no volverá a salir')
      return
    }
    if (a === 'tamano') {
      const v = el.dataset.v
      if (v === 'otro') { est.tamOtro = el.dataset.id; est.tamMal = null; pinta(); const i = document.querySelector('form[data-f="tamano"] input'); if (i) i.focus(); return }
      if (v === 'cancela') { est.tamOtro = null; est.tamMal = null; return pinta() }
      return contestaTamano(el.dataset.id, v === 'si' ? 'si' : 'nose')
    }
    if (a === 'reponer') {
      const d = ((est.comparador && est.comparador.despensa) || []).find((y) => y.id === el.dataset.id)
      if (!d) return
      est.datos.compra = [...(est.datos.compra || []), { id: 'tmp-' + Date.now(), cosa: d.nombre, cantidad: '', seccion: d.seccion || 'Otros', platos: [], de: 'despensa', por: est.yo, tachado: false }]
      pinta()
      if (await enviar('compra', { op: 'anadir', cosa: d.nombre, seccion: d.seccion || 'Otros', origen: 'despensa' })) aviso(`${d.nombre}: en la compra de esta semana`)
      return
    }
    // Platos
    if (a === 'seg') { est.seg = el.dataset.v === 'probar' ? 'probar' : 'cat'; return pinta() }
    if (a === 'tipo') { const k = el.dataset.v; est.tipos.has(k) ? est.tipos.delete(k) : est.tipos.add(k); return pinta() }
    if (a === 'filtro') { const k = el.dataset.v; est.filtros.has(k) ? est.filtros.delete(k) : est.filtros.add(k); return pinta() }
    if (a === 'plato') { est.plato = el.dataset.id; return pinta() }
    if (a === 'cierraPlato') { est.plato = null; return pinta() }
    if (a === 'marca') { const v = el.dataset.v; const campos = { [el.dataset.campo]: v === 'true' ? true : v === 'false' ? false : v }; return cambiaPlato('marcas', { id: est.plato, campos }) }
    if (a === 'quitarPlato') { const id = el.dataset.id; est.plato = null; if (await cambiaPlato('quitar', { id })) aviso('Quitado del catálogo: Arzak no lo propondrá'); return }
    if (a === 'volverPlato') { if (await cambiaPlato('volver', { id: el.dataset.id })) aviso('De vuelta en el catálogo'); return }
    if (a === 'probarPlato') { const r = ((est.platos && est.platos.probar) || []).find((y) => y.id === el.dataset.id); const op = el.dataset.v === 'probar' ? 'probar' : 'no'; if (await cambiaPlato(op, { id: el.dataset.id, nombre: r ? r.nombre : '' })) aviso(op === 'probar' ? 'Pedido a Arzak: lo pone esta semana' : 'No volverá a salir'); return }
    if (a === 'vistaCompra') { est.vistaCompra = ['pasillo', 'super'].includes(el.dataset.v) ? el.dataset.v : 'plato'; if (est.vistaCompra === 'super' && est.comparador === null) leerComparador(); guarda('arzak-vista-compra', est.vistaCompra); $('cuerpo') && ($('cuerpo').scrollTop = 0); return pinta() }
    if (a === 'tambien') { const x = c.find((y) => y.id === el.dataset.id); let ps = []; try { ps = JSON.parse(el.dataset.p || '[]') } catch {} est.tambien = { cosa: x ? x.cosa : '', platos: ps }; return pinta() }
    if (a === 'cierraTambien') { est.tambien = null; return pinta() }
    if (a === 'cant') { est.editCant = el.dataset.id; pinta(); const i = document.querySelector(`form[data-f="cant"][data-id="${CSS.escape(el.dataset.id)}"] input`); if (i) { i.focus(); i.select() } return }
    if (a === 'quita') { const x = c.find((y) => y.id === el.dataset.id); if (!x) return; x.quitado = true; pinta(); await enviar('compra', { op: 'quitar', id: x.id }); return deshacer(x) }
  })
  // ---------------------------------------------------------------- the notices (5 Dec)
  // Only where the phone can receive them (on the iPhone, the app installed on the home screen, iOS 16.4 or later).
  function puedeAvisar() { return Boolean(window.ARZAK_AVISOS) && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window }
  const bytes = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)) }
  async function activarAvisos() {
    try {
      const p = await Notification.requestPermission()
      if (p !== 'granted') return aviso('Sin permiso para avisar: actívalo en Ajustes, Notificaciones, Arzak')
      const reg = await navigator.serviceWorker.ready
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(window.ARZAK_AVISOS) }))
      if (await enviar('aviso', { sub: sub.toJSON() })) { est.avisos = true; guarda('arzak-avisos', 'si'); pinta(); aviso('Avisos activados en este móvil') }
    } catch (e) {
      aviso(`No se han podido activar: ${String(e.message || e).slice(0, 70)}`)
    }
  }
  function deshacer(x) {
    aviso(`Quitado: ${x.cosa}`, 6000)
    const el = $('toast')
    const b = document.createElement('button')
    b.textContent = 'Deshacer'
    b.style.cssText = 'margin-left:12px;border:0;background:none;color:#f0cd78;font:600 13px Chakra Petch,sans-serif;letter-spacing:.08em;text-transform:uppercase;min-height:32px'
    b.onclick = () => enviar('compra', { op: 'reponer', id: x.id })
    el.appendChild(b)
  }
  document.addEventListener('submit', (e) => {
    const fk = e.target.closest('form[data-f="clave"]')
    if (fk) {
      e.preventDefault()
      const v = (fk.k.value || '').trim()
      const k = (/clave=([A-Za-z0-9_-]{8,80})/.exec(v) || /^([A-Za-z0-9_-]{8,80})$/.exec(v) || [])[1]
      if (k) { guarda('arzak-clave', k); location.reload() } else { est.claveMal = true; pinta() }
      return
    }
    const fr = e.target.closest('form[data-f="resp"]')
    if (fr) { e.preventDefault(); const v = (fr.r.value || '').trim().slice(0, 200); if (v) { fr.r.value = ''; pend().resp[+fr.dataset.i] = v; guardaPend(); pinta(); aviso('Apuntado. Va a Arzak al pulsar «Aplicar cambios»') } return }
    // Anything else for Arzak (5 Dec): shown at once with who wrote it, then to the sheet; Arzak redoes the week with it.
    // A dish they make, added to the catalogue (Arzak completes its ficha in his next run).
    const fp = e.target.closest('form[data-f="anadirPlato"]')
    if (fp) {
      e.preventDefault()
      const v = (fp.plato.value || '').trim().slice(0, 90)
      if (!v) return
      fp.plato.value = ''
      const nombre = v.charAt(0).toUpperCase() + v.slice(1)
      est.platos = est.platos || { catalogo: [], probar: [] }
      est.platos.catalogo.push({ id: 'nuevo-' + Date.now(), nombre, estado: 'nuevo' })
      pinta()
      enviar('plato', { op: 'anadir', nombre }).then((ok) => ok && aviso(`${nombre}: en el catálogo. Arzak completará su receta`))
      return
    }
    const fn = e.target.closest('form[data-f="nota"]')
    if (fn) {
      e.preventDefault()
      const v = (fn.t.value || '').trim().slice(0, 400)
      if (!v) return
      fn.t.value = ''
      pend().notas.push(v); guardaPend(); pinta()
      aviso('Apuntado. Va a Arzak al pulsar «Aplicar cambios»')
      return
    }
    const ft = e.target.closest('form[data-f="tamano"]')
    if (ft) {
      e.preventDefault()
      const v = tamanoEscrito(ft.t.value)
      if (!v) { const escrito = ft.t.value; est.tamMal = ft.dataset.id; pinta(); const i = document.querySelector('form[data-f="tamano"] input'); if (i) { i.value = escrito; i.focus() } return }
      contestaTamano(ft.dataset.id, 'otro', v)
      return
    }
    const fc = e.target.closest('form[data-f="cant"]')
    if (fc) {
      e.preventDefault()
      const x = (est.datos.compra || []).find((y) => y.id === fc.dataset.id)
      const v = (fc.c.value || '').trim().slice(0, 30)
      est.editCant = null
      if (!x || v === (x.cantidad || '')) return pinta()
      x.cantidad = v
      pinta()
      enviar('compra', { op: 'cantidad', id: x.id, cantidad: v }).then((ok) => ok && aviso(`${x.cosa}: ${v || 'sin cantidad'}`))
      return
    }
    const f = e.target.closest('form[data-f="anadir"]')
    if (!f) return
    e.preventDefault()
    const v = (f.cosa.value || '').trim()
    if (!v) return
    f.cosa.value = ''
    // 5 Dec, a fault he found: «leche, pan y papel higiénico» dictated in one go went in as one thing in Otros. Now
    // each thing goes apart, to its own section (the section's own box keeps its section).
    const cosas = trocear(v).map((x) => ({ ...x, seccion: f.dataset.sec || seccionDe(x.cosa) }))
    est.datos.compra = [...(est.datos.compra || []), ...cosas.map((x, i) => ({ id: `tmp-${Date.now()}-${i}`, ...x, platos: [], de: 'casa', por: est.yo, tachado: false }))]
    pinta()
    ;(async () => {
      let ok = true
      for (const x of cosas) ok = (await enviar('compra', { op: 'anadir', cosa: x.cosa, cantidad: x.cantidad, seccion: x.seccion })) && ok
      if (ok) aviso(cosas.length === 1 ? `Añadido en ${cosas[0].seccion.toLowerCase()}` : `Añadidas ${cosas.length} cosas, cada una en su sección`)
    })()
  })
  // Sections stay open across repaints.
  est.abiertas = new Set()
  // «Subir ticket»: the file chosen (camera or photos on the iPhone), up to the sheet.
  document.addEventListener('change', (e) => { if (e.target.id === 'ticket') { const f = e.target.files && e.target.files[0]; e.target.value = ''; subirTicket(f) } })
  // The search redraws only the cards, so the keyboard stays open while typing.
  document.addEventListener('input', (e) => { if (e.target.id !== 'busca') return; est.busca = e.target.value; const fs = document.querySelector('.fichas'); if (fs) fs.outerHTML = fichasHtml(platosVisibles()) })
  document.addEventListener('toggle', (e) => { const d = e.target; if (d.matches?.('details.seccion')) d.open ? est.abiertas.add(d.dataset.sec) : est.abiertas.delete(d.dataset.sec) }, true)
  // Back to the app after a while: read again.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { leerHoja(); if (est.vista === 'platos') leerPlatos() } })
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {})

  // Cold start: with a key, it is reading from the first paint («Leyendo la semana…», not «todavía no ha dejado
  // ninguna semana» until the sheet answers); leerHoja() repaints when it does.
  if (CLAVE && URL_HOJA) est.cargando = true
  pinta()
  entrada(leerHoja())

  /**
   * The opening (9 Dec, option B «La gota» with C's way out). The overlay is in index.html and its drawing is CSS;
   * here, when it leaves: at max(1,6 s, the sheet's first answer), never after 2,5 s from the start, a tap at once.
   * Leaving, the plate flies to the header logo (FLIP, Web Animations) while the app shows underneath; with the
   * portada in front (no key, or not said who) or with «reduce motion», it fades without flying. Cold start only:
   * the overlay is created once, by the HTML, and removed here.
   */
  function entrada(hojaLista) {
    const ent = document.getElementById('entrada')
    if (!ent) return
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const MINIMO = quieto ? 400 : 1600
    const TOPE = 2500
    const ahora = () => performance.now()
    let hecho = false
    const fuera = () => {
      ent.classList.add('fuera')
      setTimeout(() => ent.remove(), 300)
    }
    const sal = () => {
      if (hecho) return
      hecho = true
      ent.classList.remove('espera')
      const destino = document.querySelector('#app .cab .marca svg')
      if (quieto || document.querySelector('#app .portada') || !destino || !ent.animate) return fuera()
      const plato = ent.querySelector('svg')
      const a = plato.getBoundingClientRect()
      const b = destino.getBoundingClientRect()
      if (!a.width || !b.width) return fuera()
      const s = b.width / a.width
      const dx = b.left + b.width / 2 - (a.left + a.width / 2)
      const dy = b.top + b.height / 2 - (a.top + a.height / 2)
      document.documentElement.classList.add('ent-volando')
      ent.classList.add('vuela')
      ent.style.pointerEvents = 'none'
      ent.querySelector('.ent-nom').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' })
      plato.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(${s})` }], { duration: 480, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' })
      // Landing: the header logo fades in as the flown plate fades out (their drawings differ a little), then away.
      setTimeout(() => {
        document.documentElement.classList.remove('ent-volando')
        plato.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' })
        // 11 Dec: on his iPhone the logo stayed blurred after the landing; a fresh one replaces it, with no history.
        setTimeout(() => { ent.remove(); const m = document.querySelector('#app .cab .marca svg'); if (m) m.outerHTML = LOGO }, 130)
      }, 480)
    }
    ent.addEventListener('click', sal)
    // Waiting for the sheet after the drawing: the two drops breathe.
    if (!quieto) setTimeout(() => { if (!hecho) ent.classList.add('espera') }, Math.max(0, MINIMO - ahora()))
    Promise.resolve(hojaLista).catch(() => {}).then(() => setTimeout(sal, Math.max(0, MINIMO - ahora())))
    setTimeout(sal, Math.max(0, TOPE - ahora()))
  }
}

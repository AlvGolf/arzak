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
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4L19 7"/></svg>',
  }
  const LOGO = '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="86" fill="none" stroke="#b8892c" stroke-width="10"/><path d="M60 128 A 52 52 0 0 1 120 50" fill="none" stroke="#13241f" stroke-width="16" stroke-linecap="round"/><circle cx="138" cy="66" r="9" fill="#b8892c"/><circle cx="150" cy="86" r="6" fill="#b8892c"/></svg>'

  const est = { datos: null, error: '', cargando: false, hora: '', vista: lee('arzak-vista') || 'menu', yo: lee('arzak-yo') || '', hojaDia: null, hoja: null, chip: null, gira: false, cambio: null, vistaCompra: lee('arzak-vista-compra') === 'pasillo' ? 'pasillo' : 'plato', avisos: lee('arzak-avisos') === 'si' && typeof Notification !== 'undefined' && Notification.permission === 'granted' }

  // ---------------------------------------------------------------- the sheet's script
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
      pinta()
      return true
    } catch (e) {
      aviso(`No se ha guardado: ${String(e.message || e).slice(0, 80)}`)
      return leerHoja()
    }
  }
  let tAviso = null
  function aviso(t) {
    let el = $('toast')
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el) }
    el.textContent = t
    el.classList.add('ver')
    clearTimeout(tAviso)
    tAviso = setTimeout(() => el.classList.remove('ver'), 2600)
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
    const s = est.datos.semana, e = est.datos.estado || {}, ds = dias(), cambios = e.cambios || {}, resp = e.resp || {}
    return `${s.resumen ? `<p class="resumen">${esc(s.resumen)}</p>` : ''}
      <div class="rejilla" id="puerta">${ds.map((d, i) => `<button class="dia${d.f === hoy() ? ' hoy' : ''}${cambios[clave(d.f, 'cena')] || cambios[clave(d.f, 'comida')] ? ' pedido' : ''}" data-i="${i}" aria-label="${esc(cap(nombreDia(d.f)))}: ${esc(txt(d.cena))}">
        <div class="cd"><div><div class="nd">${esc(nombreDia(d.f))}</div><div class="num">${fecha(d.f).getUTCDate()}</div></div>${mini(d, i)}</div>
        ${deCuatro(d) /* weekends and holidays at home, the four of you: lunch and dinner; school days, only dinner (5 Dec) */
          ? `${d.fest ? '<div class="et">festivo</div>' : ''}<div class="cl"><span>Comida</span>${esc(txt(d.comida))}</div><div class="cl"><span>Cena</span>${esc(txt(d.cena))}</div>`
          : `<div class="cn">${esc(txt(d.cena))}</div>`}
        ${cambios[clave(d.f, 'cena')] || cambios[clave(d.f, 'comida')] ? '<div class="et">cambio pedido a Arzak</div>' : ''}</button>`).join('')}</div>
      <p class="ayuda">Toca un día para ver sus recetas. Para cambiar dos cenas, mantén el dedo quieto sobre un día hasta que se levante y llévalo sobre el otro.</p>
      ${/* Answered: struck through with its answer, and still open to change (5 Dec, Sonia). */ (s.preguntas || []).map((q, i) => `<div class="pregunta${resp[i] ? ' hecha' : ''}"><span class="q">${esc(q)}</span>${resp[i] ? `<p class="dicho">${ICO.ok}Contestada: «${esc(resp[i])}»</p>` : ''}<div class="resp">${['Sí', 'No'].map((r) => `<button data-a="resp" data-i="${i}" data-r="${r}" aria-pressed="${plano(resp[i]) === plano(r)}">${r}</button>`).join('')}</div><form data-f="resp" data-i="${i}"><input name="r" placeholder="${resp[i] ? 'Cambiar la respuesta' : 'O escribe la respuesta'}" autocomplete="off" enterkeyhint="send"><button type="submit">Enviar</button></form></div>`).join('')}
      <div class="pregunta nota-extra"><span class="q">¿Algo más que deba saber Arzak?</span>${(e.notas || []).map((n) => `<p class="dicho">${ICO.ok}${esc(n.por ? `${n.por}: ` : '')}«${esc(n.texto)}»</p>`).join('')}<form data-f="nota"><textarea name="t" rows="2" placeholder="Cualquier cosa importante: «el jueves viene la abuela», «hay pollo que gastar»…"></textarea><button type="submit">Enviar a Arzak</button></form></div>
      ${e.aprobado ? `<div class="aprobado"><small>Aprobada por ${esc(e.aprobado.por)}</small>La compra está lista</div>` : '<button class="aprobar" data-a="aprobar">Aprobar la semana</button>'}
      ${puedeAvisar() ? (est.avisos ? '<p class="ayuda avisos-si">Avisos activados en este móvil: te llega uno cuando Arzak cambia el menú.</p>' : '<button class="avisar" data-a="avisos">Avisarme cuando Arzak cambie el menú</button>') : ''}`
  }
  function diaAbierto(i) {
    const d = dias()[i], cambios = (est.datos.estado || {}).cambios || {}
    if (!d) return ''
    return `<div class="hd">${mini(d, i).replace('class="mini"', '')}<div><small>${d.fest ? 'Festivo · coméis los cuatro' : findeDe(d.f) ? 'Fin de semana' : 'Día de cole'}</small><h2>${esc(cap(nombreDia(d.f)))} ${fecha(d.f).getUTCDate()}</h2></div><button class="cerrar" data-a="cierraDia" aria-label="Cerrar">×</button></div>
      ${['comida', 'cena'].map((cual) => { const c = d[cual], k = clave(d.f, cual); return `<div class="comida"><span class="t">${cual === 'comida' ? 'Comida' : 'Cena'} · ${esc(quien(d, cual))}</span>
        ${!c || !c.platos ? `<div class="plato"><h3>${esc(txt(c))}</h3><div class="meta">${c && c.fuera ? 'en el calendario · no se cocina' : esc(c && c.nota ? c.nota : '')}</div></div>` : c.platos.map((p) => `<div class="plato"><h3>${esc(p.nombre)}</h3><div class="meta">${esc([p.tipo && p.tipo !== 'otro' ? p.tipo : '', p.receta && p.receta.minutos ? p.receta.minutos + ' min' : ''].filter(Boolean).join(' · '))}</div>${p.receta && (p.receta.ingredientes || []).length ? `<div class="rec"><h4>Ingredientes</h4><ul>${p.receta.ingredientes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h4>Pasos</h4><ol>${(p.receta.pasos || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}</div>`).join('')}
        ${c && c.nota && c.platos ? `<p class="nota">${esc(c.nota)}</p>` : ''}${cambios[k] ? `<p class="pedido">Pedido a Arzak: «${esc(cambios[k])}»</p>` : ''}
        <button class="lnk" data-a="hoja" data-k="${k}">${cambios[k] ? 'Cambiar lo pedido' : 'Pedir un cambio'}</button></div>` }).join('')}`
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
      <div class="vistas" role="group" aria-label="Ver la compra">${[['plato', 'Por plato'], ['pasillo', 'Por pasillo']].map(([v, t]) => `<button data-a="vistaCompra" data-v="${v}" aria-pressed="${est.vistaCompra === v}">${t}</button>`).join('')}</div>
      ${/* One view at a time (his pick, 5 Dec: a shopping list never shows a product twice) */ est.vistaCompra === 'plato' ? grupos.map(([p, v]) => `<div class="grupo"><h3>${esc(p)}<small>${v.filter((y) => y.x.tachado).length} de ${v.length}</small></h3>${v.map((y) => fila(y.x, y.otros.length ? `<button class="ast" data-a="tambien" data-id="${esc(y.x.id)}" data-p="${esc(JSON.stringify(y.otros))}" aria-label="${esc(y.x.cosa)}: también para otros ${y.otros.length} platos">*</button>` : '')).join('')}</div>`).join('') : SECCIONES.map((sec) => { const v = xs.filter((x) => (SECCIONES.includes(x.seccion) ? x.seccion : 'Otros') === sec); return `<details class="seccion" data-sec="${esc(sec)}"${est.abiertas?.has(sec) ? ' open' : ''}><summary>${esc(sec)}<small>${v.filter((x) => x.tachado).length} de ${v.length}</small></summary>${v.map((x) => fila(x)).join('')}<form class="anadir" data-f="anadir" data-sec="${esc(sec)}"><input name="cosa" placeholder="Añadir en ${esc(sec.toLowerCase())}" autocomplete="off" enterkeyhint="done"><button type="submit">Añadir</button></form></details>` }).join('')}</div>`
  }

  // ---------------------------------------------------------------- the screen
  function portada() {
    // The app on the home screen keeps its own storage (iPhone) and has no address bar: the link is pasted here.
    if (!CLAVE) return `<div class="portada">${LOGO}<h1>ARZAK</h1><p>Pega aquí el enlace con la clave de casa (cópialo del mensaje donde lo tengas).</p><form class="clave" data-f="clave"><input name="k" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pega el enlace" aria-label="Enlace con la clave de casa"><button class="chip" type="submit">Entrar</button></form>${est.claveMal ? '<p class="mal">Ese enlace no lleva la clave: cópialo entero.</p>' : ''}</div>`
    if (!est.yo || (nombres().length && !nombres().includes(est.yo))) return `<div class="portada">${LOGO}<h1>ARZAK</h1><p>El menú de la semana y la compra de casa. ¿Quién eres?</p><div class="chips">${nombres().length ? nombres().map((n) => `<button class="chip" data-a="yo" data-n="${esc(n)}">${esc(n)}</button>`).join('') : `<p>${est.error ? esc(est.error) : 'Leyendo…'}</p>`}</div></div>`
    return ''
  }
  function pinta() {
    const p = portada()
    const s = est.datos?.semana
    const hojaK = est.hoja
    const [hf, hc] = hojaK ? [hojaK.slice(0, 10), hojaK.slice(11)] : []
    const dHoja = hojaK ? dias().find((d) => d.f === hf) : null
    const top = $('cuerpo')?.scrollTop ?? 0
    $('app').innerHTML = `${p}
      <header class="cab"><div><div class="marca">${LOGO}ARZAK</div><div class="sem">${s ? esc(tituloSemana(s.lunes)) : 'Sin semana todavía'}${est.hora ? ` · al día ${est.hora}` : ''}</div>
        <div class="yo" role="group" aria-label="Quién eres">${nombres().map((n) => `<button data-a="yo" data-n="${esc(n)}" aria-pressed="${est.yo === n}">${esc(n)}</button>`).join('')}</div></div>
        <button class="act${est.gira || est.cargando ? ' gira' : ''}" data-a="act" aria-label="Actualizar">${ICO.act}<span>Actualizar</span></button></header>
      <main class="cuerpo" id="cuerpo">${est.error ? `<p class="aviso mal">${esc(est.error)}</p>` : ''}${!s ? `<p class="aviso">${est.cargando ? 'Leyendo la semana…' : 'Arzak todavía no ha dejado ninguna semana. Llega el viernes por la tarde.'}</p>` : est.vista === 'compra' ? compra() : menu()}</main>
      <nav class="tabs">${[['menu', 'Menú', ICO.menu], ['compra', 'Compra', ICO.compra]].map(([v, t, ic]) => `<button class="tab" data-a="vista" data-v="${v}" aria-pressed="${est.vista === v}">${ic}${t}</button>`).join('')}</nav>
      <div class="velo${hojaK || est.hojaDia !== null || est.cambio || est.tambien ? ' ver' : ''}" data-a="${est.tambien ? 'cierraTambien' : est.cambio ? 'cambiaNo' : hojaK ? 'cierra' : 'cierraDia'}"></div>
      <section class="hoja tambien-hoja${est.tambien ? ' ver' : ''}" role="dialog" aria-label="También para">${est.tambien ? `<b>${esc(est.tambien.cosa)}</b><div class="meta" style="margin-top:2px">También para:</div><ul>${est.tambien.platos.map((p) => `<li>${esc(p)}</li>`).join('')}</ul><div class="chips"><button class="chip" data-a="cierraTambien">Cerrar</button></div>` : ''}</section>
      <section class="hoja${est.cambio && s ? ' ver' : ''}" role="dialog" aria-label="Cambiar dos cenas">${est.cambio && s ? (() => { const ds = dias(), A = ds[est.cambio.a], B = ds[est.cambio.b]; return `<b>¿Cambiar estas dos cenas?</b><div class="meta" style="margin-top:6px">${esc(cap(nombreDia(A.f)))} ${fecha(A.f).getUTCDate()}: ${esc(txt(A.cena))}<br>${esc(cap(nombreDia(B.f)))} ${fecha(B.f).getUTCDate()}: ${esc(txt(B.cena))}</div><p class="meta">Se lo pido a Arzak, que rehace la semana con el cambio.</p><div class="chips"><button class="chip si" data-a="cambiaSi">Sí, cambiarlas</button><button class="chip" data-a="cambiaNo">Cancelar</button></div>` })() : ''}</section>
      <section class="hoja dia-abierto${est.hojaDia !== null && !hojaK ? ' ver' : ''}" role="dialog" aria-label="El día, con sus recetas">${est.hojaDia !== null && s ? diaAbierto(est.hojaDia) : ''}</section>
      <section class="hoja${hojaK ? ' ver' : ''}" role="dialog" aria-label="Pedir un cambio"><b>Pedir un cambio</b><div class="meta" style="margin-top:2px">${dHoja ? esc(`${cap(nombreDia(hf))}, ${hc}: ${txt(dHoja[hc])}`) : ''}</div>
        <div class="chips">${CHIPS.map((c) => `<button class="chip" data-a="chip" data-c="${esc(c)}" aria-pressed="${est.chip === c}">${esc(c)}</button>`).join('')}</div>
        <textarea id="cambio" rows="2" placeholder="O escríbelo: «mejor pasta», «el jueves cenamos fuera»">${esc(hojaK ? ((est.datos?.estado?.cambios || {})[hojaK] || est.chip || '') : '')}</textarea>
        <div class="chips"><button class="chip si" data-a="envia">Enviar a Arzak</button><button class="chip" data-a="cierra">Cancelar</button></div></section>`
    if ($('cuerpo')) $('cuerpo').scrollTop = top
    if (s && est.vista === 'menu') arrastre()
  }

  /**
   * Hold a day still until it lifts (half a second), then drag it onto another: their dinners swap, after a «¿seguro?».
   * A plain swipe scrolls the page and never moves a card; a touch opens the day (5 Dec: swipes were swapping
   * dinners by accident, and with every card under the finger the page could not scroll).
   */
  let tragaClic = 0
  document.addEventListener('click', (e) => { if (Date.now() - tragaClic < 450) { e.stopPropagation(); e.preventDefault() } }, true)
  function arrastre() {
    const p = $('puerta')
    if (!p) return
    let origen = null, destino = null, x0 = 0, y0 = 0, movio = false, listo = false, tLargo = null, fuera = false
    const suelta = () => { clearTimeout(tLargo); origen = destino = null; movio = listo = fuera = false }
    // While a card is lifted the page must not scroll: the only touchmove we cancel.
    p.addEventListener('touchmove', (e) => { if (listo) e.preventDefault() }, { passive: false })
    p.addEventListener('contextmenu', (e) => e.preventDefault())
    p.addEventListener('pointerdown', (e) => {
      const n = e.target.closest('.dia'); if (!n) return
      origen = n; x0 = e.clientX; y0 = e.clientY; movio = listo = fuera = false
      clearTimeout(tLargo)
      tLargo = setTimeout(() => { if (!origen || fuera) return; listo = true; origen.classList.add('arrastra'); try { origen.setPointerCapture(e.pointerId) } catch {} try { navigator.vibrate?.(15) } catch {} }, 450)
    })
    p.addEventListener('pointermove', (e) => {
      if (!origen) return
      if (!listo) { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 8) { fuera = true; clearTimeout(tLargo) } return }
      if (!movio && Math.hypot(e.clientX - x0, e.clientY - y0) > 6) movio = true
      if (!movio) return
      origen.style.translate = `${e.clientX - x0}px ${e.clientY - y0}px`
      origen.style.pointerEvents = 'none'
      const bajo = document.elementFromPoint(e.clientX, e.clientY)?.closest('.dia')
      origen.style.pointerEvents = ''
      if (destino && destino !== bajo) destino.classList.remove('destino')
      destino = bajo && bajo !== origen ? bajo : null
      if (destino) destino.classList.add('destino')
    })
    const fin = () => {
      if (!origen) return
      const a = +origen.dataset.i, b = destino ? +destino.dataset.i : null
      const eraLargo = listo, scroll = fuera, arrastro = movio
      suelta()
      // The click the finger's release sends next would land on the veil and close the «¿seguro?»: swallowed.
      if (eraLargo) tragaClic = Date.now()
      if (eraLargo && arrastro && b !== null) { est.cambio = { a, b }; return pinta() }
      if (!eraLargo && !scroll) est.hojaDia = a
      pinta()
    }
    p.addEventListener('pointerup', fin)
    // The browser took the gesture for a scroll: nothing moves, nothing opens.
    p.addEventListener('pointercancel', () => { if (origen) { suelta(); pinta() } })
  }

  // ---------------------------------------------------------------- what you touch
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-a]')
    if (!el) return
    const a = el.dataset.a
    const c = est.datos?.compra || []
    if (a === 'yo') { est.yo = el.dataset.n; guarda('arzak-yo', est.yo); return pinta() }
    if (a === 'act') { est.gira = true; pinta(); setTimeout(() => { est.gira = false }, 700); return leerHoja() }
    if (a === 'vista') { est.vista = el.dataset.v; guarda('arzak-vista', est.vista); $('cuerpo') && ($('cuerpo').scrollTop = 0); return pinta() }
    if (a === 'cierraDia') { est.hojaDia = null; return pinta() }
    if (a === 'hoja') { est.hoja = el.dataset.k; est.chip = null; return pinta() }
    if (a === 'cierra') { est.hoja = null; return pinta() }
    if (a === 'chip') { est.chip = el.dataset.c; const t = $('cambio'); if (t) t.value = el.dataset.c; document.querySelectorAll('[data-a="chip"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === est.chip))); return }
    if (a === 'envia') { const v = ($('cambio')?.value || '').trim(); if (!v) return aviso('Escribe qué cambiarías'); const k = est.hoja; est.hoja = null; pinta(); if (await enviar('cambio', { k, texto: v })) aviso('Pedido a Arzak: te vuelve en unos minutos'); return }
    // Marked at once (the sheet takes seconds to answer: with no mark, it looked as if nothing happened, 5 Dec).
    if (a === 'resp') { const i = +el.dataset.i, r = el.dataset.r; const e = (est.datos.estado = est.datos.estado || {}); e.resp = { ...(e.resp || {}), [i]: r }; pinta(); if (await enviar('respuesta', { i, r })) aviso(`Contestado: ${r}. Arzak lo tendrá en cuenta`); return }
    if (a === 'cambiaSi') { const w = est.cambio; est.cambio = null; pinta(); if (!w) return; const ds = dias(); if (await enviar('cambio', { k: clave(ds[w.a].f, 'cena'), texto: `Cambiar esta cena con la del ${nombreDia(ds[w.b].f)} ${fecha(ds[w.b].f).getUTCDate()}` })) aviso(`Pedido a Arzak: cambiar las cenas del ${nombreDia(ds[w.a].f)} y el ${nombreDia(ds[w.b].f)}`); return }
    if (a === 'cambiaNo') { est.cambio = null; return pinta() }
    if (a === 'avisos') return activarAvisos()
    if (a === 'aprobar') { if (await enviar('aprobar')) aviso('Semana aprobada: la compra está lista'); return }
    if (a === 'tacha') { const x = c.find((y) => y.id === el.dataset.id); if (!x) return; x.tachado = !x.tachado; pinta(); return enviar('compra', { op: x.tachado ? 'tachar' : 'destachar', id: x.id }) }
    if (a === 'vistaCompra') { est.vistaCompra = el.dataset.v === 'pasillo' ? 'pasillo' : 'plato'; guarda('arzak-vista-compra', est.vistaCompra); $('cuerpo') && ($('cuerpo').scrollTop = 0); return pinta() }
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
    aviso(`Quitado: ${x.cosa}`)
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
    if (fr) { e.preventDefault(); const v = (fr.r.value || '').trim(); if (v) { fr.r.value = ''; const e2 = (est.datos.estado = est.datos.estado || {}); e2.resp = { ...(e2.resp || {}), [+fr.dataset.i]: v }; pinta(); enviar('respuesta', { i: +fr.dataset.i, r: v }).then((ok) => ok && aviso('Contestado: Arzak lo tendrá en cuenta')) } return }
    // Anything else for Arzak (5 Dec): shown at once with who wrote it, then to the sheet; Arzak redoes the week with it.
    const fn = e.target.closest('form[data-f="nota"]')
    if (fn) {
      e.preventDefault()
      const v = (fn.t.value || '').trim().slice(0, 400)
      if (!v) return
      fn.t.value = ''
      const es = (est.datos.estado = est.datos.estado || {})
      es.notas = [...(es.notas || []), { texto: v, por: est.yo }]
      pinta()
      enviar('nota', { texto: v }).then((ok) => ok && aviso('Enviado a Arzak: te llegará un aviso cuando rehaga el menú'))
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
    enviar('compra', { op: 'anadir', cosa: v.charAt(0).toUpperCase() + v.slice(1), seccion: f.dataset.sec || 'Otros' })
  })
  // Sections stay open across repaints.
  est.abiertas = new Set()
  document.addEventListener('toggle', (e) => { const d = e.target; if (d.matches?.('details.seccion')) d.open ? est.abiertas.add(d.dataset.sec) : est.abiertas.delete(d.dataset.sec) }, true)
  // Back to the app after a while: read again.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) leerHoja() })
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {})

  pinta()
  leerHoja()
}

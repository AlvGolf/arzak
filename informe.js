/* Arzak · el informe del mes, animado (7 dic 2026, su elección: la B, «Dibujos que cuentan»).
   The month told as a short silent film at the end of the comparador: one line drawing per idea, in the app's ink and
   gold, with Arzak's words under it. The PC sends the filled script in comparador.informe.guion (scene types fixed,
   every number already computed by code); this file only draws. Every text from the script is escaped: it comes from
   a model. The player keeps one clock that drives the scene bars, the counters and (through WAAPI) every CSS
   animation, so pause and seek are exact; it plays only while it is in view and the tab is visible. */
window.ArzakInforme = (() => {
  const T = '#13241f', O = '#b8892c', O2 = '#f0cd78', SAL = '#9fb6ad', CL = '#eef2f0', CARNE = '#d9735a', AZ = '#2a7fc0'
  const NB = String.fromCharCode(160)
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  // The app hands its own helpers in monta(); these are the stand-ins until then.
  let escH = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  let ORDEN = ['Mercadona', 'Ahorramás', 'Alcampo']
  const COLORES = [T, O, SAL]

  const numero = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0 }
  // Spanish figures: thousands with a dot, decimals with a comma (the app's eur() has no thousands nor whole euros)
  const fmt = (v, dec = 2) => {
    const n = numero(v)
    const [e, d] = Math.abs(n).toFixed(dec).split('.')
    return (n < 0 ? '-' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec ? ',' + d : '')
  }
  const H = {
    NB,
    fmt,
    esc: (s) => escH(s),
    eur: (n, dec = 2) => fmt(n, dec) + NB + '€',
    // words that rise one by one from behind a mask
    pal: (txt, d0 = 0, paso = 0.07) => String(txt ?? '').split(' ').filter(Boolean).map((w, i) => `<span class="iv-pal"><span style="--d:${(d0 + i * paso).toFixed(2)}s">${escH(w)}</span></span>`).join(' '),
    // a number that counts up on the scene clock; its text is already the final value (reduced motion, no JS)
    num: (n, o = {}, tag = 'span') => {
      const dec = o.dec ?? 2, suf = o.suf ?? (NB + '€'), pre = o.pre ?? ''
      return `<${tag} class="iv-cnt" data-n="${numero(n)}" data-d="${o.d ?? 0}" data-t="${o.t ?? 1.4}" data-dec="${dec}" data-suf="${escH(suf)}" data-pre="${escH(pre)}" data-desde="${numero(o.desde)}">${escH(pre)}${fmt(n, dec)}${escH(suf)}</${tag}>`
    },
    // a supermarket's colour, as in the comparador's bars (.s0 .s1 .s2)
    col: (s) => { const k = ORDEN.indexOf(s); return k >= 0 && k < COLORES.length ? COLORES[k] : '#c9d3cf' },
    // the days of a period laid out Monday to Sunday: { f, n, col, fila, mes }
    dias: (desde, hasta) => {
      const out = []
      const ini = new Date(desde + 'T12:00:00Z'), fin = new Date(hasta + 'T12:00:00Z')
      if (isNaN(ini) || isNaN(fin) || fin < ini || fin - ini > 62 * 864e5) return out
      const off = (ini.getUTCDay() + 6) % 7
      let k = 0
      for (let d = new Date(ini); d <= fin; d.setUTCDate(d.getUTCDate() + 1), k++) {
        out.push({ f: d.toISOString().slice(0, 10), n: d.getUTCDate(), mes: d.getUTCMonth(), col: (off + k) % 7, fila: Math.floor((off + k) / 7) })
      }
      return out
    },
    diaTxt: (f) => { const d = new Date(f + 'T12:00:00Z'); return isNaN(d) ? '' : d.getUTCDate() + ' ' + MES3[d.getUTCMonth()] },
    // «2026-11» → 10 (the month's index), or -1
    mesDe: (m) => { const x = /^\d{4}-(\d{2})/.exec(String(m || '')); const k = x ? Number(x[1]) - 1 : -1; return k >= 0 && k < 12 ? k : -1 },
    lista: (xs) => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1],
    G: null,
  }

  // ------------------------------------------------------------------ the drawings, one per kind of scene
  const ESCENAS = (() => {
    const d = (s) => `--d:${numero(s).toFixed(2)}s`
    const svg = (h, inner, label) => `<svg class="iv-dib" viewBox="0 0 350 ${h}" role="img" aria-label="${escH(label)}" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
    const txt = (titulo, d0, resto) => `<div class="iv-txt"><h2>${H.pal(titulo, d0)}</h2>${resto}</div>`
    const p = (s, html, cls = '') => `<p class="iv-ent ${cls}" style="${d(s)}">${html}</p>`
    const arr = (x) => (Array.isArray(x) ? x : [])

    // the trolley of the app's «compra» icon, drawn large
    const carro = (items) => `
      <path d="M98 112 H296 L276 190 H114 Z" fill="#fff"/>
      ${items}
      <path d="M98 112 H296 L276 190 H114 Z" stroke="${T}" stroke-width="4"/>
      <path d="M146 112 L150 190 M196 112 V190 M246 112 L242 190 M104 138 H289 M109 164 H283" stroke="${T}" stroke-width="1.5" opacity=".3"/>
      <path d="M46 82 H84 L112 206 H266" stroke="${T}" stroke-width="5"/>
      <path d="M130 206 V216 M248 206 V216" stroke="${T}" stroke-width="4"/>
      <g class="iv-gira" style="--d:.1s"><circle cx="130" cy="230" r="14" fill="#fff" stroke="${T}" stroke-width="4"/><path d="M130 220 V240" stroke="${T}" stroke-width="2"/></g>
      <g class="iv-gira" style="--d:.1s"><circle cx="248" cy="230" r="14" fill="#fff" stroke="${T}" stroke-width="4"/><path d="M248 220 V240" stroke="${T}" stroke-width="2"/></g>`
    // a shop front: scalloped awning in the shop's colour, a door and two windows. y0 = top of the awning; alto = wall height
    const tienda = (x, color, nombre, y0 = 150, alto = 80) => {
      const ya = y0 + 16
      return `<g><rect x="${x + 6}" y="${ya}" width="84" height="${alto}" fill="#fff" stroke="${T}" stroke-width="2.5"/>
        <path d="M${x} ${y0} H${x + 96} V${ya} ${Array.from({ length: 6 }, (_, k) => `Q${x + 96 - k * 16 - 8} ${ya + 13} ${x + 96 - (k + 1) * 16} ${ya}`).join(' ')} Z" fill="${color}" stroke="${T}" stroke-width="2.5"/>
        <rect x="${x + 34}" y="${ya + alto - 40 * alto / 80}" width="28" height="${40 * alto / 80}" fill="${CL}" stroke="${T}" stroke-width="2.5"/>
        ${alto >= 60 ? `<rect x="${x + 13}" y="${ya + 22}" width="16" height="14" stroke="${T}" stroke-width="2"/><rect x="${x + 67}" y="${ya + 22}" width="16" height="14" stroke="${T}" stroke-width="2"/>` : ''}
        ${nombre ? `<text x="${x + 48}" y="${ya + alto + 22}" text-anchor="middle" class="iv-chak" font-size="10.5" stroke="none">${escH(nombre)}</text>` : ''}</g>`
    }
    const bolsa = (cx, cy, color, s = 1) => `<g transform="translate(${cx} ${cy}) scale(${s})"><path d="M-9 -5 H9 L7 11 H-7 Z" fill="${color}" stroke="${T}" stroke-width="1.8"/><path d="M-4 -5 V-8 A4 4 0 0 1 4 -8 V-5" stroke="${T}" stroke-width="1.6"/></g>`
    const caramelo = (cx, cy, s) => `<g transform="translate(${cx} ${cy}) scale(${s.toFixed(2)})"><path d="M-9 0 L-15 -6 V6 Z M9 0 L15 -6 V6 Z" fill="${O2}" stroke="${T}" stroke-width="1.4"/><ellipse rx="10" ry="7" fill="${O}" stroke="${T}" stroke-width="1.6"/><path d="M-4 -3 Q0 1 4 -3" stroke="#fff" stroke-width="1.4"/></g>`
    const lata = (x, y) => `<g><rect x="${x}" y="${y}" width="12" height="22" rx="2" fill="${T}"/><rect x="${x}" y="${y + 8}" width="12" height="5" fill="${O}"/></g>`
    const ticketPath = (x, y, w, h) => { let z = `M${x} ${y} H${x + w} V${y + h}`; const n = 6, paso = w / n; for (let k = 0; k < n; k++) z += ` L${(x + w - paso * (k + 0.5)).toFixed(1)} ${y + h - 5} L${(x + w - paso * (k + 1)).toFixed(1)} ${y + h}`; return z + ' Z' }
    const ICONO = {
      bandeja: (cx, y) => `<rect x="${cx - 22}" y="${y}" width="44" height="13" rx="3" fill="#fff" stroke="${T}" stroke-width="1.8"/><ellipse cx="${cx}" cy="${y + 6.5}" rx="14" ry="3.6" fill="${CARNE}"/>`,
      bolsa: (cx, y) => `<path d="M${cx - 15} ${y + 1} L${cx + 15} ${y + 1} L${cx + 12} ${y + 14} H${cx - 12} Z" fill="${O2}" stroke="${T}" stroke-width="1.8"/><path d="M${cx - 6} ${y + 7} h12" stroke="${T}" stroke-width="1.4"/>`,
      paquete: (cx, y) => `<rect x="${cx - 19}" y="${y + 1}" width="38" height="12" rx="2" fill="#fff6dc" stroke="${T}" stroke-width="1.8"/><circle cx="${cx}" cy="${y + 7}" r="3.5" fill="${O}"/>`,
      caja: (cx, y) => `<rect x="${cx - 17}" y="${y}" width="34" height="14" fill="${T}"/><rect x="${cx - 17}" y="${y + 5}" width="34" height="4" fill="${O}"/>`,
      leche: (cx, y) => `<rect x="${cx - 20}" y="${y}" width="40" height="27" rx="2" fill="#fff" stroke="${T}" stroke-width="1.8"/><path d="M${cx - 20} ${y + 9} H${cx + 20}" stroke="${AZ}" stroke-width="4"/><path d="M${cx - 7} ${y} v27 M${cx + 7} ${y} v27" stroke="${T}" stroke-width="1" opacity=".5"/>`,
    }
    const ALTO = { bandeja: 15, bolsa: 16, paquete: 14, caja: 16, leche: 29 }
    const LOGO = (w) => `<svg viewBox="0 0 200 200" style="width:${w}px;height:${w}px" aria-hidden="true"><circle cx="100" cy="100" r="86" fill="none" stroke="${O}" stroke-width="10"/><path d="M60 128 A 52 52 0 0 1 120 50" fill="none" stroke="${T}" stroke-width="16" stroke-linecap="round"/><circle cx="138" cy="66" r="9" fill="${O}"/><circle cx="150" cy="86" r="6" fill="${O}"/></svg>`
    // short names on the shelf: up to the comma, and the first word when it is still long (the repo is public: no
    // product names of theirs are written here)
    const corto = (n) => { const a = String(n ?? '').split(',')[0].trim(); return a.length <= 13 ? a : a.split(' ')[0].slice(0, 13) }
    const minus = (s) => { const t = String(s ?? ''); return t.charAt(0).toLowerCase() + t.slice(1) }

    return {
      portada: (e) => `<div class="iv-esc">${svg(260, `
        <path d="M10 250 H340" stroke="#d5dedb" stroke-width="2"/>
        <g class="iv-entra" style="--d:.1s">${carro(`
          <g class="iv-cae" style="${d(1.4)}"><rect x="128" y="64" width="44" height="60" fill="${O}" stroke="${T}" stroke-width="3"/><path d="M136 80 H164 M136 90 H156" stroke="#fff" stroke-width="3"/></g>
          <g class="iv-cae" style="${d(1.6)}"><rect x="186" y="58" width="26" height="68" rx="9" fill="${SAL}" stroke="${T}" stroke-width="3"/><rect x="193" y="42" width="12" height="18" rx="3" fill="${SAL}" stroke="${T}" stroke-width="3"/></g>
          <g class="iv-cae" style="${d(1.8)}"><rect x="222" y="80" width="68" height="22" rx="11" transform="rotate(-24 256 91)" fill="${O2}" stroke="${T}" stroke-width="3"/><path d="M240 96 l8 -8 M254 90 l8 -8 M268 84 l8 -8" stroke="${T}" stroke-width="2" opacity=".5"/></g>`)}</g>`, 'Un carro de la compra que entra rodando y se llena')}
        ${txt(e.titulo, 0.9, (e.sub || H.G.periodo ? p(1.8, escH(e.sub || H.G.periodo), 'iv-nota') : '') + (e.linea ? p(2.2, escH(e.linea)) : ''))}</div>`,

      contador: (e) => {
        let lineas = ''
        const anchos = [88, 64, 96, 52, 80, 70, 58]
        anchos.forEach((w, k) => { lineas += `<rect x="114" y="${70 + k * 14}" width="${w}" height="5" rx="2" fill="#dfe6e3"/><rect x="222" y="${70 + k * 14}" width="16" height="5" rx="2" fill="#dfe6e3"/>` })
        const mes = H.mesDe(H.G.mes)
        const cal = arr(H.G.escenas).find((x) => x && x.tipo === 'calendario')
        const dias = e.dias ?? (cal && cal.dias)
        const dt = arr(e.datos)
        const frase = dt.length >= 2 && /semana/i.test(dt[0].k) && /ticket/i.test(dt[1].k) && e.tickets
          ? `En ${numero(e.tickets)} tickets: <b class="iv-oro">${escH(dt[0].pre || '')}${H.eur(dt[0].n, dt[0].dec ?? 0)}</b> a la semana y ${H.eur(dt[1].n, dt[1].dec ?? 2)} por ticket.`
          : dt.length ? dt.map((x) => `${escH(x.k)}: <b class="iv-oro">${escH(x.pre || '')}${H.eur(x.n, x.dec ?? 2)}</b>`).join(' · ') : escH(e.frase || e.despues || '')
        return `<div class="iv-esc">${svg(292, `
          <defs><clipPath id="iv-corte"><rect x="0" y="34" width="350" height="270"/></clipPath></defs>
          <g clip-path="url(#iv-corte)"><g class="iv-imprime" style="${d(0.3)}">
            <path d="${ticketPath(100, 20, 150, 262)}" fill="#fff" stroke="${T}" stroke-width="2"/>
            <text x="175" y="54" text-anchor="middle" class="iv-mono" font-size="10" stroke="none">ARZAK${mes >= 0 ? ' · ' + MESES[mes].toUpperCase() : ''}</text>
            ${lineas}
            <path d="M112 176 H238" stroke="${T}" stroke-width="1.5" stroke-dasharray="4 4"/>
            ${e.tickets ? `<text x="114" y="196" class="iv-mono" font-size="10" stroke="none">${numero(e.tickets)} TICKETS</text>` : ''}${dias ? `<text x="236" y="196" text-anchor="end" class="iv-mono" font-size="10" stroke="none">${numero(dias)} DÍAS</text>` : ''}
            <text x="175" y="222" text-anchor="middle" class="iv-chak" font-size="11" stroke="none" style="fill:${O}">Total</text>
            <text x="175" y="252" text-anchor="middle" class="iv-frau" font-size="28" stroke="none">${H.num(e.cifra, { d: 2.1, t: 1.6 }, 'tspan')}</text>
          </g></g>
          <rect x="84" y="24" width="182" height="12" rx="4" fill="${T}"/>`, 'Un ticket largo que sale de la impresora con el total del mes')}
          ${txt(`${e.antes || ''} ${H.eur(e.cifra)}`, 2.6, p(3.6, frase))}</div>`
      },

      reparto: (e) => {
        const partes = arr(e.partes).slice(0, 3)
        const X = partes.length === 1 ? [127] : partes.length === 2 ? [70, 184] : [14, 127, 240]
        // twenty coins, shared like the money (largest remainder), the small shares spread among the big one
        const pc = partes.map((x) => Math.max(0, numero(x.pct)))
        const suma = pc.reduce((a, b) => a + b, 0) || 1
        const base = pc.map((v) => Math.floor((v / suma) * 20))
        let falta = 20 - base.reduce((a, b) => a + b, 0)
        pc.map((v, k) => [k, (v / suma) * 20 - base[k]]).sort((a, b) => b[1] - a[1]).forEach(([k]) => { if (falta > 0) { base[k]++; falta-- } })
        const mayor = base.indexOf(Math.max(...base))
        const menores = []
        base.forEach((n, k) => { if (k !== mayor) for (let j = 0; j < n; j++) menores.push(k) })
        const orden = Array(20).fill(mayor)
        menores.forEach((k, j) => { orden[Math.min(19, Math.round(((j + 1) * 20) / (menores.length + 1)) - 1)] = k })
        const monedas = partes.length ? orden.map((s, k) => { const jit = ((k * 37) % 11) - 5; return `<g class="iv-moneda" style="${d(0.9 + k * 0.17)};--x:${X[s] + 48 - 175 + jit}px;--y:172px"><circle cx="175" cy="52" r="8" fill="${O2}" stroke="${O}" stroke-width="2.5"/></g>` }).join('') : ''
        const dicho = partes.map((x, k) => (k ? `${escH(x.nombre)} ${H.eur(x.eur)}` : `${escH(x.nombre)} <b>${H.eur(x.eur)}</b>`))
        return `<div class="iv-esc">${svg(296, `
          <g class="iv-pop" style="${d(0.2)}"><rect x="139" y="18" width="72" height="44" rx="10" fill="${O}" stroke="${T}" stroke-width="3"/><path d="M139 34 H211" stroke="${T}" stroke-width="2"/><circle cx="175" cy="34" r="5" fill="${O2}" stroke="${T}" stroke-width="2"/></g>
          ${monedas}
          ${partes.map((x, k) => tienda(X[k], H.col(x.nombre), x.nombre)).join('')}
          ${partes.map((x, k) => `<text x="${X[k] + 48}" y="292" text-anchor="middle" class="iv-frau" font-size="${k ? 20 : 26}" stroke="none">${H.num(x.pct, { d: k ? 3.2 : 1.2, t: k ? 0.8 : 3.2, dec: 0, suf: NB + '%' }, 'tspan')}</text>`).join('')}`, 'Monedas que salen del monedero y entran en cada súper según lo gastado')}
          ${txt(e.titulo, 0.4, (dicho.length ? p(4, H.lista(dicho) + '.', 'iv-nota') : '') + (e.frase ? p(4.8, escH(e.frase)) : ''))}</div>`
      },

      enQueSeVa: (e) => {
        const dest = arr(e.destacar)
        const capas = arr(e.tipos).filter((t) => !dest.includes(t.tipo) && numero(t.eur) > 0)
        // layers bottom-up, biggest at the bottom, in proportion to the euros (the box holds 194 px)
        const suma = capas.reduce((a, t) => a + numero(t.eur), 0) || 1
        const k0 = Math.min(0.25, 175 / suma)
        let y = 250, out = ''
        capas.forEach((t, k) => {
          const h = Math.max(4, Math.round(numero(t.eur) * k0)); y -= h
          if (y < 58) return
          out += `<g class="iv-cae" style="${d(0.4 + k * 0.32)};--y:-230px"><rect x="26" y="${y}" width="198" height="${h}" fill="${k % 2 ? '#dfe7e3' : '#eaf0ed'}" stroke="#fff" stroke-width="1.5"/>${h >= 15 ? `<text x="36" y="${y + h / 2 + 4}" font-size="11.5" stroke="none">${escH(t.tipo)} · ${H.eur(t.eur, 0)}</text>` : ''}</g>`
        })
        // what spills out: «Picoteo y dulces» + «Bebidas» → «Picoteo y» / «bebidas»
        const nombres = dest.map((x) => minus(String(x).split(' ')[0]))
        const et = nombres.length ? H.lista(nombres) : ''
        const corte = et.lastIndexOf(' y ')
        const l1 = corte > 0 ? et.slice(0, corte + 2) : et, l2 = corte > 0 ? et.slice(corte + 3) : ''
        const dc = 3.6
        return `<div class="iv-esc">${svg(276, `
          <path d="M8 252 H342" stroke="#d5dedb" stroke-width="2"/>
          ${out}
          <path d="M24 56 V252 H226 V56" stroke="${T}" stroke-width="4"/>
          <g class="iv-cae" style="${d(dc)};--y:-200px"><g transform="rotate(28 214 66)"><path d="M200 50 L230 50 L226 80 H204 Z" fill="${O2}" stroke="${T}" stroke-width="2"/></g></g>
          <g class="iv-cae" style="${d(dc + 0.25)};--y:-240px"><g transform="rotate(-14 262 226)"><path d="M246 202 L278 202 L274 250 H250 Z" fill="${O2}" stroke="${T}" stroke-width="2"/><path d="M254 218 h16" stroke="${T}" stroke-width="1.6"/></g></g>
          <g class="iv-cae" style="${d(dc + 0.45)};--y:-240px">${lata(286, 228)}${lata(300, 228)}${lata(314, 228)}</g>
          <g class="iv-cae" style="${d(dc + 0.65)};--y:-240px"><circle cx="324" cy="240" r="11" fill="#c98f4a" stroke="${T}" stroke-width="2"/><circle cx="320" cy="236" r="1.8" fill="${T}"/><circle cx="327" cy="243" r="1.8" fill="${T}"/><circle cx="328" cy="235" r="1.5" fill="${T}"/></g>
          <g class="iv-cae" style="${d(dc + 0.8)};--y:-240px"><g transform="rotate(10 300 218)"><rect x="278" y="210" width="46" height="16" fill="#6b3f22" stroke="${T}" stroke-width="2"/><path d="M290 210 v16 M301 210 v16 M312 210 v16" stroke="#fff" stroke-width="1" opacity=".5"/></g></g>
          <g class="iv-apa" style="${d(dc + 1.4)}"><text x="290" y="150" text-anchor="middle" class="iv-frau" font-size="30" stroke="none" style="fill:${O}">${H.num(e.destacadoEur, { d: dc + 1.4, t: 1, dec: 0 }, 'tspan')}</text><text x="290" y="170" text-anchor="middle" class="iv-chak" font-size="9.5" stroke="none">${escH(l1)}</text>${l2 ? `<text x="290" y="182" text-anchor="middle" class="iv-chak" font-size="9.5" stroke="none">${escH(l2)}</text>` : ''}</g>`, 'Un cajón lleno con lo del menú y, por fuera, lo que se sale')}
          ${txt(e.titulo, 0.2, e.frase ? p(5.4, escH(e.frase)) : '')}</div>`
      },

      calendario: (e) => {
        const dias = H.dias(e.desde, e.hasta)
        const porDia = {}
        arr(e.viajes).forEach((v, k) => (porDia[v.fecha] = porDia[v.fecha] || []).push({ ...v, k }))
        const dest = e.destacar && e.destacar.fecha
        const X = (c) => 14 + c * 46, Y = (f) => 84 + f * 40
        const filas = dias.length ? dias[dias.length - 1].fila + 1 : 5
        const extra = Math.max(0, filas - 5) * 40
        const mes0 = dias.length ? dias[0].mes : -1
        const meses = [...new Set(dias.map((x) => x.mes))].map((m) => MESES[m])
        const cab = meses.length ? meses[0].charAt(0).toUpperCase() + meses.slice(0).join(' · ').slice(1) : ''
        let celdas = '', bolsas = '', marco = ''
        for (const x of dias) {
          celdas += `<text x="${X(x.col) + 5}" y="${Y(x.fila) + 12}" class="iv-mono" font-size="9.5" stroke="none" style="fill:${x.mes !== mes0 ? AZ : '#8a9893'}">${x.n === 1 ? '1 ' + MES3[x.mes] : x.n}</text>`
          const vs = porDia[x.f] || []
          vs.forEach((v, j) => {
            const off = vs.length === 1 ? 0 : (j - (vs.length - 1) / 2) * (vs.length > 2 ? 12 : 15)
            const s = vs.length > 2 ? 0.72 : vs.length > 1 ? 0.85 : 1.05
            bolsas += `<g class="iv-cae" style="${d(0.7 + Math.min(v.k, 20) * 0.2)};--y:-70px"><g class="${x.f === dest ? 'iv-sacude' : ''}" style="--d:4.4s">${bolsa(X(x.col) + 23 + off, Y(x.fila) + 25, H.col(v.super), s)}</g></g>`
          })
          if (x.f === dest) marco = `<rect class="iv-late" style="${d(4.2)}" x="${X(x.col) + 1}" y="${Y(x.fila) + 1}" width="44" height="38" stroke="${O}" stroke-width="2.5"/>`
        }
        return `<div class="iv-esc">${svg(292 + extra, `
          <rect x="8" y="24" width="334" height="${264 + extra}" fill="#fff" stroke="${T}" stroke-width="2.5"/>
          <rect x="8" y="24" width="334" height="32" fill="${T}"/>
          <text x="175" y="45" text-anchor="middle" class="iv-chak" font-size="11.5" stroke="none" style="fill:#fff">${escH(cab)}</text>
          ${[60, 120, 175, 230, 290].map((x) => `<rect x="${x - 4}" y="14" width="8" height="18" rx="4" fill="#fff" stroke="${T}" stroke-width="2"/>`).join('')}
          ${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x, k) => `<text x="${X(k) + 23}" y="74" text-anchor="middle" class="iv-chak" font-size="9.5" stroke="none" style="fill:#5c6c66">${x}</text>`).join('')}
          ${celdas}${bolsas}${marco}`, 'Un calendario de pared donde cada compra deja una bolsa en su día')}
          ${txt(e.titulo, 0.2, (e.destacar && e.destacar.texto ? p(4.4, escH(e.destacar.texto), 'iv-nota') : '') + (e.frase ? p(6.4, escH(e.frase)) : ''))}</div>`
      },

      enCadaViaje: (e) => {
        const vs = arr(e.viajes)
        const max = Math.max(...vs.map((v) => numero(v.picoteo)), 0.01)
        const dest = e.destacar && e.destacar.fecha
        const bebida = e.destacar && /refresco|cola|bebida|cerveza|zumo|agua/i.test(e.destacar.texto || '')
        let tks = '', dulces = '', orden = 0, latas = false
        vs.forEach((v, k) => {
          const c = k % 7, f = Math.floor(k / 7), x = 12 + c * 47, y = 20 + f * 112
          tks += `<g class="iv-ent" style="${d(0.4 + k * 0.05)}"><path d="${ticketPath(x, y, 40, 64)}" fill="#fff" stroke="${T}" stroke-width="1.8"/><path d="M${x + 7} ${y + 12} h26 M${x + 7} ${y + 20} h18 M${x + 7} ${y + 28} h22" stroke="#dfe6e3" stroke-width="3"/>
            <text x="${x + 20}" y="${y + 84}" text-anchor="middle" class="iv-mono" font-size="8.8" stroke="none" style="fill:#5c6c66">${escH(H.diaTxt(v.fecha))}</text></g>`
          if (numero(v.picoteo) > 0) {
            const s = 0.75 + 0.75 * Math.sqrt(numero(v.picoteo) / max)
            const cola = bebida && !latas && v.fecha === dest
            if (cola) latas = true
            dulces += `<g class="iv-cae" style="${d(1.5 + Math.min(orden++, 12) * 0.3)};--y:-120px">${cola ? lata(x + 6, y + 30) + lata(x + 22, y + 30) : caramelo(x + 20, y + 46, s)}</g>`
          }
        })
        const filas = Math.max(2, Math.ceil(vs.length / 7))
        const prods = arr(e.productos).map(minus)
        const dicho = prods.length
          ? `<b class="iv-oro">${numero(e.conPicoteo)} de ${numero(e.total)}</b> tickets llevan ${escH(prods.length < 2 ? prods.join('') : prods.slice(0, -1).join(', ') + ' o ' + prods[prods.length - 1])}.`
          : `<b class="iv-oro">${numero(e.conPicoteo)} de ${numero(e.total)}</b> tickets llevan picoteo.`
        return `<div class="iv-esc">${svg(222 + (filas - 2) * 112, tks + dulces, 'Los tickets del mes; en los que llevan picoteo cae un caramelo')}
          ${txt(e.titulo, 0.2, p(4.4, dicho, 'iv-big') + (e.destacar && e.destacar.texto ? p(5.8, escH(e.destacar.texto), 'iv-nota') : ''))}</div>`
      },

      repetidos: (e) => {
        const cx = [62, 175, 288], planks = [118, 270]
        const items = arr(e.items).slice(0, 6)
        let out = ''
        items.forEach((it, k) => {
          const ic = ICONO[it.icono] ? it.icono : 'paquete'
          const x = cx[k % 3], base = planks[Math.floor(k / 3)], h = ALTO[ic]
          const pila = Math.min(Math.max(0, Math.round(numero(it.veces))), Math.floor(100 / h))
          for (let j = 0; j < pila; j++) out += `<g class="iv-cae" style="${d(0.5 + k * 0.5 + j * 0.1)};--y:-90px">${ICONO[ic](x, base - (j + 1) * h)}</g>`
          out += `<g class="iv-apa" style="${d(0.7 + k * 0.5)}"><text x="${x}" y="${base + 24}" text-anchor="middle" class="iv-chak" font-size="10" stroke="none">${escH(corto(it.nombre))} ×${numero(it.veces)}</text><text x="${x}" y="${base + 38}" text-anchor="middle" class="iv-mono" font-size="10" stroke="none" style="fill:#5c6c66">${H.eur(it.eur)}</text></g>`
        })
        const dicho = items.map((it) => `${it.nombre}, ${numero(it.veces)} ${it.unidad || 'veces'}`).join('; ')
        return `<div class="iv-esc">${svg(items.length > 3 ? 312 : 160, `${planks.slice(0, items.length > 3 ? 2 : 1).map((y) => `<rect x="6" y="${y}" width="338" height="7" fill="${T}"/><path d="M14 ${y + 7} v6 M336 ${y + 7} v6" stroke="${T}" stroke-width="3"/>`).join('')}${out}`, 'Una estantería con lo que más compráis: ' + dicho)}
          ${txt(e.titulo, 0.2, e.frase ? p(4.2, escH(e.frase)) : '')}</div>`
      },

      alAnio: (e) => {
        const jar = 'M110 70 H240 V84 Q264 96 264 124 V258 Q264 276 246 276 H104 Q86 276 86 258 V124 Q86 96 110 84 Z'
        let capas = '', letras = ''
        const m0 = Math.max(0, H.mesDe(H.G.mes))
        const LETRAS = 'EFMAMJJASOND'
        for (let k = 0; k < 12; k++) {
          const y = 276 - (k + 1) * 15.5
          capas += `<rect class="iv-cae" style="${d(1 + k * 0.3)};--y:-220px" x="80" y="${y.toFixed(1)}" width="190" height="15.5" fill="${k === 0 ? O : k % 2 ? '#c99a3e' : '#d8ad55'}"/>`
          letras += `<text class="iv-apa iv-chak" style="${d(1.3 + k * 0.3)};fill:#5c6c66" x="278" y="${(y + 11.5).toFixed(1)}" font-size="9.5" stroke="none">${LETRAS[(m0 + k) % 12]}</text>`
        }
        return `<div class="iv-esc">${svg(290, `
          <defs><clipPath id="iv-tarro"><path d="${jar}"/></clipPath></defs>
          <path d="${jar}" fill="#fff"/>
          <g clip-path="url(#iv-tarro)">${capas}</g>
          ${letras}
          <path d="${jar}" stroke="${T}" stroke-width="4"/>
          <rect x="102" y="52" width="146" height="20" rx="4" fill="${T}"/>
          <path d="M100 110 Q96 150 100 190" stroke="#fff" stroke-width="5" opacity=".6"/>
          <g><rect x="118" y="128" width="114" height="58" fill="#fff" stroke="${T}" stroke-width="2"/>
          <text x="175" y="160" text-anchor="middle" class="iv-frau" font-size="24" stroke="none">${H.num(e.anio, { d: 1, t: 3.8, dec: 0, desde: e.mes }, 'tspan')}</text>
          <text x="175" y="177" text-anchor="middle" class="iv-chak" font-size="9" stroke="none" style="fill:#5c6c66">en un año</text></g>`, 'Un tarro que se llena mes a mes')}
          ${txt(e.titulo, 0.2, (e.frase ? p(4.8, escH(e.frase)) : '') + (e.nota ? p(5.6, escH(e.nota), 'iv-est') : ''))}</div>`
      },

      precios: (e) => {
        const items = arr(e.items).slice(0, 3)
        let out = ''
        items.forEach((it, k) => {
          const y0 = 4 + k * 112, b = 0.5 + k * 2.1, py = y0 + 46
          const un = escH(it.unidad || '')
          const tag = (cx, lado, barato) => `<path d="M${cx} ${py} V${py + 9}" stroke="${T}" stroke-width="1.6"/><rect x="${cx - 40}" y="${py + 9}" width="80" height="32" rx="3" fill="${barato ? O : '#fff'}" stroke="${barato ? O : T}" stroke-width="1.8"/>
            <text x="${cx}" y="${py + 25}" text-anchor="middle" class="iv-frau" font-size="14.5" stroke="none" style="fill:${barato ? '#fff' : T}">${H.eur((lado || {}).precio)}${un}</text>
            <text x="${cx}" y="${py + 36}" text-anchor="middle" class="iv-mono" font-size="8.5" stroke="none" style="fill:${barato ? '#fff' : '#5c6c66'}">${escH((lado || {}).super || '')}</text>
            ${barato ? '' : `<path class="iv-crx" style="${d(b + 1.2)}" d="M${cx - 30} ${py + 21} H${cx + 30}" stroke="#b4442f" stroke-width="2"/>`}`
          out += `<g class="iv-apa" style="${d(b)}"><text x="12" y="${y0 + 14}" class="iv-frau" font-size="15" stroke="none">${escH(it.producto)}</text>
            <text x="338" y="${y0 + 14}" text-anchor="end" class="iv-frau" font-size="14" stroke="none" style="fill:#3f8f5f">${escH(it.mesTxt || H.eur(it.mes))} al mes</text>
            <path d="M165 ${y0 + 100} L175 ${py + 2} L185 ${y0 + 100} Z" fill="${T}"/>
            <g class="iv-inclina" style="${d(b + 0.7)};--r:-6deg;transform-origin:175px ${py}px"><path d="M78 ${py} H272" stroke="${T}" stroke-width="3.5"/>${tag(85, it.caro, false)}${tag(265, it.barato, true)}</g></g>`
        })
        return `<div class="iv-esc">${svg(Math.max(1, items.length) * 112, out, 'Balanzas de precios: en cada una pesa más el precio caro')}
          ${txt(e.titulo, 0.1, e.frase ? p(0.8 + Math.max(1, items.length) * 2, escH(e.frase)) : '')}</div>`
      },

      consejo: (e) => {
        let arcos = ''
        const n = Math.min(Math.max(0, Math.round(numero(e.antes))), 20)
        for (let k = 0; k < n; k++) { const h = 22 + k * 7.5; arcos += `<path class="iv-traza" style="${d(0.4 + k * 0.1)};--l:420" d="M84 150 Q175 ${150 - h * 1.6} 266 150" stroke="${T}" stroke-width="1.4" stroke-dasharray="none"/>` }
        const accion = minus(e.accion || '')
        const ahorro = e.ahorroMin != null && e.ahorroMax != null
          ? `Unos <b class="iv-verde">${H.num(e.ahorroMin, { d: 5.2, t: 1, dec: 0, suf: '' })}–${H.num(e.ahorroMax, { d: 5.2, t: 1.2, dec: 0 })}</b> al mes.`
          : e.ahorro ? `Unos <b class="iv-verde">${escH(e.ahorro)}</b> al mes.` : ''
        return `<div class="iv-esc">${svg(270, `
          <g class="iv-apaga" style="${d(2.9)}">${arcos}</g>
          <path class="iv-traza" style="${d(3.3)};--l:300" d="M84 150 Q175 70 266 150" stroke="${O}" stroke-width="5"/>
          <path class="iv-traza" style="${d(3.7)};--l:300" d="M84 150 Q175 20 266 150" stroke="${O}" stroke-width="5"/>
          <g class="iv-pop" style="${d(4.2)}"><rect x="160" y="68" width="30" height="38" rx="2" fill="#fff" stroke="${T}" stroke-width="2"/><path d="M167 78 h16 M167 86 h16 M167 94 h10" stroke="${O}" stroke-width="2"/></g>
          <g><path d="M30 128 L58 104 L86 128" fill="${T}" stroke="${T}" stroke-width="3"/><rect x="36" y="128" width="44" height="36" fill="#fff" stroke="${T}" stroke-width="3"/><rect x="52" y="142" width="12" height="22" fill="${O}"/></g>
          <g transform="translate(266 106) scale(.7)">${tienda(0, O, '', 0, 66)}</g>
          <g transform="translate(0 -6)">
            <path d="M150 252 v12 M196 252 v12" stroke="${T}" stroke-width="7"/>
            <path d="M152 214 L156 198 L168 210 Z" fill="${O2}" stroke="${T}" stroke-width="2.5"/>
            <ellipse cx="173" cy="236" rx="40" ry="27" fill="${O2}" stroke="${T}" stroke-width="3"/>
            <ellipse cx="214" cy="236" rx="7" ry="9" fill="#e9c369" stroke="${T}" stroke-width="2.5"/><path d="M212 233 v6 M216 233 v6" stroke="${T}" stroke-width="1.6"/>
            <circle cx="196" cy="228" r="2.6" fill="${T}"/><path d="M133 232 q-8 -2 -6 -10" stroke="${T}" stroke-width="2.5"/>
            <path d="M163 212 h22" stroke="${T}" stroke-width="4"/>
          ${[0, 1, 2].map((j) => `<circle class="iv-hucha" style="${d(5 + j * 0.35)}" cx="175" cy="206" r="8" fill="${O2}" stroke="${O}" stroke-width="2.5"/>`).join('')}</g>`, 'Muchos viajes sueltos que se apagan y pocos viajes con la lista; el ahorro cae en la hucha')}
          ${txt(e.titulo, 0.1, (n && e.despues ? p(3, `De <b>${n} viajes</b> a <b class="iv-oro">${escH(e.despues)}</b>${accion ? ': ' + escH(accion) : ''}.`, 'iv-big') : accion ? p(3, escH(e.accion) + '.', 'iv-big') : '') + (ahorro ? p(5.2, ahorro, 'iv-big') : '') + (e.nota ? p(6.2, escH(e.nota), 'iv-est') : ''))}</div>`
      },

      noSe: (e) => {
        const q = (cx, cy) => `<text x="${cx}" y="${cy}" text-anchor="middle" class="iv-frau" font-size="34" stroke="none" style="fill:${O}">?</text>`
        const DIB = {
          super: `<path d="M14 40 l8 -18 h76 l8 18" fill="${SAL}" stroke="${T}" stroke-width="2.5"/><rect x="18" y="40" width="84" height="56" fill="#fff" stroke="${T}" stroke-width="2.5"/><rect x="48" y="64" width="24" height="32" fill="${CL}" stroke="${T}" stroke-width="2.5"/><g transform="rotate(-12 96 46)"><rect x="80" y="34" width="34" height="24" rx="3" fill="#fff" stroke="${O}" stroke-width="2.5"/></g>${q(97, 58)}`,
          tamano: `<path d="M20 42 L60 24 L100 42 V84 L60 102 L20 84 Z" fill="#fff" stroke="${T}" stroke-width="2.5"/><path d="M20 42 L60 60 L100 42 M60 60 V102" stroke="${T}" stroke-width="2"/><path d="M14 110 H106 M14 104 v12 M106 104 v12 M37 106 v6 M60 106 v6 M83 106 v6" stroke="${O}" stroke-width="2.2"/>${q(60, 52)}`,
          mes: `<rect x="18" y="28" width="84" height="72" rx="4" fill="#fff" stroke="${T}" stroke-width="2.5"/><rect x="18" y="28" width="84" height="16" fill="${T}"/><path d="M38 20 v14 M82 20 v14" stroke="${T}" stroke-width="3"/>${q(60, 88)}`,
        }
        const ORDEN_DIB = ['super', 'tamano', 'mes']
        const items = arr(e.items).slice(0, 4)
        const dib = items.slice(0, 3).map((x, k) => DIB[x.icono] || DIB[ORDEN_DIB[k]])
        const x0 = (3 - dib.length) * 57.5
        return `<div class="iv-esc">${svg(124, dib.map((g, k) => `<g class="iv-pop" style="${d(0.6 + k * 1.2)}" transform="translate(${x0 + k * 115} 0)">${g}</g>`).join(''), 'Las dudas que quedan')}
          <div class="iv-txt"><h2>${H.pal(e.titulo, 0.1)}</h2><ol>${items.map((x, k) => `<li class="iv-ent" style="${d(0.8 + k * 1.2)}">${escH(x.texto)}</li>`).join('')}</ol>${e.frase ? p(5.2, escH(e.frase), 'iv-big') : ''}</div></div>`
      },

      // An idea that has no drawing yet (the PC asks Code for one): Arzak's notebook, written line by line.
      texto: (e) => {
        const renglones = [0, 1, 2, 3, 4].map((k) => `<path class="iv-traza" style="${d(0.5 + k * 0.35)};--l:120" d="M70 ${92 + k * 22} H${k === 4 ? 128 : 160}" stroke="${k === 1 ? O : '#9aa8a3'}" stroke-width="${k === 1 ? 3 : 2}"/>`).join('')
        const otros = [0, 1, 2, 3].map((k) => `<path class="iv-traza" style="${d(2.3 + k * 0.35)};--l:120" d="M190 ${92 + k * 22} H${k === 3 ? 238 : 282}" stroke="#9aa8a3" stroke-width="2"/>`).join('')
        return `<div class="iv-esc">${svg(250, `
          <path d="M10 238 H340" stroke="#d5dedb" stroke-width="2"/>
          <g class="iv-pop" style="${d(0.1)}">
            <path d="M175 52 Q120 36 54 48 V222 Q120 210 175 226 Z" fill="#fff" stroke="${T}" stroke-width="3"/>
            <path d="M175 52 Q230 36 296 48 V222 Q230 210 175 226 Z" fill="#fff" stroke="${T}" stroke-width="3"/>
            <path d="M175 52 V226" stroke="${T}" stroke-width="2"/>
            <path d="M262 44 V84 L270 76 L278 84 V42" fill="${O}" stroke="${T}" stroke-width="2"/>
          </g>
          ${renglones}${otros}
          <g class="iv-apa" style="${d(3.6)}"><g transform="rotate(-38 268 190)"><rect x="232" y="184" width="74" height="12" rx="2" fill="${O2}" stroke="${T}" stroke-width="2"/><path d="M306 184 L320 190 L306 196 Z" fill="#fff" stroke="${T}" stroke-width="2"/><rect x="226" y="184" width="8" height="12" fill="${SAL}" stroke="${T}" stroke-width="2"/></g></g>`, 'La libreta de Arzak, con la idea apuntada')}
          ${txt(e.titulo, 0.3, (e.frase ? p(1.6, escH(e.frase), 'iv-big') : '') + (e.nota ? p(2.6, escH(e.nota), 'iv-est') : ''))}</div>`
      },

      fin: (r) => {
        const ic = [
          `<svg viewBox="0 0 34 34" aria-hidden="true"><path d="${ticketPath(8, 3, 18, 26)}" fill="#fff" stroke="${T}" stroke-width="1.6"/><path d="M12 10h10M12 15h7" stroke="${O}" stroke-width="1.6"/></svg>`,
          `<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M5 12 l3 -6 h18 l3 6" fill="${T}" stroke="${T}" stroke-width="1.6"/><rect x="6" y="12" width="22" height="16" fill="#fff" stroke="${T}" stroke-width="1.6"/><rect x="14" y="19" width="6" height="9" fill="${CL}" stroke="${T}" stroke-width="1.4"/></svg>`,
          `<svg viewBox="0 0 34 34" aria-hidden="true">${caramelo(17, 17, 1.1)}</svg>`,
          `<svg viewBox="0 0 34 34" aria-hidden="true"><rect x="9" y="5" width="16" height="24" rx="2" fill="#fff" stroke="${T}" stroke-width="1.6"/><path d="M13 12h8M13 17h8M13 22h5" stroke="${O}" stroke-width="1.6"/></svg>`,
          `<svg viewBox="0 0 34 34" aria-hidden="true"><rect x="5" y="11" width="24" height="17" rx="6" fill="${O2}" stroke="${T}" stroke-width="1.6"/><path d="M13 11h8" stroke="${T}" stroke-width="2.4"/><circle cx="17" cy="6" r="4" fill="${O2}" stroke="${O}" stroke-width="1.6"/></svg>`,
        ]
        const punto = `<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="5" fill="${O}"/></svg>`
        return `<div class="iv-fin-in">${LOGO(44)}<h2>${escH(r.titulo || 'El mes, en corto')}</h2>
          <ul>${arr(r.puntos).map((x, k) => `<li>${ic[k] || punto}<span><small>${escH(x.k)}</small><b>${escH(x.v)}</b>${x.d ? `<small>${escH(x.d)}</small>` : ''}</span></li>`).join('')}</ul>
          <button type="button" class="iv-otra" data-iv="otra">Volver a ver</button>
          <p class="iv-pie">Hecho por Arzak con vuestros tickets. Cada mes, uno nuevo.</p></div>`
      },
    }
  })()

  // ------------------------------------------------------------------ the player
  const quieto = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const PAUSA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>'
  const LOGO_CAB = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="86" fill="none" stroke="${O}" stroke-width="10"/><path d="M60 128 A 52 52 0 0 1 120 50" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/><circle cx="138" cy="66" r="9" fill="${O}"/><circle cx="150" cy="86" r="6" fill="${O}"/></svg>`

  let R = null // the current player (one guion), kept across the app's redraws

  function crea(G) {
    const escenas = (Array.isArray(G.escenas) ? G.escenas : []).filter((e) => e && typeof e === 'object')
    const N = escenas.length
    const raiz = document.createElement('div')
    raiz.className = 'iv' + (quieto ? ' iv-quieto' : '')
    raiz.tabIndex = 0
    raiz.setAttribute('role', 'region')
    raiz.setAttribute('aria-label', 'El informe del mes, animado')
    raiz.innerHTML = `<header class="iv-cab"><div class="iv-barras" aria-hidden="true">${escenas.map(() => '<span><i></i></span>').join('')}</div>
      <div class="iv-fila"><span class="iv-logo">${LOGO_CAB}</span><span class="iv-t">El informe del mes<small>${escH(G.periodo || '')}</small></span><button type="button" class="iv-pp" aria-label="Pausar"></button></div></header>
      <section class="iv-escena" aria-live="polite"></section>
      <div class="iv-pausado" aria-hidden="true">En pausa · toca para seguir</div>
      <p class="iv-guia">${quieto ? 'Toca para pasar a la siguiente idea' : 'Toca a los lados para pasar · en medio, pausa'}</p>
      <section class="iv-fin" hidden></section>`
    const q = (s) => raiz.querySelector(s)
    const esc = q('.iv-escena'), pp = q('.iv-pp'), fin = q('.iv-fin'), fills = [...raiz.querySelectorAll('.iv-barras i')]
    let guia = q('.iv-guia')

    let i = 0, t = 0, dur = 1, enFin = false, ultimo = 0, raf = 0
    let sonando = !quieto, visto = false, captura = false

    const anims = () => (esc.getAnimations ? esc.getAnimations({ subtree: true }) : [])
    const congela = () => { for (const a of anims()) { try { a.pause(); a.currentTime = t } catch {} } }
    const suelta = () => { for (const a of anims()) { try { a.currentTime = t; a.play() } catch {} } }
    const activo = () => sonando && visto && !document.hidden && !enFin && !quieto && !captura

    function contadores() {
      for (const el of esc.querySelectorAll('.iv-cnt')) {
        const n = +el.dataset.n, d = +el.dataset.d, Tt = +el.dataset.t, dec = +el.dataset.dec, desde = +el.dataset.desde
        let p = quieto ? 1 : Math.min(1, Math.max(0, (t / 1000 - d) / Tt))
        p = p === 1 ? 1 : 1 - Math.pow(2, -10 * p)
        el.textContent = el.dataset.pre + fmt(desde + (n - desde) * p, dec) + el.dataset.suf
      }
    }
    function pintaBarras() {
      fills.forEach((f, k) => { f.style.transform = `scaleX(${enFin || k < i ? 1 : k > i ? 0 : quieto ? 1 : Math.min(1, t / dur)})` })
    }
    function dibuja(e) {
      const r = ESCENAS[e.tipo] && e.tipo !== 'fin' ? ESCENAS[e.tipo] : ESCENAS.texto
      try { return r(e) } catch {
        // bad data in a scene: its words, with the notebook, rather than a blank screen
        try { return ESCENAS.texto({ titulo: e.titulo || '', frase: e.frase || e.texto || '', nota: e.nota || '' }) } catch { return '' }
      }
    }
    function pinta(n) {
      i = Math.max(0, Math.min(N - 1, n)); t = 0; enFin = false
      fin.hidden = true; esc.hidden = false
      const e = escenas[i]
      dur = Math.max(3, numero(e.dur) || 8) * 1000
      raiz.dataset.tipo = e.tipo
      esc.innerHTML = dibuja(e)
      esc.setAttribute('aria-label', `Escena ${i + 1} de ${N}`)
      if (!activo()) congela()
      contadores(); pintaBarras()
    }
    function muestraFin() {
      quitaGuia()
      enFin = true
      raiz.dataset.tipo = 'fin'
      fin.innerHTML = ESCENAS.fin(G.resumen && typeof G.resumen === 'object' ? G.resumen : {})
      fin.hidden = false; esc.hidden = true
      esc.innerHTML = ''
      pintaBarras(); marca(); reloj()
    }
    const quitaGuia = () => { if (!quieto && guia) { guia.remove(); guia = null } }
    const siguiente = () => { quitaGuia(); if (enFin) return; if (i < N - 1) pinta(i + 1); else muestraFin() }
    const anterior = () => { quitaGuia(); if (enFin) { pinta(N - 1); return } pinta(t > 2500 && !quieto ? i : i - 1) }
    function marca() {
      raiz.classList.toggle('iv-en-pausa', !sonando && !quieto && !enFin)
      pp.setAttribute('aria-label', sonando ? 'Pausar' : 'Seguir')
      pp.innerHTML = sonando ? PAUSA : PLAY
      pp.hidden = quieto || enFin
    }
    function alterna() {
      quitaGuia()
      if (enFin || quieto) return
      sonando = !sonando
      marca(); reloj()
    }
    // The clock runs only while it plays, is in view and the tab is visible; otherwise every animation is held still.
    function reloj() {
      if (activo()) {
        if (!raf) { ultimo = performance.now(); suelta(); raf = requestAnimationFrame(frame) }
      } else {
        if (raf) { cancelAnimationFrame(raf); raf = 0 }
        if (!enFin) congela()
      }
      if (guia && visto && !raiz.classList.contains('iv-visto')) raiz.classList.add('iv-visto')
    }
    function frame(ahora) {
      raf = 0
      if (!activo()) return reloj()
      const dt = Math.min(100, ahora - ultimo); ultimo = ahora
      t += dt
      if (t >= dur) siguiente()
      if (!enFin) { contadores(); pintaBarras() }
      if (activo()) raf = requestAnimationFrame(frame)
      else reloj()
    }

    // gestures: sides go back/forward, the middle pauses; a horizontal swipe changes scene. touch-action: pan-y leaves
    // the page's vertical scroll to the browser (a vertical drag ends in pointercancel here).
    let p0 = null
    raiz.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; p0 = { x: e.clientX, y: e.clientY } })
    raiz.addEventListener('pointerup', (e) => {
      if (!p0 || e.target.closest('button')) { p0 = null; return }
      const dx = e.clientX - p0.x, dy = e.clientY - p0.y
      p0 = null
      if (enFin) return
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) siguiente(); else anterior(); return }
      if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return
      const r = raiz.getBoundingClientRect(), x = (e.clientX - r.left) / r.width
      if (x < 0.28) anterior()
      else if (x > 0.72) siguiente()
      else if (quieto) siguiente()
      else alterna()
    })
    raiz.addEventListener('pointercancel', () => { p0 = null })
    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('button')
      if (!b || !raiz.contains(b)) return
      if (b === pp) { alterna(); return }
      if (b.dataset.iv === 'otra') { sonando = !quieto; pinta(0); marca(); reloj(); raiz.focus({ preventScroll: true }) }
    })
    // keys only while the player has the focus (the app has a search box)
    raiz.addEventListener('keydown', (e) => {
      if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); if (quieto) siguiente(); else alterna() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); siguiente() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); anterior() }
    })
    if (guia) guia.addEventListener('animationend', () => quitaGuia())

    const io = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((es) => { for (const x of es) visto = x.isIntersecting && x.intersectionRatio >= 0.5; reloj() }, { threshold: [0, 0.5, 0.75, 1] })
      : null
    if (io) io.observe(raiz); else visto = true

    pinta(0); marca()
    return {
      raiz,
      clave: '',
      // the box is moved into each new redraw of the comparador: its animations start again, so they are put back on the clock
      encaja() { if (enFin) return; if (activo()) suelta(); else congela(); contadores(); pintaBarras() },
      oculta() { visto = false; reloj() },
      reloj,
      // a small hook for the checks: jump to a scene and a moment, held still
      ir(n, ms) { quitaGuia(); captura = true; raiz.classList.add('iv-captura'); sonando = false; pinta(n); t = Math.min(ms ?? 0, dur); congela(); contadores(); pintaBarras(); marca(); reloj() },
      fin() { captura = true; raiz.classList.add('iv-captura'); muestraFin() },
      suelta() { captura = false; raiz.classList.remove('iv-captura'); sonando = !quieto; marca(); reloj() },
      estado: () => ({ escena: i, t: Math.round(t), sonando, visto, enFin, quieto, total: N, activo: activo() }),
    }
  }

  // The visible height of the comparador: the box fills it, like the phone's screen in the mock.
  function alto(sitio) {
    const c = sitio.closest('.cuerpo')
    const h = c ? c.clientHeight - 12 : 640
    return Math.max(520, Math.min(860, h))
  }

  document.addEventListener('visibilitychange', () => { if (R) R.reloj() })
  addEventListener('resize', () => { if (R && R.raiz.isConnected) R.raiz.style.height = alto(R.raiz) + 'px' })

  return {
    /** Puts the player in `sitio` (an empty element of the comparador), or holds it still when `sitio` is null. */
    monta(sitio, guion, ayudas = {}) {
      if (typeof ayudas.esc === 'function') escH = ayudas.esc
      if (Array.isArray(ayudas.SUP_ORDEN)) ORDEN = ayudas.SUP_ORDEN
      if (!sitio || !guion || !Array.isArray(guion.escenas) || !guion.escenas.length) { if (R) R.oculta(); return }
      const clave = JSON.stringify(guion)
      H.G = guion
      if (!R || R.clave !== clave) { if (R) R.oculta(); R = crea(guion); R.clave = clave }
      R.raiz.style.height = alto(sitio) + 'px'
      sitio.replaceChildren(R.raiz)
      R.encaja()
      R.reloj()
    },
    get reproductor() { return R },
  }
})()

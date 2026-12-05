// The app's icons at their exact sizes (180 for the iPhone's home screen, 192 and 512 for the manifest), rendered by
// muted headless Chrome with the viewport set to the icon's size (a small window gets cropped). Run: node pruebas/iconos.mjs
import { spawn } from 'node:child_process'
import fs from 'node:fs'
const { default: WebSocket } = await import('file:///C:/Users/alvar/Documents/JARVIS/jarvis-adewaskar/node_modules/ws/wrapper.mjs')
const RAIZ = 'C:/Users/alvar/Documents/Arzak'
// The plate from above: gold rim, the dark stroke of sauce, two gold drops. Centred, filling most of the square.
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#fbfcfb"/><circle cx="100" cy="100" r="74" fill="none" stroke="#b8892c" stroke-width="11"/><path d="M62 128 A 46 46 0 0 1 116 56" fill="none" stroke="#13241f" stroke-width="17" stroke-linecap="round"/><circle cx="133" cy="70" r="9.5" fill="#b8892c"/><circle cx="143" cy="92" r="6.5" fill="#b8892c"/></svg>'
const html = `<!DOCTYPE html><html><head><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}svg{display:block;width:100vw;height:100vh}</style></head><body>${SVG}</body></html>`
fs.writeFileSync(`${RAIZ}/pruebas/icono.html`, html)
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--mute-audio', '--remote-debugging-port=9405', `--user-data-dir=${RAIZ}/pruebas/perfiles/iconos-${Date.now()}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let lista
  for (let i = 0; i < 40; i++) { try { lista = await (await fetch('http://127.0.0.1:9405/json/list')).json(); if (lista.find((t) => t.type === 'page')) break } catch {} await espera(300) }
  const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((r) => ws.once('open', r))
  let n = 0; const pend = new Map()
  ws.on('message', (m) => { const d = JSON.parse(m); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id) } })
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })) })
  await cdp('Page.enable')
  await cdp('Page.navigate', { url: `file:///${RAIZ}/pruebas/icono.html` }); await espera(800)
  for (const [tam, nombre] of [[180, 'apple-touch-icon.png'], [192, 'icono-192.png'], [512, 'icono-512.png']]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: tam, height: tam, deviceScaleFactor: 1, mobile: false })
    await espera(300)
    const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: tam, height: tam, scale: 1 } })
    fs.writeFileSync(`${RAIZ}/iconos/${nombre}`, Buffer.from(r.result.data, 'base64'))
    console.log('icono', nombre, tam)
  }
  ws.close()
} finally { try { process.kill(ch.pid) } catch {} }

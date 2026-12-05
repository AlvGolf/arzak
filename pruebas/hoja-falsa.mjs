// The Apps Script (apps-script/Code.gs) running in node over a fake spreadsheet, for the tests: { get, post, hojas, carpetas }.
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

export function hojaFalsa(props = { CLAVE_CASA: 'casa-123', CLAVE_PC: 'pc-456', NOMBRES: 'Ana,Luis', NOMBRE_PC: 'Luis', DIARIO: 'Luis' }) {
  const hojas = new Map()
  const hoja = () => {
    const filas = []
    return { filas, appendRow: (r) => filas.push([...r]), deleteRow: (i) => filas.splice(i - 1, 1), setFrozenRows() {}, getDataRange: () => ({ getValues: () => filas.map((r) => [...r]) }) }
  }
  const ss = { getSheetByName: (n) => hojas.get(n) ?? null, insertSheet: (n) => { const h = hoja(); hojas.set(n, h); return h } }
  // A fake Drive for «Subir ticket» (5 Dec): folders by name, files with their bytes.
  const carpetas = new Map()
  const iter = (xs) => { let i = 0; return { hasNext: () => i < xs.length, next: () => xs[i++] } }
  const carpeta = (nombre) => {
    const archivos = []
    return {
      nombre,
      archivos,
      getFiles: () => iter([...archivos]),
      createFile: (b) => {
        const a = { id: `f${archivos.length + 1}`, b, getId() { return this.id }, getName: () => b.name, getBlob: () => ({ getContentType: () => b.mime, getBytes: () => b.bytes }) }
        archivos.push(a)
        return a
      },
    }
  }
  const DriveApp = { getFoldersByName: (n) => iter(carpetas.has(n) ? [carpetas.get(n)] : []), createFolder: (n) => { const c = carpeta(n); carpetas.set(n, c); return c } }
  const Utilities = { base64Decode: (t) => [...Buffer.from(t, 'base64')], base64Encode: (b) => Buffer.from(b).toString('base64'), newBlob: (bytes, mime, name) => ({ bytes, mime, name }) }
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    ContentService: { createTextOutput: (t) => ({ t, setMimeType() { return this } }), MimeType: { JSON: 'json' } },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null }) },
    DriveApp,
    Utilities,
    JSON, Date, Number, String, Math, Error,
  }
  vm.createContext(ctx)
  vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), ctx)
  return {
    hojas,
    carpetas,
    get: (p) => JSON.parse(ctx.doGet({ parameter: p }).t),
    post: (d) => JSON.parse(ctx.doPost({ postData: { contents: typeof d === 'string' ? d : JSON.stringify(d) } }).t),
  }
}

// The Apps Script (apps-script/Code.gs) running in node over a fake spreadsheet, for the tests: { get, post, hojas }.
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

export function hojaFalsa(props = { CLAVE_CASA: 'casa-123', CLAVE_PC: 'pc-456', NOMBRES: 'Ana,Luis', NOMBRE_PC: 'Luis', DIARIO: 'Luis' }) {
  const hojas = new Map()
  const hoja = () => {
    const filas = []
    return { filas, appendRow: (r) => filas.push([...r]), deleteRow: (i) => filas.splice(i - 1, 1), setFrozenRows() {}, getDataRange: () => ({ getValues: () => filas.map((r) => [...r]) }) }
  }
  const ss = { getSheetByName: (n) => hojas.get(n) ?? null, insertSheet: (n) => { const h = hoja(); hojas.set(n, h); return h } }
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    ContentService: { createTextOutput: (t) => ({ t, setMimeType() { return this } }), MimeType: { JSON: 'json' } },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null }) },
    JSON, Date, Number, String, Math, Error,
  }
  vm.createContext(ctx)
  vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), ctx)
  return {
    hojas,
    get: (p) => JSON.parse(ctx.doGet({ parameter: p }).t),
    post: (d) => JSON.parse(ctx.doPost({ postData: { contents: typeof d === 'string' ? d : JSON.stringify(d) } }).t),
  }
}

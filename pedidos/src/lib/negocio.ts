// Reglas del negocio: menu, cuentas de rollos, placas y salsa. Sin React, para poder probarlas solas.

export type Tipo = "C" | "E" | "P" | "F" | "M"
export type Pago = "" | "efectivo" | "transferencia"
export const PAGOS: [Pago, string][] = [["", "Falta pagar"], ["efectivo", "Pagó en efectivo"], ["transferencia", "Pagó con transferencia"]]
export type Estado = "p" | "e" | "c" // pendiente, entregado, cancelado
type Mitades = [Tipo, number][]

export interface Producto {
  id: string
  nombre: string
  precio: number
  /** Rollos que lleva una unidad. Sin esto no cuenta como sushi (yakimeshi, entradas...). */
  rollos?: Mitades[]
  /** Se hacen y se palomean todos juntos: "x6" en un solo renglon. */
  juntos?: boolean
}
/** nota: cambio pedido para ese articulo (surimi, pollo, sin pepino...). */
export interface Linea { id: string; p: string; n: number; f: string; nota?: string; /** Persona, en pedidos de grupo. */ quien?: string }
export const CAMBIOS = ["Surimi", "Pollo"]
export interface Pedido {
  id: string; nombre: string; dia: string; hora: string; tipo: "r" | "d"
  dir: string; tel: string; envio: number; nota: string; pago: Pago
  items: Linea[]; st: Estado; total: number | null; creado: number
  /** Claves de las piezas ya hechas. */
  hechos: string[]
}
/** Lo que habia al contarlo (v) y cuanto se habia usado en ese momento (u). */
export interface Conteo { v: number; u: number }
export type Existencias = Partial<Record<"placas" | "salsa", Conteo>>
export interface Receta { rinde: number; soya: number; agua: number; limones: number; chiles: number }
export interface Ajustes { precios: Record<string, number>; ocultos: string[]; receta: Receta }
export interface Pieza { clave: string; producto: Producto; rollo?: Mitades; fruta: string; nota: string; quien: string; cantidad: number; hecho: boolean }

export const TIPOS: Record<Tipo, string> = { C: "California", E: "Empanizado", P: "Philadelphia", F: "Frutas", M: "Camarón" }
export const FRUTAS = ["Fresa", "Aguacate", "Plátano macho", "Mixto"]
export const RECETA: Receta = { rinde: 25, soya: 1, agua: 2, limones: 15, chiles: 8 }
export const AJUSTES: Ajustes = { precios: {}, ocultos: [], receta: RECETA }
/** Rollos cubiertos con placa de queso Philadelphia. */
const CON_PLACA: Tipo[] = ["P", "F"]

const uno = (t: Tipo): Mitades[] => [[[t, 1]]]
const mitad = (a: Tipo, b: Tipo): Mitades[] => [[[a, 0.5], [b, 0.5]]]

export const MENU: Producto[] = [
  { id: "cal", nombre: "California", precio: 110, rollos: uno("C") },
  { id: "emp", nombre: "Empanizado", precio: 120, rollos: uno("E") },
  { id: "phi", nombre: "Philadelphia", precio: 130, rollos: uno("P") },
  { id: "fru", nombre: "Frutas", precio: 140, rollos: uno("F") },
  { id: "cam", nombre: "Camarón", precio: 180, rollos: uno("M") },
  { id: "charola", nombre: "Charola surtida", precio: 490, rollos: [...uno("C"), ...uno("E"), ...uno("P"), ...uno("F")] },
  { id: "cal-emp", nombre: "California / Empanizado", precio: 120, rollos: mitad("C", "E") },
  { id: "cal-phi", nombre: "California / Philadelphia", precio: 125, rollos: mitad("C", "P") },
  { id: "cal-fru", nombre: "California / Frutas", precio: 130, rollos: mitad("C", "F") },
  { id: "emp-phi", nombre: "Empanizado / Philadelphia", precio: 130, rollos: mitad("E", "P") },
  { id: "emp-fru", nombre: "Empanizado / Frutas", precio: 135, rollos: mitad("E", "F") },
  { id: "phi-fru", nombre: "Philadelphia / Frutas", precio: 140, rollos: mitad("P", "F") },
  { id: "pri", nombre: "Primavera sencillo", precio: 35, juntos: true },
  { id: "pries", nombre: "Primavera especial", precio: 50, juntos: true },
  { id: "yak", nombre: "Yakimeshi", precio: 95 },
  { id: "gohan", nombre: "Bola Gohan", precio: 135 },
]
export const POR_ID: Record<string, Producto | undefined> = Object.fromEntries(MENU.map((p) => [p.id, p]))

export const llevaFruta = (p?: Producto) => !!p?.rollos?.some((r) => r.some(([t]) => t === "F"))
export const precioDe = (id: string, a: Ajustes) => a.precios[id] ?? POR_ID[id]?.precio ?? 0

export function piezas(o: Pick<Pedido, "items" | "st" | "hechos">): Pieza[] {
  return o.items.flatMap((l) => {
    const producto = POR_ID[l.p]
    if (!producto) return []
    const comun = { producto, fruta: l.f, nota: l.nota?.trim() ?? "", quien: l.quien ?? "" }
    if (producto.juntos) {
      // La cantidad va en la clave: si despues piden mas, vuelve a quedar pendiente
      const clave = `${l.id}-x${l.n}`
      return [{ ...comun, clave, rollo: undefined, cantidad: l.n, hecho: o.st === "e" || o.hechos.includes(clave) }]
    }
    return Array.from({ length: l.n }, (_, i) =>
      (producto.rollos ?? [undefined]).map((rollo, j) => {
        const clave = `${l.id}-${i}-${j}`
        return { ...comun, clave, rollo, cantidad: 1, hecho: o.st === "e" || o.hechos.includes(clave) }
      })
    ).flat()
  })
}

export const cuantas = (l: Pieza[]) => l.reduce((s, x) => s + x.cantidad, 0)
const conCantidad = (x: Pieza) => (x.producto.juntos ? `${x.cantidad} ` : "") + nombrePieza(x)

export function nombrePieza(x: Pieza) {
  if (!x.rollo) return x.producto.nombre
  const fruta = x.rollo.some(([t]) => t === "F") ? ` (${x.fruta ? x.fruta.toLowerCase() : "fruta sin elegir"})` : ""
  return x.rollo.map(([t, n]) => (n < 1 ? "½ " : "") + TIPOS[t]).join(" + ") + fruta
}

const textoLinea = (l: Linea) => {
  const extra = [l.f.toLowerCase(), l.nota?.trim()].filter(Boolean).join(", ")
  return `${l.n} ${POR_ID[l.p]?.nombre ?? l.p}${extra ? ` (${extra})` : ""}`
}
/** Junta por persona, en el orden en que se capturaron. Sin persona queda en "". */
export function porPersona<T extends { quien?: string }>(lista: T[]) {
  const m = new Map<string, T[]>()
  for (const x of lista) m.set(x.quien ?? "", [...(m.get(x.quien ?? "") ?? []), x])
  return [...m].map(([quien, cosas]) => ({ quien, cosas }))
}
export const esGrupo = (items: Linea[]) => items.some((l) => l.quien)
export const SIN_PERSONA = "Sin persona"
const textoItems = (items: Linea[], sep: string) => esGrupo(items)
  ? porPersona(items).map((g) => `${g.quien || SIN_PERSONA}: ${g.cosas.map(textoLinea).join(", ")}`).join("; ")
  : items.map(textoLinea).join(sep)
/** Piezas pendientes que llevan un cambio, juntas las que son iguales. */
export function conCambios(pedidos: Pedido[]) {
  const m = new Map<string, { nombre: string; nota: string; n: number }>()
  for (const o of pedidos) if (o.st === "p") for (const x of piezas(o)) if (x.nota && !x.hecho) {
    const nombre = nombrePieza(x), k = `${nombre}|${x.nota.toLowerCase()}`, y = m.get(k)
    if (y) y.n += x.cantidad
    else m.set(k, { nombre, nota: x.nota, n: x.cantidad })
  }
  return [...m.values()]
}

export const sumaLineas = (items: Linea[], a: Ajustes) => items.reduce((s, l) => s + precioDe(l.p, a) * l.n, 0)

/** Al entregar se congela el total, para que cambiar precios despues no altere la venta. */
export function totalDe(o: Pick<Pedido, "items" | "st" | "total" | "tipo" | "envio">, a: Ajustes) {
  if (o.st === "e" && o.total != null) return o.total
  return sumaLineas(o.items, a) + (o.tipo === "d" ? o.envio : 0)
}

const queda = (c: Conteo | undefined, usado: number) => (c ? Math.max(0, c.v - (usado - c.u)) : 0)

export function calcula(pedidos: Pedido[], ex: Existencias, receta: Receta) {
  const c = {
    total: {} as Partial<Record<Tipo, number>>, falta: {} as Partial<Record<Tipo, number>>,
    frutas: {} as Record<string, number>, otros: {} as Record<string, number>,
    placasFaltan: 0, placasUsadas: 0, sushisPorEntregar: 0, sushisEntregados: 0, porHacer: 0, hechos: 0,
  }
  for (const o of pedidos) {
    const vivo = o.st !== "c"
    for (const x of piezas(o)) {
      if (!x.rollo) {
        if (vivo && !x.hecho) c.otros[x.producto.nombre] = (c.otros[x.producto.nombre] ?? 0) + x.cantidad
        continue
      }
      const placa = x.rollo.reduce((s, [t, n]) => s + (CON_PLACA.includes(t) ? n : 0), 0)
      if (x.hecho) c.placasUsadas += placa
      else if (vivo) c.placasFaltan += placa
      if (!vivo) continue
      if (o.st === "e") c.sushisEntregados++
      else c.sushisPorEntregar++
      if (x.hecho) c.hechos++
      else c.porHacer++
      for (const [t, n] of x.rollo) {
        c.total[t] = (c.total[t] ?? 0) + n
        if (x.hecho) continue
        c.falta[t] = (c.falta[t] ?? 0) + n
        if (t === "F") { const f = x.fruta || "Sin elegir"; c.frutas[f] = (c.frutas[f] ?? 0) + n }
      }
    }
  }
  const placasListas = queda(ex.placas, c.placasUsadas)
  const salsaAlcanza = queda(ex.salsa, c.sushisEntregados)
  const rinde = receta.rinde > 0 ? receta.rinde : RECETA.rinde
  return {
    ...c, placasListas, salsaAlcanza, rinde,
    placasPorHacer: Math.ceil(Math.max(0, c.placasFaltan - placasListas)),
    // Se redondea hacia arriba a media tanda
    tandas: Math.ceil((Math.max(0, c.sushisPorEntregar - salsaAlcanza) / rinde) * 2) / 2,
  }
}
export type Cuentas = ReturnType<typeof calcula>

// ---- formato y fechas ----
export const numero = (v: unknown) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : 0 }
export const pesos = (n: number) => "$" + (Math.round(n * 100) / 100).toLocaleString("es-MX", { maximumFractionDigits: 2 })
export const pesosEnteros = (n: number) => pesos(Math.round(n))
export function medios(n: number) { n = Math.round(n * 2) / 2; const e = Math.floor(n); return n % 1 ? (e || "") + "½" : String(e) }
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const fecha = (s: string, n = 0) => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c + n) }
export const mueveDia = (s: string, n: number) => iso(fecha(s, n))
export const diaLargo = (s: string) => fecha(s).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })
export function hora12(h: string) { if (!h) return "Sin hora"; const [a, b] = h.split(":").map(Number); return `${a % 12 || 12}:${String(b).padStart(2, "0")} ${a < 12 ? "am" : "pm"}` }
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
/** Las entregas de madrugada (antes de las 5) son del final de la noche, no del principio del dia. */
export const minutos = (h: string) => { if (!h) return Infinity; const [a, b] = h.split(":").map(Number); return (a < 5 ? a + 24 : a) * 60 + b }
export const porHora = (a: Pedido, b: Pedido) => { const x = minutos(a.hora), y = minutos(b.hora); return x === y ? a.creado - b.creado : x - y }

export function avisoHora(o: Pedido, ahora: number) {
  if (o.st !== "p" || !o.hora) return null
  const min = Math.round((fecha(o.dia).getTime() - ahora) / 60000 + minutos(o.hora))
  const largo = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`)
  if (min < 0) return { tarde: true, texto: -min > 1440 ? "Atrasado" : `Atrasado ${largo(-min)}` }
  return min <= 30 ? { tarde: false, texto: min ? `En ${largo(min)}` : "Sale ya" } : null
}
/** Sushis que faltan por hacer, agrupados por hora de entrega. */
export function cargaPorHora(pedidos: Pedido[]) {
  const m = new Map<number, number>()
  for (const o of pedidos) if (o.st === "p") {
    const n = piezas(o).filter((x) => x.rollo && !x.hecho).length, h = Math.floor(minutos(o.hora) / 60)
    if (n) m.set(h, (m.get(h) ?? 0) + n)
  }
  return [...m].sort((a, b) => (a[0] === b[0] ? 0 : a[0] - b[0])).map(([h, n]) => ({ hora: h === Infinity ? "Sin hora" : `${h % 12 || 12} ${h % 24 < 12 ? "am" : "pm"}`, n }))
}
export const ligaMapa = (dir: string) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(dir)
export function ligaWhatsApp(o: Pedido, a: Ajustes, completo: boolean) {
  const d = o.tel.replace(/\D/g, "")
  if (d.length < 10) return null
  const total = o.pago ? "Ya está pagado, gracias." : `Total a pagar: ${pesos(totalDe(o, a))}.`
  const lista = textoItems(o.items, ", ")
  const texto = completo
    ? `Hola ${o.nombre}, tu pedido de La Casa del Sushi ya está listo. ${o.tipo === "d" ? "En un momento sale a tu domicilio." : "Ya puedes pasar por él."} ${total}`
    : `Hola ${o.nombre}, confirmamos tu pedido de La Casa del Sushi: ${lista}. ${o.tipo === "d" ? "Entrega a domicilio" : "Para recoger"} el ${diaLargo(o.dia)}${o.hora ? ` a las ${hora12(o.hora)}` : ""}. ${total}`
  return `https://wa.me/${d.length === 10 ? "52" + d : d}?text=${encodeURIComponent(texto)}`
}

export function corte(pedidos: Pedido[], a: Ajustes) {
  const vivos = pedidos.filter((o) => o.st !== "c")
  const suma = (l: Pedido[]) => l.reduce((s, o) => s + totalDe(o, a), 0)
  const vendidos = new Map<string, number>()
  for (const o of vivos) for (const l of o.items) vendidos.set(l.p, (vendidos.get(l.p) ?? 0) + l.n)
  return {
    pedidos: vivos.length, venta: suma(vivos), efectivo: suma(vivos.filter((o) => o.pago === "efectivo")), transferencia: suma(vivos.filter((o) => o.pago === "transferencia")),
    porCobrar: suma(vivos.filter((o) => !o.pago)), envios: vivos.reduce((s, o) => s + (o.tipo === "d" ? o.envio : 0), 0),
    vendidos: [...vendidos].map(([id, n]) => ({ nombre: POR_ID[id]?.nombre ?? id, n })).sort((x, y) => y.n - x.n),
  }
}
export function csv(pedidos: Pedido[], a: Ajustes) {
  // El apostrofo evita que Excel tome como formula un texto que empieza con = + - @
  const celda = (v: string | number) => { const s = String(v); return `"${(typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"` }
  const est = { p: "Pendiente", e: "Entregado", c: "Cancelado" }
  const filas = [...pedidos].sort(porHora).map((o) => [o.dia, hora12(o.hora), o.nombre, o.tel, o.tipo === "d" ? "Domicilio" : "Recoge", o.dir, textoItems(o.items, "; "), o.tipo === "d" ? o.envio : 0, totalDe(o, a), o.pago || "Falta pagar", est[o.st], o.nota])
  return "\ufeff" + [["Día", "Hora", "Cliente", "Teléfono", "Entrega", "Dirección", "Productos", "Envío", "Total", "Pago", "Estado", "Nota"], ...filas].map((f) => f.map(celda).join(",")).join("\r\n")
}

/** Hoy si ya hay pedidos, si no el siguiente dia con pedidos; de noche y sin nada, manana. */
export function diaInicial(pedidos: Pedido[], ahora = new Date()) {
  const d = new Date(ahora)
  if (d.getHours() < 5) d.setDate(d.getDate() - 1)
  const hoy = iso(d)
  if (pedidos.some((o) => o.dia === hoy)) return hoy
  const sig = pedidos.filter((o) => o.dia > hoy && o.st !== "c").map((o) => o.dia).sort()[0]
  return sig ?? (ahora.getHours() >= 18 ? mueveDia(hoy, 1) : hoy)
}

export function resumenTexto(dia: string, pedidos: Pedido[], c: Cuentas) {
  const pen = pedidos.filter((o) => o.st === "p").sort(porHora)
  const frutas = Object.entries(c.frutas).map(([k, v]) => `${medios(v)} ${k.toLowerCase()}`).join(", ")
  return [
    `FALTA HACER, ${diaLargo(dia)}`,
    ...(Object.keys(TIPOS) as Tipo[]).filter((t) => c.falta[t]).map((t) => `${TIPOS[t]}: ${medios(c.falta[t]!)}${t === "F" ? ` (${frutas})` : ""}`),
    ...Object.entries(c.otros).map(([k, v]) => `${k}: ${v}`),
    `Placas por hacer: ${c.placasPorHacer}`, `Tandas de salsa por hacer: ${medios(c.tandas)}`, "", "PEDIDOS",
    ...pen.map((o) => `${hora12(o.hora)} ${o.nombre}: ${porPersona(piezas(o).filter((x) => !x.hecho)).map((g) => (g.quien ? `\n   ${g.quien}: ` : "") + g.cosas.map((x) => conCantidad(x) + (x.nota ? ` [${x.nota}]` : "")).join(", ")).join("") || "listo"}${o.nota ? ` | Nota: ${o.nota}` : ""}`),
  ].join("\n")
}

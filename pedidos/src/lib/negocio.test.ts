import { describe, expect, it } from "vitest"
import { AJUSTES, avisoHora, calcula, cargaPorHora, conCambios, conProteina, corte, csv, guarniciones, leFalta, ligaWhatsApp, porBase, porHora, resumenTexto, diaInicial, medios, piezas, RECETA, totalDe, type Pedido } from "./negocio"

const pedido = (p: Partial<Pedido>, ids: string[]): Pedido => ({
  id: "x", nombre: "Ana", dia: "2026-12-31", hora: "", tipo: "r", dir: "", tel: "", envio: 0, nota: "", pago: "", st: "p", total: null, creado: 0, hechos: [],
  items: ids.map((id, i) => ({ id: "l" + i, p: id, n: 1, f: "Fresa" })), ...p,
})

describe("cuentas", () => {
  it("desglosa charola y combinados, y cuenta placas de Philadelphia y Frutas", () => {
    const c = calcula([pedido({}, ["phi", "emp"]), pedido({}, ["charola", "phi-fru"]), pedido({}, ["cal-phi", "cal-phi", "yak"])], {}, RECETA)
    expect(c.falta).toEqual({ P: 3.5, E: 2, C: 2, F: 1.5 })
    expect(c.placasPorHacer).toBe(5)
    expect(c.porHacer).toBe(9)
    expect(c.otros).toEqual({ Yakimeshi: 1 })
    expect(c.tandas).toBe(0.5)
  })
  it("descuenta la pieza hecha y la placa que uso", () => {
    const c = calcula([pedido({ hechos: ["l0-0-0"] }, ["phi", "emp", "fru"])], { placas: { v: 2, u: 0 } }, RECETA)
    expect(c.falta).toEqual({ E: 1, F: 1 })
    expect(c.placasListas).toBe(1)
    expect(c.placasPorHacer).toBe(0)
  })
  it("la salsa baja al entregar, no al hacer", () => {
    const ex = { salsa: { v: 25, u: 0 } }
    expect(calcula([pedido({ hechos: ["l0-0-0"] }, ["cal"])], ex, RECETA).salsaAlcanza).toBe(25)
    const c = calcula([pedido({ st: "e" }, ["cal"])], ex, RECETA)
    expect(c.salsaAlcanza).toBe(24)
    expect(c.sushisPorEntregar).toBe(0)
  })
  it("26 sushis piden tanda y media", () => {
    expect(calcula([pedido({ items: [{ id: "a", p: "cal", n: 26, f: "" }] }, [])], {}, RECETA).tandas).toBe(1.5)
  })
  it("un cancelado no cuenta", () => {
    const c = calcula([pedido({ st: "c" }, ["charola"])], {}, RECETA)
    expect([c.porHacer, c.placasPorHacer, c.tandas]).toEqual([0, 0, 0])
  })
  it("avisa atrasos y la madrugada va al final de la noche", () => {
    const t = new Date(2026, 11, 31, 20, 0).getTime()
    expect(avisoHora(pedido({ hora: "19:45" }, []), t)).toEqual({ tarde: true, texto: "Atrasado 15 min" })
    expect(avisoHora(pedido({ hora: "20:20" }, []), t)).toEqual({ tarde: false, texto: "En 20 min" })
    expect(avisoHora(pedido({ hora: "00:30" }, []), t)).toBeNull()
    const l = [pedido({ hora: "00:30" }, ["cal"]), pedido({ hora: "19:00" }, ["charola"]), pedido({}, ["cal"])]
    expect([...l].sort(porHora).map((o) => o.hora)).toEqual(["19:00", "00:30", ""])
    expect(cargaPorHora(l)).toEqual([{ hora: "7 pm", n: 4 }, { hora: "12 am", n: 1 }, { hora: "Sin hora", n: 1 }])
  })
  it("corte, csv y WhatsApp", () => {
    const l = [pedido({ pago: "efectivo", st: "e", total: 110 }, ["cal"]), pedido({ nombre: "=1+1", tel: "33 1234 5678" }, ["charola"]), pedido({ st: "c" }, ["phi"])]
    expect(corte(l, AJUSTES)).toMatchObject({ pedidos: 2, venta: 600, efectivo: 110, transferencia: 0, porCobrar: 490 })
    expect(csv(l, AJUSTES)).toContain('"\'=1+1"')
    expect(ligaWhatsApp(l[1], AJUSTES, true)).toContain("wa.me/523312345678?text=")
    expect(ligaWhatsApp(l[0], AJUSTES, true)).toBeNull()
  })
  it("notas por articulo", () => {
    const con = (nota: string, hechos: string[] = []) => pedido({ hechos, tel: "3312345678", items: [{ id: "a", p: "cal", n: 2, f: "", nota }, { id: "b", p: "phi", n: 1, f: "" }] }, [])
    expect(conCambios([con("Surimi"), con("surimi ", ["a-0-0"])])).toEqual([{ nombre: "California", nota: "Surimi", n: 3 }])
    expect(decodeURIComponent(ligaWhatsApp(con("Pollo"), AJUSTES, false)!)).toContain("2 California (Pollo), 1 Philadelphia.")
    expect(csv([con("Pollo")], AJUSTES)).toContain("2 California (Pollo); 1 Philadelphia")
  })
  it("pedido de grupo", () => {
    const o = pedido({ nombre: "Empresa", tel: "3312345678", items: [{ id: "a", p: "cal", n: 1, f: "", quien: "Luis" }, { id: "b", p: "phi", n: 1, f: "", quien: "Ana", nota: "Pollo" }, { id: "c", p: "yak", n: 1, f: "", quien: "Luis" }] }, [])
    expect(calcula([o], {}, RECETA).falta).toEqual({ C: 1, P: 1 })
    expect(decodeURIComponent(ligaWhatsApp(o, AJUSTES, false)!)).toContain("Luis: 1 California, 1 Yakimeshi; Ana: 1 Philadelphia (Pollo).")
    expect(resumenTexto("2026-12-31", [o], calcula([o], {}, RECETA))).toContain("Empresa: \n   Luis: California, Yakimeshi\n   Ana: Philadelphia [Pollo]")
  })
  it("los rollitos van juntos en un renglon", () => {
    const o = (n: number, hechos: string[] = []) => pedido({ hechos, items: [{ id: "a", p: "pri", n, f: "" }, { id: "b", p: "cal", n: 2, f: "" }] }, [])
    expect(piezas(o(6)).map((x) => x.cantidad)).toEqual([12, 1, 1])
    expect(calcula([o(6)], {}, RECETA).otros).toEqual({ "Primavera sencillo": 12 })
    expect(calcula([o(6, ["a-x6"])], {}, RECETA).otros).toEqual({})
    expect(calcula([o(8, ["a-x6"])], {}, RECETA).otros).toEqual({ "Primavera sencillo": 16 })
    expect(resumenTexto("2026-12-31", [o(6)], calcula([o(6)], {}, RECETA))).toContain("12 Primavera sencillo, California, California")
    expect(totalDe(o(6), AJUSTES)).toBe(6 * 35 + 220)
    expect(csv([o(6)], AJUSTES)).toContain("6 órdenes de Primavera sencillo (12 piezas); 2 California")
  })
  it("base y proteina", () => {
    const l = (p: string, x = {}) => ({ id: p, p, n: 1, f: "", ...x })
    const r = porBase([
      pedido({ items: [l("cal"), l("emp", { nota: "Sin alga, zanahoria" }), l("charola", { nota: "Pollo" }), l("cal-emp")] }, []),
      pedido({ items: [l("charola", { prot: { 0: "camaron+surimi", 1: "camaron+surimi", 2: "camaron", 3: "camaron" } }), l("cal-phi", { prot: { 0: "surimi+camaron" } }), l("gohan", { nota: "Pollo" })] }, []),
      pedido({ st: "c" }, ["charola"]),
    ])
    expect(r.bases).toEqual({ fuera: { camaron: 2, surimi: 1, pollo: 1 }, dentro: { camaron: 3.5, surimi: 0.5, pollo: 3 }, sin: { camaron: 1, surimi: 0, pollo: 0 } })
    expect(r.gohan).toEqual({ camaron: 0, surimi: 0, pollo: 1 })
    expect(porBase([pedido({ items: [l("charola", { nota: "solo el California con surimi" })] }, [])]).bases.dentro.camaron).toBe(3)
    expect(porBase([pedido({ nombre: "Eva", nota: "Medio california surimi" }, ["charola"])]).revisar).toEqual(["Eva"])
    const c = conProteina(l("charola", { nota: "Surimi, Sin pepino" }), 2, "camaron")
    expect(c).toMatchObject({ nota: "Sin pepino", prot: { 0: "surimi", 1: "surimi", 2: "camaron", 3: "surimi" } })
    expect(conProteina(l("cal", { nota: "Surimi" }), 0, "camaron")).toEqual({ id: "cal", p: "cal", n: 1, f: "", nota: "" })
    expect(decodeURIComponent(ligaWhatsApp(pedido({ tel: "3312345678", items: [c] }, []), AJUSTES, false)!)).toContain("1 Charola surtida (California surimi, Empanizado surimi, Frutas surimi, Sin pepino)")
  })
  it("guarnicion por pedido y por persona", () => {
    expect(guarniciones(pedido({ hechos: ["guarnicion"] }, ["cal"]))).toEqual([{ quien: "", clave: "guarnicion", hecho: true }])
    const g = pedido({ hechos: ["guarnicion:Ana"], items: [{ id: "a", p: "cal", n: 1, f: "", quien: "Luis" }, { id: "b", p: "phi", n: 1, f: "", quien: "Ana" }, { id: "c", p: "phi", n: 1, f: "", quien: "Luis" }] }, [])
    expect(guarniciones(g).map((x) => [x.quien, x.hecho])).toEqual([["Luis", false], ["Ana", true]])
  })
  it("filtra pedidos por lo que les falta", () => {
    const o = pedido({ hechos: ["l0-x1", "guarnicion"] }, ["pri", "gohan", "charola"])
    expect(["pri", "gohan", "yak", "C", "M", "guarnicion"].map((q) => leFalta(o, q))).toEqual([false, true, false, true, false, false])
    expect(leFalta(pedido({}, ["pri"]), "pri")).toBe(true)
  })
  it("totales, piezas y dia inicial", () => {
    expect(totalDe(pedido({ tipo: "d", envio: 30 }, ["charola"]), AJUSTES)).toBe(520)
    expect(piezas(pedido({}, ["charola"]))).toHaveLength(4)
    expect(medios(0.5) + medios(3.5) + medios(0)).toBe("½3½0")
    expect(diaInicial([], new Date(2026, 11, 30, 20))).toBe("2026-12-31")
    expect(diaInicial([pedido({}, [])], new Date(2027, 0, 1, 1))).toBe("2026-12-31")
  })
  it("cuenta las bolas como sushi, sin meterlas a la salsa", () => {
    const o = { id: "z", nombre: "Z", dia: "2026-12-31", hora: "19:00", tipo: "r", dir: "", tel: "", envio: 0, nota: "", pago: "", st: "p", total: null, creado: 1, hechos: ["g-0-0", "c-0-1"],
      items: [{ id: "g", p: "gohan", n: 2, f: "" }, { id: "c", p: "charola", n: 1, f: "Mixto" }, { id: "r", p: "pri", n: 3, f: "" }] } as Pedido
    const c = calcula([o], {}, RECETA)
    expect([c.hechos, c.porHacer, c.sushisPorEntregar]).toEqual([2, 4, 4])
    expect(cargaPorHora([o])).toEqual([{ hora: "7 pm", n: 4 }])
    const e = calcula([{ ...o, st: "e" }, { ...o, st: "c" }], {}, RECETA)
    expect([e.hechos, e.porHacer]).toEqual([6, 0])
  })
})

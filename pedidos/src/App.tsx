import { ChefHat, ClipboardList, Plus, Tag, Wallet } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Cocina } from "@/components/Cocina"
import { Corte } from "@/components/Corte"
import { Encabezado } from "@/components/Encabezado"
import { Formulario } from "@/components/Formulario"
import { Pedidos, type Filtro } from "@/components/Pedidos"
import { Precios } from "@/components/Precios"
import { almacen, enlace, sb, type Datos } from "@/lib/datos"
import { calcula, cargaPorHora, conCambios, diaInicial, guarniciones, nuevoId, porBase, resumenTexto, totalDe, type Ajustes, type Falta, type Pedido } from "@/lib/negocio"
import { borrador, useAhora } from "@/lib/pantalla"
import { useDatos } from "@/lib/useDatos"
import { cn } from "@/lib/utils"

type Vista = "pedidos" | "cocina" | "corte" | "precios"
const NAV: [Vista, string, typeof Tag, string][] = [["pedidos", "Pedidos", ClipboardList, ""], ["cocina", "Por hacer", ChefHat, "lg:hidden"], ["corte", "Corte", Wallet, "max-md:col-start-4"], ["precios", "Precios", Tag, "max-md:col-start-5"]]
const cambiaPedido = (id: string, c: Partial<Pedido>) => (d: Datos): Datos => ({ ...d, pedidos: d.pedidos.map((o) => (o.id === id ? { ...o, ...c } : o)) })

export function App() {
  const { datos, listo, falla, leer, guardar } = useDatos()
  const [dia, setDia] = useState(() => diaInicial([]))
  const [vista, setVista] = useState<Vista>("pedidos")
  const [filtro, setFiltro] = useState<Filtro>("p")
  const [tipo, setTipo] = useState<Falta | null>(null)
  const [busca, setBusca] = useState("")
  const [form, setForm] = useState<{ p: Pedido; nuevo: boolean } | null>(null)
  const [sellados, setSellados] = useState<string[]>([])

  // Al terminar la primera carga se abre en el dia que toca
  useEffect(() => { if (listo) setDia(diaInicial(datos.pedidos)) }, [listo]) // eslint-disable-line

  const ahora = useAhora()
  const { ajustes } = datos
  const delDia = useMemo(() => datos.pedidos.filter((o) => o.dia === dia), [datos.pedidos, dia])
  const c = useMemo(() => calcula(delDia, datos.existencias[dia] ?? {}, ajustes.receta), [delDia, datos.existencias, dia, ajustes.receta])
  const guars = delDia.filter((o) => o.st !== "c").flatMap(guarniciones)
  const guar = { faltan: guars.filter((g) => !g.hecho).length, son: guars.length }
  const vivos = delDia.filter((o) => o.st !== "c")
  const suma = (l: Pedido[]) => l.reduce((s, o) => s + totalDe(o, ajustes), 0)

  const irA = (d: string) => { setDia(d); setTipo(null) }
  const ver = (v: Vista) => { setVista(v); scrollTo({ top: 0 }) }
  const cambiar = (id: string, x: Partial<Pedido>) => guardar(cambiaPedido(id, x), () => almacen.cambiar(id, x))
  const nuevo = () => {
    const b = borrador.leer<Pedido>()
    if (b?.items) { setForm({ nuevo: true, p: { ...b, creado: Date.now() } }); toast("Recuperé el pedido que dejaste a medias"); return }
    setForm({ nuevo: true, p: { id: nuevoId(), nombre: "", dia, hora: "", tipo: "d", dir: "", tel: "", envio: 0, nota: "", pago: "", items: [], st: "p", total: null, creado: Date.now(), hechos: [] } })
  }

  async function guardarPedido(p: Pedido) {
    const esNuevo = form!.nuevo
    const { nombre, dia, hora, tipo, dir, tel, envio, nota, pago, items } = p
    const x = { nombre, dia, hora, tipo, dir, tel, envio, nota, pago, items }
    const ok = esNuevo
      ? await guardar((d) => ({ ...d, pedidos: [...d.pedidos.filter((o) => o.id !== p.id), p] }), () => almacen.crear(p), true)
      : await guardar(cambiaPedido(p.id, x), () => almacen.cambiar(p.id, x), true)
    if (ok) { irA(dia); setFiltro("p"); setBusca(""); toast.success("Pedido guardado") }
    return ok
  }
  function entregar(o: Pedido) {
    setSellados((s) => [...s, o.id])
    setTimeout(() => setSellados((s) => s.filter((x) => x !== o.id)), 1200)
    void cambiar(o.id, { st: "e", total: totalDe(o, ajustes) }).then((ok) => {
      if (ok) toast.success(`Entregado: ${o.nombre}`, { action: { label: "Deshacer", onClick: () => void cambiar(o.id, { st: "p", total: null }) }, duration: 7000 })
      else setSellados((s) => s.filter((x) => x !== o.id))
    })
  }
  function marcar(o: Pedido, clave: string, si: boolean) {
    void guardar((d) => ({ ...d, pedidos: d.pedidos.map((x) => (x.id === o.id ? { ...x, hechos: x.hechos.filter((h) => h !== clave).concat(si ? [clave] : []) } : x)) }), () => almacen.marcar(o.id, clave, si))
  }
  function contar(que: "placas" | "salsa", paso: number) {
    const n = que === "placas" ? { v: Math.max(0, c.placasListas + paso), u: c.placasUsadas } : { v: Math.max(0, c.salsaAlcanza + paso), u: c.sushisEntregados }
    void guardar((d) => ({ ...d, existencias: { ...d.existencias, [dia]: { ...d.existencias[dia], [que]: n } } }), () => almacen.contar(dia, que, n))
  }
  function ajustar(f: (a: Ajustes) => Ajustes) {
    const a = f(ajustes)
    void guardar((d) => ({ ...d, ajustes: a }), () => almacen.ajustar(a))
  }
  async function compartir() {
    try { await navigator.clipboard.writeText(enlace); toast.success("Enlace copiado. Mándalo solo a quien esté en la cocina.") }
    catch { toast.error("Este navegador no dejó copiar") }
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(resumenTexto(dia, delDia, c)); toast.success("Lista copiada, ya la puedes pegar en WhatsApp") }
    catch { toast.error("Este navegador no dejó copiar") }
  }

  return (
    <div className="pb-28">
      <Encabezado dia={dia} irA={irA} nuevo={nuevo} listo={listo} compartir={sb ? compartir : undefined} porEntregar={vivos.filter((o) => o.st === "p").length} entregados={vivos.filter((o) => o.st === "e").length} venta={suma(vivos)} porCobrar={suma(vivos.filter((o) => !o.pago))} hechos={c.hechos} sushis={c.hechos + c.porHacer} />
      {falla && <div role="alert" className="flex flex-wrap items-center gap-3 bg-rosa px-4 py-2.5 md:px-9">{listo ? "Sin conexión: lo que ves puede estar atrasado." : "No se pudieron cargar los pedidos."}<Button size="sm" variant="outline" onClick={() => void leer()}>Intentar otra vez</Button></div>}
      <main className="mx-auto max-w-[1240px] px-4 py-6 md:px-9">
        {vista === "precios" ? <Precios ajustes={ajustes} cambiar={ajustar} listo={listo} /> : vista === "corte" ? <Corte dia={dia} pedidos={delDia} ajustes={ajustes} /> : (
          <div className="grid gap-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className={cn("min-w-0", vista !== "cocina" && "max-lg:hidden")}>
              <Cocina c={c} base={porBase(delDia)} guar={guar} cambios={conCambios(delDia)} carga={cargaPorHora(delDia)} receta={ajustes.receta} tipo={tipo} listo={listo} copiar={copiar} contar={contar}
                elegir={(t) => { const n = tipo === t ? null : t; setTipo(n); setFiltro("p"); if (n && innerWidth < 1024) ver("pedidos") }} />
            </div>
            <div className={cn("min-w-0", vista !== "pedidos" && "max-lg:hidden")}>
              <Pedidos pedidos={delDia} ajustes={ajustes} sellados={sellados} ahora={ahora} listo={listo} filtro={filtro} setFiltro={setFiltro} busca={busca} setBusca={setBusca} tipo={tipo} quitarTipo={() => setTipo(null)}
                marcar={marcar} entregar={entregar} pagar={(o, pago) => void cambiar(o.id, { pago })} editar={(p) => setForm({ p, nuevo: false })} regresar={(o) => void cambiar(o.id, { st: "p", total: null })}
                borrar={(o) => void guardar((d) => ({ ...d, pedidos: d.pedidos.filter((x) => x.id !== o.id) }), () => almacen.borrar(o.id))} />
            </div>
          </div>
        )}
      </main>
      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 gap-1 border-t bg-card px-2 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] md:flex md:justify-center">
        {NAV.map(([v, t, Icono, extra]) => {
          const aqui = vista === v
          return (
            <button key={v} aria-current={aqui ? "page" : undefined} onClick={() => ver(v)} className={cn("relative flex min-h-12 flex-col items-center justify-center rounded-xl text-[13px] font-bold md:min-w-40 md:flex-row md:gap-2 md:text-base", extra)}>
              {aqui && <motion.span layoutId="nav" className="absolute inset-0 rounded-xl bg-muted" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <Icono className="relative size-5" /><span className="relative">{t}</span>
            </button>
          )
        })}
        <motion.button whileTap={{ scale: 0.88, rotate: 90 }} aria-label="Nuevo pedido" disabled={!listo} onClick={nuevo} className="absolute bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 -ml-8 grid size-16 place-items-center rounded-full border-4 border-background bg-primary text-primary-foreground disabled:opacity-60 md:hidden"><Plus className="size-8" /></motion.button>
      </nav>
      {form && <Formulario key={form.p.id} inicial={form.p} esNuevo={form.nuevo} anteriores={datos.pedidos} ajustes={ajustes} cerrar={() => setForm(null)} guardar={guardarPedido} cancelar={(p) => { setForm(null); void cambiar(p.id, { st: "c" }).then((ok) => ok && toast("Pedido cancelado")) }} />}
    </div>
  )
}

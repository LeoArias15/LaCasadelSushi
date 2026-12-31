import { Search, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { piezas, porHora, TIPOS, type Ajustes, type Estado, type Pedido, type Tipo } from "@/lib/negocio"
import { Rollo, Titulo } from "./Rollo"
import { Tarjeta, type Acciones } from "./Tarjeta"

export type Filtro = Estado | "t"
interface Props extends Acciones {
  pedidos: Pedido[]; ajustes: Ajustes; sellados: string[]; ahora: number; listo: boolean
  filtro: Filtro; setFiltro: (f: Filtro) => void; busca: string; setBusca: (s: string) => void; tipo: Tipo | null; quitarTipo: () => void
}

export function Pedidos({ pedidos, ajustes, sellados, filtro, setFiltro, busca, setBusca, tipo, quitarTipo, listo, ahora, ...acciones }: Props) {
  const cuantos = (e: Estado) => pedidos.filter((o) => o.st === e).length
  const filtros: [Filtro, string, number][] = [["p", "Por entregar", cuantos("p")], ["e", "Entregados", cuantos("e")], ["t", "Todos", cuantos("p") + cuantos("e")]]
  if (cuantos("c")) filtros.push(["c", "Cancelados", cuantos("c")])
  const q = busca.trim().toLowerCase()
  const lista = pedidos.filter((o) => {
    if (q && ![o.nombre, ...o.items.map((l) => l.quien ?? "")].some((n) => n.toLowerCase().includes(q))) return false
    if (sellados.includes(o.id)) return true
    if (filtro === "t" ? o.st === "c" : o.st !== filtro) return false
    return !tipo || piezas(o).some((x) => !x.hecho && x.rollo?.some(([t]) => t === tipo))
  }).sort(porHora)
  return (
    <section aria-label="Pedidos">
      <Titulo kanji="注文">Pedidos</Titulo>
      <div className="-mx-1 my-2 flex gap-1.5 overflow-x-auto p-1">
        {filtros.map(([k, n, c]) => (
          <button key={k} aria-pressed={filtro === k} onClick={() => setFiltro(k)} className="relative min-h-11 shrink-0 rounded-full border px-4 font-bold aria-pressed:border-marca aria-pressed:text-marca-texto">
            {filtro === k && <motion.span layoutId="filtro" className="absolute inset-0 rounded-full bg-marca" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
            <span className="relative">{n} {c}</span>
          </button>
        ))}
        {tipo && <Button variant="outline" className="rounded-full" onClick={quitarTipo}>Falta {TIPOS[tipo]} <X /></Button>}
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground" />
        <Input type="search" className="pl-10" placeholder="Buscar por nombre" aria-label="Buscar por nombre" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        {lista.map((o, i) => <Tarjeta key={o.id} o={o} orden={i} ahora={ahora} ajustes={ajustes} sellado={sellados.includes(o.id)} {...acciones} />)}
      </AnimatePresence>
      {listo && !lista.length && (
        <div className="mt-3 rounded-2xl border-2 border-dashed px-4 py-9 text-center">
          <Rollo tipo="P" className="mx-auto w-20" />
          <h3 className="mt-2 text-lg font-bold">{pedidos.length ? "Nada en esta lista" : "Sin pedidos este día"}</h3>
          <p className="text-muted-foreground">{pedidos.length ? "Cambia el filtro o la búsqueda." : "Captura el primero con el botón rojo."}</p>
        </div>
      )}
    </section>
  )
}

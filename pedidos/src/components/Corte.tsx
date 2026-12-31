import { Download } from "lucide-react"
import { motion } from "motion/react"
import { NumberTicker } from "@/components/magicui/number-ticker"
import { Button } from "@/components/ui/button"
import { corte, csv, diaLargo, pesos, pesosEnteros, type Ajustes, type Pedido } from "@/lib/negocio"
import { Titulo } from "./Rollo"

export function Corte({ dia, pedidos, ajustes }: { dia: string; pedidos: Pedido[]; ajustes: Ajustes }) {
  const c = corte(pedidos, ajustes)
  const partes: [string, number, string][] = [["Efectivo", c.efectivo, "bg-aguacate"], ["Transferencia", c.transferencia, "bg-marca"], ["Falta cobrar", c.porCobrar, "bg-primary"]]
  const mas = c.vendidos[0]?.n ?? 1
  function descargar() {
    const u = URL.createObjectURL(new Blob([csv(pedidos, ajustes)], { type: "text/csv;charset=utf-8" }))
    const a = Object.assign(document.createElement("a"), { href: u, download: `pedidos-${dia}.csv` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(u), 1000)
  }
  return (
    <section aria-label="Corte del día" className="mx-auto w-full max-w-3xl">
      <div className="flex items-center gap-2"><Titulo kanji="会計">Corte del día</Titulo><Button variant="outline" onClick={descargar} disabled={!pedidos.length}><Download /> Excel</Button></div>
      <p className="mt-2 text-muted-foreground first-letter:uppercase">{diaLargo(dia)}, {c.pedidos} {c.pedidos === 1 ? "pedido" : "pedidos"}</p>
      <NumberTicker value={c.venta} formato={pesosEnteros} className="mt-3 font-brocha text-6xl leading-none" />
      <p>venta total{c.envios > 0 && `, incluye ${pesos(c.envios)} de envíos`}</p>
      <div className="mt-6 grid gap-4">
        {partes.map(([t, v, color]) => (
          <div key={t}>
            <div className="flex justify-between text-lg"><span>{t}</span><b className="tabular-nums">{pesos(v)}</b></div>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-muted"><motion.div className={"h-full origin-left rounded-full " + color} initial={{ scaleX: 0 }} animate={{ scaleX: c.venta ? v / c.venta : 0 }} transition={{ type: "spring", stiffness: 90, damping: 20 }} /></div>
          </div>
        ))}
      </div>
      <h3 className="mt-9 mb-3 font-brocha text-2xl">Lo más pedido</h3>
      {!c.vendidos.length && <p className="text-muted-foreground">Aparece en cuanto captures pedidos de este día.</p>}
      <ul className="grid gap-2">
        {c.vendidos.map((p, i) => (
          <li key={p.nombre} className="relative flex min-h-11 items-center justify-between overflow-hidden rounded-xl bg-muted/60 px-3.5">
            <motion.span aria-hidden="true" className="absolute inset-0 origin-left bg-rosa" initial={{ scaleX: 0 }} animate={{ scaleX: p.n / mas }} transition={{ delay: i * 0.05, type: "spring", stiffness: 90, damping: 20 }} />
            <span className="relative font-bold">{p.nombre}</span><b className="relative text-lg">{p.n}</b>
          </li>
        ))}
      </ul>
    </section>
  )
}

import { ChevronLeft, ChevronRight, Share2, Moon, Plus, Sun } from "lucide-react"
import { motion } from "motion/react"
import { useState } from "react"
import { NumberTicker } from "@/components/magicui/number-ticker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { diaLargo, mueveDia, pesosEnteros } from "@/lib/negocio"

interface Props {
  dia: string; irA: (d: string) => void; nuevo: () => void; listo: boolean; compartir?: () => void
  porEntregar: number; entregados: number; venta: number; porCobrar: number; hechos: number; sushis: number
}
const enNegro = "border-white/35 bg-transparent text-white shadow-none hover:bg-white/15 hover:text-white dark:border-white/35 dark:bg-transparent"

export function Encabezado({ dia, irA, nuevo, listo, compartir, ...n }: Props) {
  const [tema, setTema] = useState(document.documentElement.dataset.tema)
  const cambiaTema = () => {
    const n = tema === "claro" ? "oscuro" : "claro"
    document.documentElement.dataset.tema = n; setTema(n)
    try { localStorage.setItem("tema", n) } catch { /* bloqueado */ }
  }
  const cifras: [number, string, ((n: number) => string)?][] = [
    [n.porEntregar, "por entregar"], [n.entregados, "entregados"], [n.venta, "venta del día", pesosEnteros], [n.porCobrar, "por cobrar", pesosEnteros],
  ]
  return (
    <header className="bg-tinta text-white">
      <div className="mar">
        <motion.img src="/logo.webp" alt="La Casa del Sushi" className="logo" initial={{ y: "115%", rotate: -25 }} animate={{ y: 0, rotate: 0 }} transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }} />
        <div className="ola ola-1" /><div className="ola ola-2" /><div className="ola ola-3" />
        <div className="relative mx-auto max-w-[1240px] px-4 pt-5 md:px-9 md:pt-8">
          <h1 className="font-brocha text-[clamp(34px,6vw,64px)] leading-none">Pedidos</h1>
          <p className="mt-2 max-w-[9em] leading-tight font-bold first-letter:uppercase sm:max-w-none">{diaLargo(dia)}</p>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1240px] gap-2 px-4 py-3 md:px-9">
        <Button variant="outline" size="icon" className={enNegro} aria-label="Día anterior" onClick={() => irA(mueveDia(dia, -1))}><ChevronLeft /></Button>
        <Input type="date" aria-label="Día de los pedidos" value={dia} onChange={(e) => e.target.value && irA(e.target.value)} className="flex-1 border-white/35 [color-scheme:dark] md:max-w-48 dark:bg-transparent" />
        <Button variant="outline" size="icon" className={enNegro} aria-label="Día siguiente" onClick={() => irA(mueveDia(dia, 1))}><ChevronRight /></Button>
        <Button className="hidden md:inline-flex" onClick={nuevo} disabled={!listo}><Plus className="size-5" /> Nuevo pedido</Button>
        <Button variant="outline" size="icon" className={enNegro + " md:ml-auto"} aria-label={tema === "claro" ? "Usar modo oscuro" : "Usar modo claro"} onClick={cambiaTema}>{tema === "claro" ? <Moon /> : <Sun />}</Button>
        {compartir && <Button variant="outline" size="icon" className={enNegro} aria-label="Copiar enlace para otro celular" onClick={compartir}><Share2 /></Button>}
      </div>
      <dl className="mx-auto grid max-w-[1240px] grid-cols-4 gap-2 border-t border-white/20 px-4 py-3 md:px-9">
        {cifras.map(([v, t, f]) => (
          <div key={t} className="flex flex-col-reverse justify-end">
            <dt className="text-[13px] leading-tight opacity-85">{t}</dt>
            <dd className="font-brocha text-[clamp(17px,3.4vw,28px)] leading-tight"><NumberTicker value={v} formato={f} /></dd>
          </div>
        ))}
      </dl>
      {n.sushis > 0 && (
        <div className="mx-auto max-w-[1240px] px-4 pb-4 md:px-9">
          <p className="flex items-baseline gap-2"><NumberTicker value={n.hechos} className="font-brocha text-4xl leading-none text-aguacate" /> <span className="font-bold">{n.hechos === 1 ? "sushi hecho" : "sushis hechos"} de {n.sushis}</span><span className="ml-auto text-sm opacity-85">{n.hechos < n.sushis ? `${n.sushis - n.hechos === 1 ? "falta" : "faltan"} ${n.sushis - n.hechos}` : "ya están todos"}</span></p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true"><motion.div className="h-full origin-left rounded-full bg-aguacate" initial={false} animate={{ scaleX: n.hechos / n.sushis }} transition={{ type: "spring", stiffness: 120, damping: 20 }} /></div>
        </div>
      )}
    </header>
  )
}

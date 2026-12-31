import { Copy, Minus, MonitorSmartphone, Plus } from "lucide-react"
import { motion } from "motion/react"
import { NumberTicker } from "@/components/magicui/number-ticker"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { usePantallaEncendida } from "@/lib/pantalla"
import { medios, TIPOS, type Cuentas, type Receta, type Tipo } from "@/lib/negocio"
import { Rollo, Titulo } from "./Rollo"

interface Props {
  c: Cuentas; cambios: { nombre: string; nota: string; n: number }[]; carga: { hora: string; n: number }[]; receta: Receta; tipo: Tipo | null; listo: boolean
  elegir: (t: Tipo) => void; copiar: () => void; contar: (que: "placas" | "salsa", paso: number) => void
}

function Contador({ titulo, ayuda, valor, menos, mas, sufijo, listo }: { titulo: string; ayuda?: string; valor: string; menos: () => void; mas: () => void; sufijo: string; listo: boolean }) {
  return (
    <div className="mt-4 flex items-center justify-between gap-3 border-t border-foreground/15 pt-3">
      <div className="leading-tight">{titulo}{ayuda && <span className="block text-sm text-muted-foreground">{ayuda}</span>}</div>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="outline" size="icon" aria-label={`Quitar ${sufijo}`} onClick={menos} disabled={!listo}><Minus /></Button>
        <b className="min-w-10 text-center text-xl tabular-nums">{valor}</b>
        <Button variant="outline" size="icon" aria-label={`Agregar ${sufijo}`} onClick={mas} disabled={!listo}><Plus /></Button>
      </div>
    </div>
  )
}

export function Cocina({ c, cambios, carga, receta, tipo, elegir, copiar, contar, listo }: Props) {
  const tipos = (Object.keys(TIPOS) as Tipo[]).filter((t) => t !== "M" || c.total.M)
  const pantalla = usePantallaEncendida()
  const mayor = Math.max(1, ...carga.map((x) => x.n))
  const otros = Object.entries(c.otros)
  const taza = (n: number) => String(Math.round(n * 100) / 100)
  const tazas = (n: number) => (n * c.tandas === 1 ? "taza" : "tazas")
  const mezcla = [
    [taza(receta.soya * c.tandas), `${tazas(receta.soya)} de soya`], [taza(receta.agua * c.tandas), `${tazas(receta.agua)} de agua`],
    [String(Math.ceil(receta.limones * c.tandas)), "limones"], [String(Math.ceil(receta.chiles * c.tandas)), "chiles verdes"],
  ]
  return (
    <section aria-label="Por hacer">
      <div className="flex items-center gap-2"><Titulo kanji="仕込">Falta hacer</Titulo><Button variant="outline" onClick={copiar}><Copy /> Copiar</Button></div>
      <p className="mt-2 text-muted-foreground">
        {c.porHacer + c.hechos ? `${c.porHacer} ${c.porHacer === 1 ? "sushi" : "sushis"} por hacer, ${c.hechos} ya ${c.hechos === 1 ? "hecho" : "hechos"}. Toca uno para ver de quién es.` : "Aquí se suman solos los rollos de cada pedido."}
      </p>
      <div className="my-4 grid grid-cols-2 gap-2.5">
        {tipos.map((t) => {
          const f = c.falta[t] ?? 0
          return (
            <motion.button key={t} whileTap={{ scale: 0.96 }} onClick={() => elegir(t)} aria-pressed={tipo === t}
              className={cn("rounded-2xl bg-muted p-3 text-left ring-primary aria-pressed:ring-2", !f && "opacity-60")}>
              <span className="flex items-center gap-3">
                {/* Gira cada vez que cambia la cuenta */}
                <motion.span key={f} initial={{ rotate: -200, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 170, damping: 15 }}>
                  <Rollo tipo={t} className="size-13" />
                </motion.span>
                <NumberTicker value={f} formato={medios} className="font-brocha text-4xl leading-none" />
              </span>
              <b className="mt-2 block leading-tight">{TIPOS[t]}</b>
              <small className="block text-[13px] text-muted-foreground">de {medios(c.total[t] ?? 0)} en total</small>
              {t === "F" && f > 0 && <small className="block text-[13px] text-muted-foreground">{Object.entries(c.frutas).map(([k, v]) => `${medios(v)} ${k.toLowerCase()}`).join(", ")}</small>}
            </motion.button>
          )
        })}
      </div>
      {otros.length > 0 && <p><b>También faltan:</b> {otros.map(([k, v]) => `${v} ${k}`).join(", ")}</p>}

      {cambios.length > 0 && (
        <div className="mt-3.5 rounded-2xl border-2 border-primary p-4.5">
          <h3 className="mb-1 text-lg font-bold">Llevan cambio</h3>
          <ul>{cambios.map((x) => <li key={x.nombre + x.nota} className="py-1 wrap-anywhere"><b>{x.n} {x.nombre}:</b> {x.nota}</li>)}</ul>
        </div>
      )}
      {carga.length > 0 && (
        <div className="mt-3.5 rounded-2xl bg-muted p-4.5">
          <h3 className="mb-2 text-lg font-bold">Sushis por hora de entrega</h3>
          {carga.map((x) => (
            <div key={x.hora} className="grid grid-cols-[74px_1fr_32px] items-center gap-2 py-1">
              <span>{x.hora}</span>
              <div className="h-4 overflow-hidden rounded-full bg-background"><motion.div className="h-full origin-left rounded-full bg-primary" initial={{ scaleX: 0 }} animate={{ scaleX: x.n / mayor }} transition={{ type: "spring", stiffness: 110, damping: 20 }} /></div>
              <b className="text-right text-lg">{x.n}</b>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3.5 rounded-2xl bg-rosa p-4.5">
        <h3 className="text-lg font-bold">Placas de Philadelphia</h3>
        <p className="mt-1 flex items-center gap-2.5"><NumberTicker value={c.placasPorHacer} className="font-brocha text-5xl" /> {c.placasPorHacer === 1 ? "placa por hacer" : "placas por hacer"}</p>
        <p className="text-sm">Los rollos que faltan ocupan {medios(c.placasFaltan)}.</p>
        <Contador titulo="Placas listas sin usar" ayuda="Bajan solas al marcar el rollo" valor={medios(c.placasListas)} sufijo="una placa" menos={() => contar("placas", -1)} mas={() => contar("placas", 1)} listo={listo} />
      </div>

      <div className="mt-3.5 rounded-2xl bg-muted p-4.5">
        <h3 className="text-lg font-bold">Salsa</h3>
        <p className="mt-1 flex items-center gap-2.5"><NumberTicker value={c.tandas} formato={medios} className="font-brocha text-5xl" /> {c.tandas > 0 && c.tandas <= 1 ? "tanda por hacer" : "tandas por hacer"}</p>
        <p className="text-sm">Faltan por entregar {c.sushisPorEntregar} sushis; la salsa que tienes alcanza para {Math.floor(c.salsaAlcanza)}.</p>
        {c.sushisPorEntregar > 0 && (
          <div className="mt-3 h-3.5 overflow-hidden rounded-full bg-background" aria-hidden="true">
            <motion.div className="h-full origin-left rounded-full bg-[#7a3b1d]" initial={false} animate={{ scaleX: Math.min(1, c.salsaAlcanza / c.sushisPorEntregar) }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
          </div>
        )}
        {c.tandas > 0 && <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{mezcla.map(([n, t]) => <li key={t} className="text-sm leading-tight"><b className="block text-2xl">{n}</b>{t}</li>)}</ul>}
        <Contador titulo="Salsa hecha, en tandas" ayuda="Baja sola al entregar" valor={String(Math.round((c.salsaAlcanza / c.rinde) * 10) / 10)} sufijo="media tanda" menos={() => contar("salsa", -0.5 * c.rinde)} mas={() => contar("salsa", 0.5 * c.rinde)} listo={listo} />
      </div>
      {pantalla.disponible && <Button variant={pantalla.encendida ? "default" : "outline"} className="mt-3.5 w-full" aria-pressed={pantalla.encendida} onClick={pantalla.alternar}><MonitorSmartphone /> {pantalla.encendida ? "La pantalla no se apagará" : "Mantener pantalla encendida"}</Button>}
    </section>
  )
}

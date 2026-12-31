import { Copy, Minus, MonitorSmartphone, Plus, Tv } from "lucide-react"
import { motion } from "motion/react"
import { NumberTicker } from "@/components/magicui/number-ticker"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { clave, sb } from "@/lib/datos"
import { usePantallaEncendida } from "@/lib/pantalla"
import { BASES, medios, MENU, ordenes, PROTEINAS, TIPOS, type Base, type Cuentas, type Falta, type porBase, type Proteina, type Receta, type Tipo } from "@/lib/negocio"
import { Rollo, Titulo } from "./Rollo"

interface Props {
  c: Cuentas; base: ReturnType<typeof porBase>; guar: { faltan: number; son: number }; cambios: { nombre: string; nota: string; n: number }[]; carga: { hora: string; n: number }[]; receta: Receta; tipo: Falta | null; listo: boolean
  elegir: (t: Falta) => void; copiar: () => void; contar: (que: "placas" | "salsa", paso: number) => void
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

export function Cocina({ c, base, guar, cambios, carga, receta, tipo, elegir, copiar, contar, listo }: Props) {
  const tipos = (Object.keys(TIPOS) as Tipo[]).filter((t) => t !== "M" || c.total.M)
  const prots = Object.keys(PROTEINAS) as Proteina[]
  const suma = (r: Record<Proteina, number>) => prots.reduce((s, p) => s + r[p], 0)
  const filas = (Object.keys(BASES) as Base[]).filter((b) => b !== "sin" || suma(base.bases.sin))
  const pantalla = usePantallaEncendida()
  const mayor = Math.max(1, ...carga.map((x) => x.n))
  const otros = MENU.filter((p) => c.otrosTotal[p.nombre])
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
      {otros.length > 0 && (
        <div className="mb-3.5 grid grid-cols-2 gap-2.5">
          {otros.map((p) => {
            const f = c.otros[p.nombre] ?? 0
            const det = p.id === "gohan" ? prots.filter((k) => base.gohan[k]).map((k) => `${medios(base.gohan[k])} ${PROTEINAS[k].toLowerCase()}`).join(", ") : ""
            return (
              <motion.button key={p.id} whileTap={{ scale: 0.96 }} onClick={() => elegir(p.id)} aria-pressed={tipo === p.id} className={cn("rounded-2xl border-2 border-foreground/15 p-3 text-left ring-primary aria-pressed:ring-2", !f && "opacity-60")}>
                <NumberTicker value={f} className="font-brocha text-4xl leading-none" />
                <b className="mt-1.5 block leading-tight">{p.nombre}</b>{p.trae && <small className="block text-[13px]">piezas, {ordenes(f / p.trae)}</small>}
                <small className="block text-[13px] text-muted-foreground">de {c.otrosTotal[p.nombre]} en total</small>
                {det && <small className="block text-[13px] text-muted-foreground">{det}</small>}
              </motion.button>
            )
          })}
        </div>
      )}
      <div className="mb-3.5 rounded-2xl bg-muted p-4">
        <h3 className="mb-2 text-lg font-bold">Bases y proteína por hacer</h3>
        <table className="w-full table-fixed text-center tabular-nums">
          <thead className="text-[13px] text-muted-foreground"><tr><th className="w-[34%] text-left font-medium">Base</th>{prots.map((p) => <th key={p} className="font-medium">{PROTEINAS[p]}</th>)}<th className="font-medium">Total</th></tr></thead>
          <tbody>
            {filas.map((b) => (
              <tr key={b} className="border-t border-foreground/15">
                <th className="py-2 pr-1 text-left leading-tight font-bold">{BASES[b]}{b === "fuera" && <small className="block text-[13px] font-medium text-muted-foreground">California</small>}</th>
                {prots.map((p) => <td key={p} className={cn("text-xl font-bold", !base.bases[b][p] && "text-muted-foreground opacity-50")}>{medios(base.bases[b][p])}</td>)}
                <td className="font-brocha text-3xl text-primary">{medios(suma(base.bases[b]))}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-foreground/30"><th className="py-2 text-left">Total</th>{prots.map((p) => <td key={p} className="text-xl font-bold">{medios(filas.reduce((s, b) => s + base.bases[b][p], 0))}</td>)}<td className="font-brocha text-3xl">{medios(filas.reduce((s, b) => s + suma(base.bases[b]), 0))}</td></tr>
          </tbody>
        </table>
        <p className="mt-1 text-sm text-muted-foreground">½ es medio rollo, de un combinado o mitad y mitad.</p>
        {base.revisar.length > 0 && <p className="mt-2 rounded-xl bg-rosa p-3 text-sm"><b>Revisa {base.revisar.join(", ")}:</b> la proteína está en la nota general y aquí cuenta como camarón. Toca Editar y elígela en el artículo.</p>}
      </div>
      {guar.son > 0 && <motion.button whileTap={{ scale: 0.97 }} onClick={() => elegir("guarnicion")} aria-pressed={tipo === "guarnicion"} className="mb-3.5 flex w-full items-center gap-2.5 rounded-2xl border-2 border-dashed border-aguacate p-4 text-left ring-primary aria-pressed:ring-2"><NumberTicker value={guar.faltan} className="font-brocha text-4xl leading-none" /> <span>{guar.faltan === 1 ? "guarnición por hacer" : "guarniciones por hacer"}, de {guar.son} en total</span></motion.button>}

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
      {sb && <Button asChild variant="outline" className="mt-3.5 w-full"><a href={`/tv#k=${encodeURIComponent(clave)}`} target="_blank" rel="noreferrer"><Tv /> Abrir vista para la tele</a></Button>}
      {pantalla.disponible && <Button variant={pantalla.encendida ? "default" : "outline"} className="mt-3.5 w-full" aria-pressed={pantalla.encendida} onClick={pantalla.alternar}><MonitorSmartphone /> {pantalla.encendida ? "La pantalla no se apagará" : "Mantener pantalla encendida"}</Button>}
    </section>
  )
}

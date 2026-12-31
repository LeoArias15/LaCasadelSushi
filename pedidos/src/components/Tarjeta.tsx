import { Bike, Check, Clock, MapPin, MessageCircle, Pencil, Store } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { avisoHora, cuantas, esGrupo, etiquetas, guarniciones, hora12, ligaMapa, ligaWhatsApp, nombrePieza, ordenes, PAGOS, pesos, piezas, porPersona, SIN_PERSONA, sumaLineas, totalDe, type Ajustes, type Pago, type Pedido, type Pieza } from "@/lib/negocio"

export interface Acciones {
  marcar: (o: Pedido, clave: string, si: boolean) => void
  pagar: (o: Pedido, pago: Pago) => void
  editar: (o: Pedido) => void
  entregar: (o: Pedido) => void
  regresar: (o: Pedido) => void
  borrar: (o: Pedido) => void
}

/** Boton que pide un segundo toque. */
function Confirma({ hace, pregunta, pide, children, ...p }: React.ComponentProps<typeof Button> & { hace: () => void; pregunta: string; pide: boolean }) {
  const [seguro, setSeguro] = useState(false)
  useEffect(() => { if (!seguro) return; const t = setTimeout(() => setSeguro(false), 4000); return () => clearTimeout(t) }, [seguro])
  return <Button {...p} onClick={() => { if (pide && !seguro) return setSeguro(true); setSeguro(false); hace() }}>{seguro ? pregunta : children}</Button>
}

export function Tarjeta({ o, ajustes, sellado, orden, ahora, ...a }: Acciones & { ahora: number; o: Pedido; ajustes: Ajustes; sellado: boolean; orden: number }) {
  const ps = piezas(o)
  const hay = cuantas(ps)
  const hechos = cuantas(ps.filter((x) => x.hecho))
  const guars = guarniciones(o)
  const sinGuar = guars.filter((g) => !g.hecho).length
  const completo = hay > 0 && hechos === hay && !sinGuar
  const falta = [hay > hechos && String(hay - hechos), sinGuar > 0 && (guars.length > 1 ? `${sinGuar} guarniciones` : "la guarnición")].filter(Boolean).join(" y ")
  const aviso = avisoHora(o, ahora)
  const wa = o.st !== "c" ? ligaWhatsApp(o, ajustes, completo) : null
  // Si cambio un precio despues de entregar, no se muestran subtotales que ya no suman
  const cuadra = Math.abs(sumaLineas(o.items, ajustes) + (o.tipo === "d" ? o.envio : 0) - totalDe(o, ajustes)) < 0.01
  const boton = (x: Pieza) => (
          <button key={x.clave} aria-pressed={x.hecho} disabled={o.st !== "p"} onClick={() => a.marcar(o, x.clave, !x.hecho)}
            className={cn("flex min-h-11 items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left font-bold transition-colors disabled:opacity-60", x.hecho ? "text-muted-foreground" : "border-transparent bg-muted")}>
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-lg border-2", x.hecho ? "border-marca bg-marca text-marca-texto" : "border-muted-foreground")}>
              {x.hecho && <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}><Check className="size-4" strokeWidth={3.5} /></motion.span>}
            </span>
            <span className="relative">
              {nombrePieza(x)}
              <motion.span className="absolute top-1/2 left-0 h-0.5 w-full origin-left bg-current" initial={false} animate={{ scaleX: x.hecho ? 1 : 0 }} transition={{ duration: 0.25 }} />
            </span>
            {x.producto.juntos && <span className={cn("shrink-0 rounded-lg border-2 px-2 text-xl leading-snug tabular-nums", x.hecho ? "border-border" : "border-primary")}><span className="sr-only">{x.cantidad} piezas</span><span aria-hidden="true">×{x.cantidad}</span></span>}
            {x.producto.trae && <span className="ml-auto shrink-0 text-[13px] font-medium text-muted-foreground">{ordenes(x.cantidad / x.producto.trae)}</span>}
            {etiquetas(x).length > 0 && <span className="flex min-w-0 flex-wrap gap-1.5">{etiquetas(x).map((e) => <span key={e} className="min-w-0 rounded-lg bg-primary px-2 py-0.5 text-sm text-primary-foreground wrap-anywhere">{e}</span>)}</span>}
            {x.producto.id === "charola" && <span className="ml-auto text-[13px] font-medium text-muted-foreground">Charola</span>}
          </button>
  )
  const guarnicion = (quien: string) => {
    const g = guars.find((x) => x.quien === quien)
    return g && (
      <button aria-pressed={g.hecho} disabled={o.st !== "p"} onClick={() => a.marcar(o, g.clave, !g.hecho)}
        className={cn("flex min-h-11 items-center gap-2.5 rounded-xl border-2 border-dashed px-3.5 py-2 text-left font-bold transition-colors disabled:opacity-60", g.hecho ? "text-muted-foreground" : "border-aguacate")}>
        <span className={cn("grid size-6 shrink-0 place-items-center rounded-lg border-2", g.hecho ? "border-marca bg-marca text-marca-texto" : "border-aguacate")}>{g.hecho && <Check className="size-4" strokeWidth={3.5} />}</span>
        {g.hecho ? "Guarnición lista" : "Guarnición"}
      </button>
    )
  }
  return (
    <motion.article layout="position"
      initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(orden, 8) * 0.06, type: "spring", stiffness: 220, damping: 24 } }}
      exit={{ opacity: 0, x: sellado ? "70%" : 0, rotate: sellado ? 4 : 0, transition: { duration: 0.35 } }}
      className={cn("relative mt-3 rounded-2xl border bg-card p-4", o.st === "p" && completo && "border-2 border-primary")}>
      {sellado && (
        <motion.div className="sello" aria-hidden="true" initial={{ scale: 2.6, rotate: 20, opacity: 0 }} animate={{ scale: 1, rotate: -12, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 19 }}>
          <span lang="ja">済</span><small>Entregado</small>
        </motion.div>
      )}
      <div className="flex items-start gap-2">
        <h3 className="min-w-0 flex-1 text-lg leading-tight font-bold wrap-anywhere">{o.nombre}</h3>
        <span className="shrink-0 text-xl leading-tight font-bold">{hora12(o.hora)}</span>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Badge className="bg-rosa px-2.5 text-[13px] font-bold text-foreground">{o.st === "e" ? "Entregado" : o.st === "c" ? "Cancelado" : completo ? "Listo para entregar" : hechos === hay ? "Falta guarnición" : `${hechos} de ${hay} hechos`}</Badge>
        {aviso && <Badge className={cn("px-2.5 text-[13px] font-bold", aviso.tarde ? "bg-[#b8232b] text-white" : "bg-primary text-primary-foreground")}><Clock /> {aviso.texto}</Badge>}
        {o.tipo === "d" ? <><Bike className="size-4.5" /> A domicilio</> : <><Store className="size-4.5" /> Pasa a recoger</>}
      </div>
      {o.tipo === "d" && o.dir && <a className="mt-1 flex min-h-11 items-center gap-1.5 text-sm underline wrap-anywhere" href={ligaMapa(o.dir)} target="_blank" rel="noreferrer"><MapPin className="size-4.5 shrink-0" /> {o.dir}</a>}
      {o.tel && (
        <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
          <a className="py-3 underline" href={`tel:${o.tel.replace(/[^\d+]/g, "")}`}>{o.tel}</a>
          {wa && <a className="flex items-center gap-1.5 py-3 font-bold text-aguacate underline" href={wa} target="_blank" rel="noreferrer"><MessageCircle className="size-4.5" /> {completo ? "Avisar que está listo" : "Confirmar por WhatsApp"}</a>}
        </div>
      )}
      {esGrupo(o.items) ? (
        <div className="my-3 grid gap-4">
          {porPersona(ps).map((g) => {
            const van = cuantas(g.cosas.filter((x) => x.hecho)), son = cuantas(g.cosas)
            return (
              <div key={g.quien}>
                <div className="mb-1.5 flex items-baseline gap-2">
                  <h4 className="min-w-0 flex-1 font-bold wrap-anywhere">{g.quien || SIN_PERSONA}</h4>
                  <span className="shrink-0 text-sm text-muted-foreground">{van === son ? (guars.find((x) => x.quien === g.quien)?.hecho ? "Listo" : "Falta guarnición") : `${van} de ${son}`}{cuadra && `, ${pesos(sumaLineas(o.items.filter((l) => (l.quien ?? "") === g.quien), ajustes))}`}</span>
                </div>
                <div className="grid gap-2">{g.cosas.map(boton)}{guarnicion(g.quien)}</div>
              </div>
            )
          })}
        </div>
      ) : <div className="my-3 grid gap-2">{ps.map(boton)}{guarnicion("")}</div>}
      {o.nota && <p className="mb-3 whitespace-pre-wrap wrap-anywhere"><b>Nota:</b> {o.nota}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <b className="text-xl">{pesos(totalDe(o, ajustes))}</b>
        <select aria-label={`Pago de ${o.nombre}`} value={o.pago} onChange={(e) => a.pagar(o, e.target.value as Pago)} className={cn("h-11 rounded-xl border bg-card px-2 text-base font-bold", o.pago ? "text-aguacate" : "text-destructive")}>
          {PAGOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
        <div className="flex flex-1 basis-56 justify-end gap-2 max-sm:*:flex-1">
          {o.st === "p" ? (
            <>
              <Button variant="outline" onClick={() => a.editar(o)}><Pencil /> Editar</Button>
              <Confirma pide={!completo} pregunta={`Falta ${falta}, ¿entregar?`} hace={() => a.entregar(o)}>Entregar</Confirma>
            </>
          ) : (
            <Button variant="outline" disabled={sellado} onClick={() => a.regresar(o)}>Regresar a pendientes</Button>
          )}
          {o.st === "c" && <Confirma variant="destructive" pide pregunta="¿Borrar para siempre?" hace={() => a.borrar(o)}>Borrar</Confirma>}
        </div>
      </div>
    </motion.article>
  )
}

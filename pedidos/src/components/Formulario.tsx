import { Minus, Plus } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { NumberTicker } from "@/components/magicui/number-ticker"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { borrador } from "@/lib/pantalla"
import { conProteina, esGrupo, FRUTAS, llevaFruta, llevaProteina, MENU, nuevoId, numero, ordenes, PAGOS, pesos, pesosEnteros, porPersona, POR_ID, precioDe, PROTEINAS, proteinas, SIN_PERSONA, TIPOS, sumaLineas, totalDe, type Ajustes, type Linea, type Pago, type Pedido, type Proteina } from "@/lib/negocio"

const campo = "h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-medium"

const PROTS = Object.keys(PROTEINAS) as Proteina[]
const PARES = PROTS.flatMap((a, i) => PROTS.slice(i + 1).map((b) => [`${a}+${b}`, `½ ${PROTEINAS[a].toLowerCase()} ½ ${PROTEINAS[b].toLowerCase()}`]))

/** Una lista por rollo; en los combinados, una por mitad. */
function Proteinas({ l, cambiar }: { l: Linea; cambiar: (l: Linea) => void }) {
  const p = POR_ID[l.p], rollos = p?.rollos
  const lista = (nombre: string, valor: string, poner: (v: string) => void, pares: boolean) => (
    <label key={nombre} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2 text-sm font-bold">
      <span>{nombre}</span>
      <select aria-label={nombre === "Proteína" ? nombre : `Proteína de ${nombre}`} className={cn(campo, valor !== "camaron" && "border-2 border-primary font-bold")} value={valor} onChange={(e) => poner(e.target.value)}>
        {PROTS.map((k) => <option key={k} value={k}>{PROTEINAS[k]}</option>)}
        {pares && PARES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  )
  if (rollos?.length === 1 && rollos[0].length > 1) {
    const [a, b = a] = proteinas(l, 0)
    return <div className="grid gap-2">{rollos[0].map(([t], i) => lista(TIPOS[t], i ? b : a, (v) => cambiar(conProteina(l, 0, i ? `${a}+${v}` : `${v}+${b}`)), false))}</div>
  }
  return <div className="grid gap-2">{(rollos ?? [null]).map((r, j) => lista(rollos && rollos.length > 1 ? r!.map(([t]) => TIPOS[t]).join(" / ") : "Proteína", [...proteinas(l, j)].sort((x, y) => PROTS.indexOf(x) - PROTS.indexOf(y)).join("+"), (v) => cambiar(conProteina(l, j, v)), true))}</div>
}

/** Se aplica al salir del campo, para poder escribir un nombre que empieza igual que otro. */
function NombrePersona({ nombre, cambiar }: { nombre: string; cambiar: (n: string) => boolean }) {
  const [t, setT] = useState(nombre)
  useEffect(() => setT(nombre), [nombre])
  return <Input aria-label={`Nombre de ${nombre}`} className="flex-1 font-bold" maxLength={40} value={t} onChange={(e) => setT(e.target.value)}
    onBlur={() => { if (t.trim() !== nombre && !cambiar(t.trim())) setT(nombre) }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur() } }} />
}

interface Props { inicial: Pedido; esNuevo: boolean; ajustes: Ajustes; anteriores: Pedido[]; cerrar: () => void; guardar: (p: Pedido) => Promise<boolean>; cancelar: (p: Pedido) => void }

export function Formulario({ inicial, esNuevo, ajustes, anteriores, cerrar, guardar, cancelar }: Props) {
  const [d, setD] = useState(inicial)
  const [envio, setEnvio] = useState(inicial.envio ? String(inicial.envio) : "")
  const [error, setError] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [seguro, setSeguro] = useState(false)
  const pon = (c: Partial<Pedido>) => setD((x) => ({ ...x, ...c }))
  const total = totalDe({ ...d, envio: numero(envio) }, ajustes)

  // Clientes que ya pidieron, con sus datos mas recientes
  const clientes = useMemo(() => {
    const m = new Map<string, Pedido>()
    for (const o of [...anteriores].sort((a, b) => a.creado - b.creado)) m.set(o.nombre.trim().toLowerCase(), o)
    return m
  }, [anteriores])
  const nombrar = (nombre: string) => {
    const c = esNuevo ? clientes.get(nombre.trim().toLowerCase()) : undefined
    setD((x) => ({ ...x, nombre, tel: x.tel || c?.tel || "", dir: x.dir || c?.dir || "" }))
  }
  useEffect(() => { if (esNuevo && (d.nombre || d.items.length)) borrador.guardar({ ...d, envio: numero(envio) }) }, [d, envio, esNuevo])
  const vaciar = () => { borrador.borrar(); setEnvio(""); setGrupo(false); setPersonas([]); setQuien(""); setNueva(""); setD({ ...inicial, id: nuevoId(), nombre: "", hora: "", tipo: "d", dir: "", tel: "", envio: 0, nota: "", pago: "", items: [], hechos: [] }) }

  // Pedido de grupo: lo que se toca se agrega a la persona elegida
  const [grupo, setGrupo] = useState(() => esGrupo(inicial.items))
  const [personas, setPersonas] = useState(() => porPersona(inicial.items).map((g) => g.quien).filter(Boolean))
  const [quien, setQuien] = useState(personas[0] ?? "")
  const [nueva, setNueva] = useState("")
  const grupos = porPersona(d.items)
  const repetida = (n: string) => {
    if (!personas.some((p) => p.toLowerCase() === n.toLowerCase())) return false
    toast.error(`Ya hay ${n} en este pedido. Agrégale el apellido.`)
    return true
  }
  function sumarPersona() {
    const n = nueva.trim()
    if (!n || repetida(n)) return ""
    setPersonas((x) => [...x, n]); setQuien(n); setNueva("")
    return n
  }
  function renombrar(antes: string, n: string) {
    if (!n || (n.toLowerCase() !== antes.toLowerCase() && repetida(n))) return false
    setPersonas((x) => x.map((p) => (p === antes ? n : p)))
    if (quien === antes) setQuien(n)
    setD((x) => ({ ...x, items: x.items.map((l) => (l.quien === antes ? { ...l, quien: n } : l)) }))
    return true
  }

  const tocar = (id: string) => {
    if (!grupo) return agregar(id, "")
    // Si dejo un nombre escrito sin confirmar, lo que toca es para esa persona
    const para = nueva.trim() ? sumarPersona() : quien
    if (para) agregar(id, para)
  }
  const agregar = (id: string, para: string) => setD((x) => {
    // Las de fruta van en renglon aparte, porque cada una puede llevar distinta
    // y lo que ya tiene nota tampoco se junta con uno normal
    const ya = llevaFruta(POR_ID[id]) ? undefined : x.items.find((l) => l.p === id && !l.nota?.trim() && !l.prot && (l.quien ?? "") === para)
    return { ...x, items: ya ? x.items.map((l) => (l === ya ? { ...l, n: l.n + 1 } : l)) : [...x.items, { id: nuevoId(), p: id, n: 1, f: "", ...(para && { quien: para }) }] }
  })
  const cambia = (id: string, c: Partial<Linea>) => setD((x) => ({ ...x, items: x.items.map((l) => (l.id === id ? { ...l, ...c } : l)) }))
  const separar = (id: string) => setD((x) => ({ ...x, items: x.items.flatMap((l) => (l.id === id ? [{ ...l, n: l.n - 1 }, { ...l, id: nuevoId(), n: 1, nota: "", prot: undefined }] : [l])) }))
  const suma = (id: string, n: number) => setD((x) => ({ ...x, items: x.items.map((l) => (l.id === id ? { ...l, n: l.n + n } : l)).filter((l) => l.n > 0) }))

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (ocupado) return
    if (!d.nombre.trim()) return setError("Escribe para quién es el pedido.")
    if (!d.dia) return setError("Elige el día.")
    if (!d.items.length) return setError("Agrega al menos un producto.")
    setError(""); setOcupado(true)
    if (await guardar({ ...d, nombre: d.nombre.trim(), envio: numero(envio) })) { if (esNuevo) borrador.borrar(); return cerrar() }
    setOcupado(false); setError("No se guardó. Revisa tu internet e intenta otra vez.")
  }

  const renglon = (l: Linea) => (
                <div key={l.id} className="grid gap-2 border-b py-2.5">
                  <div className="flex items-center gap-2">
                    <b className="min-w-0 flex-1 leading-tight">{POR_ID[l.p]?.nombre}{POR_ID[l.p]?.trae && <small className="block text-sm font-medium text-muted-foreground">{ordenes(l.n)} = {l.n * POR_ID[l.p]!.trae!} piezas</small>}</b>
                    <Button type="button" variant="outline" size="icon" aria-label="Quitar uno" onClick={() => suma(l.id, -1)}><Minus /></Button>
                    <b className="min-w-6 text-center">{l.n}</b>
                    <Button type="button" variant="outline" size="icon" aria-label="Agregar uno" onClick={() => suma(l.id, 1)}><Plus /></Button>
                  </div>
                  {llevaFruta(POR_ID[l.p]) && (
                    <select className={campo} aria-label="Fruta" value={l.f} onChange={(e) => cambia(l.id, { f: e.target.value })}>
                      <option value="">Elige la fruta</option>{FRUTAS.map((f) => <option key={f}>{f}</option>)}
                    </select>
                  )}
                  {llevaProteina(POR_ID[l.p]) && <Proteinas l={l} cambiar={(n) => setD((x) => ({ ...x, items: x.items.map((y) => (y.id === l.id ? n : y)) }))} />}
                  <Input aria-label={`Nota de ${POR_ID[l.p]?.nombre}`} placeholder="Nota: sin pepino, sin alga…" autoComplete="off" maxLength={120} value={l.nota ?? ""} onChange={(e) => cambia(l.id, { nota: e.target.value })} />
                  <div className="flex flex-wrap gap-2">
                    {l.n > 1 && <Button type="button" variant="ghost" className="underline" onClick={() => separar(l.id)}>Separar uno</Button>}
                  </div>
                </div>
  )

  return (
    <Dialog open onOpenChange={(si) => !si && !ocupado && cerrar()}>
      <DialogContent showCloseButton={false} onInteractOutside={(e) => e.preventDefault()}
        className="flex h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-[min(900px,94dvh)] sm:max-w-2xl sm:rounded-2xl sm:border data-[state=open]:slide-in-from-bottom-10">
        <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-2 bg-tinta px-4 py-3 pt-[max(12px,env(safe-area-inset-top))] text-white">
            <DialogTitle className="flex-1 font-brocha text-2xl font-normal">{esNuevo ? "Nuevo pedido" : "Editar pedido"}</DialogTitle>
            <DialogDescription className="sr-only">Datos del cliente y productos del pedido</DialogDescription>
            <DialogClose asChild><Button type="button" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/15 hover:text-white dark:bg-transparent">Cerrar</Button></DialogClose>
          </div>
          <div className="grid min-h-0 flex-1 content-start gap-5 overflow-x-hidden overflow-y-auto overscroll-contain p-4 sm:p-5">
            <div className="grid gap-1.5"><Label htmlFor="nombre">¿Para quién es?</Label><Input id="nombre" autoComplete="off" maxLength={80} value={d.nombre} list="clientes" onChange={(e) => nombrar(e.target.value)} /><datalist id="clientes">{[...clientes.values()].map((o) => <option key={o.id} value={o.nombre} />)}</datalist></div>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 sm:grid-cols-3">
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5"><Label htmlFor="fdia">Día</Label><Input id="fdia" type="date" value={d.dia} onChange={(e) => pon({ dia: e.target.value })} /></div>
              <div className="relative grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5"><Label htmlFor="hora">Hora de entrega</Label><Input id="hora" type="time" value={d.hora} onChange={(e) => pon({ hora: e.target.value })} />{!d.hora && <span aria-hidden="true" className="solo-iphone pointer-events-none absolute bottom-2.5 left-3 text-muted-foreground">Elegir hora</span>}</div>
              <div className="col-span-2 grid gap-1.5 sm:col-span-1"><Label htmlFor="tipo">Entrega</Label>
                <select id="tipo" className={campo} value={d.tipo} onChange={(e) => pon({ tipo: e.target.value as "r" | "d" })}><option value="d">A domicilio</option><option value="r">Pasa a recoger</option></select></div>
            </div>
            {d.tipo === "d" && <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
              <div className="grid gap-1.5"><Label htmlFor="dir">Dirección</Label><Input id="dir" autoComplete="off" maxLength={200} value={d.dir} onChange={(e) => pon({ dir: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="envio">Envío ($)</Label><Input id="envio" inputMode="decimal" value={envio} onChange={(e) => setEnvio(e.target.value)} /></div>
            </div>}
            <div>
              <label className="mb-3 flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" className="size-5.5 accent-primary" checked={grupo} disabled={esGrupo(d.items)} onChange={(e) => setGrupo(e.target.checked)} /> Es para varias personas (empresa, grupo)</label>
              {grupo && (
                <div className="sticky -top-4 z-10 -mx-1 mb-2 grid gap-2 bg-background px-1 pt-4 pb-2">
                  <div className="flex gap-2">
                    <Input aria-label="Nombre de la persona" placeholder={personas.length ? "Siguiente persona" : "Primera persona"} autoComplete="off" maxLength={40} value={nueva} onChange={(e) => setNueva(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sumarPersona() } }} />
                    <Button type="button" variant="outline" onClick={sumarPersona} disabled={!nueva.trim()}>Agregar</Button>
                  </div>
                  {personas.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto p-1">
                      {personas.map((p) => <button key={p} type="button" aria-pressed={quien === p} onClick={() => setQuien(p)} className="min-h-11 max-w-60 shrink-0 truncate rounded-full border px-4 font-bold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{p}</button>)}
                    </div>
                  )}
                </div>
              )}
              <h3 className="mb-2 text-lg font-bold wrap-anywhere">{grupo ? (nueva.trim() ? `¿Qué pidió ${nueva.trim()}?` : quien ? `¿Qué pidió ${quien}?` : "Agrega primero a una persona") : "Agregar"}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MENU.filter((p) => !ajustes.ocultos.includes(p.id)).map((p) => {
                  const n = d.items.filter((l) => l.p === p.id && (!grupo || (l.quien ?? "") === quien)).reduce((s, l) => s + l.n, 0)
                  return (
                    <motion.button type="button" key={p.id} disabled={grupo && !quien && !nueva.trim()} whileTap={{ scale: 0.94 }} onClick={() => tocar(p.id)} className="relative min-h-14 disabled:opacity-40 rounded-xl border px-3 py-2 text-left leading-tight font-bold">
                      {p.nombre}<small className="block text-sm font-medium text-muted-foreground">{pesos(precioDe(p.id, ajustes))}{p.trae && `, orden de ${p.trae}`}</small>
                      {n > 0 && <motion.span key={n} initial={{ scale: 1.7 }} animate={{ scale: 1 }} className="absolute -top-1.5 -right-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1 text-sm text-primary-foreground">{n}</motion.span>}
                    </motion.button>
                  )
                })}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-bold">En el pedido</h3>
              {!d.items.length && <p className="py-2 text-muted-foreground">Todavía no agregas nada.</p>}
              {grupo
                ? grupos.map((g) => (
                  <div key={g.quien} className="mt-3 rounded-2xl bg-muted/60 p-3">
                    <div className="flex items-center gap-2">
                      {g.quien ? <NombrePersona nombre={g.quien} cambiar={(n) => renombrar(g.quien, n)} /> : <><b className="flex-1">{SIN_PERSONA}</b>{quien && <Button type="button" size="sm" variant="outline" className="max-w-44" onClick={() => setD((x) => ({ ...x, items: x.items.map((l) => (l.quien ? l : { ...l, quien })) }))}><span className="truncate">Pasar a {quien}</span></Button>}</>}
                      <b>{pesos(sumaLineas(g.cosas, ajustes))}</b>
                    </div>
                    {g.cosas.map(renglon)}
                  </div>
                ))
                : d.items.map(renglon)}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5"><Label htmlFor="tel">Teléfono (opcional)</Label><Input id="tel" type="tel" autoComplete="off" maxLength={30} value={d.tel} onChange={(e) => pon({ tel: e.target.value })} /></div>
            </div>
            <div className="grid gap-1.5"><Label htmlFor="nota">Nota de todo el pedido</Label><Textarea id="nota" maxLength={400} placeholder="Salsa extra, tocar el timbre…" value={d.nota} onChange={(e) => pon({ nota: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label htmlFor="pago">Pago</Label><select id="pago" className={campo} value={d.pago} onChange={(e) => pon({ pago: e.target.value as Pago })}>{PAGOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
            {esNuevo && (d.nombre || d.items.length > 0) && <Button type="button" variant="ghost" className="justify-self-start underline" onClick={vaciar}>Vaciar y empezar de nuevo</Button>}
            {!esNuevo && <Button type="button" variant="ghost" className="justify-self-start text-destructive underline" onClick={() => (seguro ? cancelar(inicial) : setSeguro(true))}>{seguro ? "¿Seguro? Toca otra vez para cancelarlo" : "Cancelar este pedido"}</Button>}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            {error && <p role="alert" className="w-full font-bold text-destructive">{error}</p>}
            <NumberTicker value={total} formato={pesosEnteros} className="flex-1 font-brocha text-2xl" />
            <Button type="submit" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar pedido"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

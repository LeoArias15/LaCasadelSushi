import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { sb } from "@/lib/datos"
import { MENU, numero, precioDe, type Ajustes, type Receta } from "@/lib/negocio"
import { Titulo } from "./Rollo"

/** Guarda al salir del campo o con Enter. */
function Cifra({ valor, guardar, ...p }: { valor: number; guardar: (n: number) => void } & Omit<React.ComponentProps<typeof Input>, "value">) {
  const [t, setT] = useState(String(valor))
  useEffect(() => setT(String(valor)), [valor])
  const fin = () => {
    const n = numero(t)
    if (!t.trim() || n === valor) return setT(String(valor))
    guardar(n)
  }
  return <Input {...p} inputMode="decimal" value={t} onChange={(e) => setT(e.target.value)} onBlur={fin} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
}

const RECETA: [keyof Receta, string][] = [["rinde", "Rinde para (sushis)"], ["soya", "Tazas de soya"], ["agua", "Tazas de agua"], ["limones", "Limones"], ["chiles", "Chiles verdes"]]

export function Precios({ ajustes, cambiar, listo }: { ajustes: Ajustes; cambiar: (f: (a: Ajustes) => Ajustes) => void; listo: boolean }) {
  return (
    <section aria-label="Precios y ajustes" className="mx-auto w-full max-w-3xl">
      <Titulo kanji="品書">Precios y menú</Titulo>
      <p className="my-3 text-muted-foreground">Vienen los de la app anterior: revísalos. Al cambiar uno se actualizan los pedidos que no se han entregado.</p>
      {!sb && <p className="my-3 rounded-xl bg-rosa p-3.5">Los pedidos se están guardando solo en este dispositivo. Para verlos en varios celulares, conecta Supabase con los pasos del archivo LEEME.md.</p>}
      {MENU.map((p) => {
        const oculto = ajustes.ocultos.includes(p.id)
        return (
          <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_92px_104px] items-center gap-2 border-b py-2">
            <Label htmlFor={"pr-" + p.id} className="text-base leading-tight font-bold">{p.nombre}{p.trae && ` (orden de ${p.trae})`}</Label>
            <Cifra id={"pr-" + p.id} disabled={!listo} valor={precioDe(p.id, ajustes)} guardar={(n) => cambiar((a) => ({ ...a, precios: { ...a.precios, [p.id]: n } }))} />
            <Button variant={oculto ? "ghost" : "outline"} className="px-1" disabled={!listo} aria-pressed={!oculto} onClick={() => cambiar((a) => ({ ...a, ocultos: oculto ? a.ocultos.filter((x) => x !== p.id) : [...a.ocultos, p.id] }))}>{oculto ? "Oculto" : "A la venta"}</Button>
          </div>
        )
      })}
      <h3 className="mt-8 font-brocha text-2xl">Receta de la salsa</h3>
      <p className="my-2 text-muted-foreground">Cantidades de una tanda.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {RECETA.map(([k, t]) => (
          <div key={k} className="grid content-end gap-1.5"><Label htmlFor={"re-" + k}>{t}</Label>
            <Cifra id={"re-" + k} disabled={!listo} valor={ajustes.receta[k]} guardar={(n) => (k !== "rinde" || n > 0) && cambiar((a) => ({ ...a, receta: { ...a.receta, [k]: n } }))} /></div>
        ))}
      </div>
    </section>
  )
}

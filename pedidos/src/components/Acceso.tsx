import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { clave, sb, usarClave } from "@/lib/datos"

function Marco({ children }: { children: ReactNode }) {
  return (
    <main>
      <div className="mar"><img src="/logo.webp" alt="La Casa del Sushi" className="logo" /><div className="ola ola-1" /><div className="ola ola-2" /><div className="ola ola-3" />
        <h1 className="relative px-4 pt-7 font-brocha text-4xl md:px-9 md:text-6xl">Pedidos</h1></div>
      <div className="mx-auto grid max-w-sm gap-4 p-5">{children}</div>
    </main>
  )
}

/** Con Supabase pide la clave de la cocina una sola vez por dispositivo. Sin configurar, deja pasar. */
export function Acceso({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<"revisando" | "si" | "no" | "error">(!sb ? "si" : clave ? "revisando" : "no")
  const [texto, setTexto] = useState("")

  useEffect(() => {
    // Abrir otro enlace en la misma pestana solo cambia el #
    const h = () => { if (location.hash.includes("k=")) location.reload() }
    addEventListener("hashchange", h)
    return () => removeEventListener("hashchange", h)
  }, [])
  useEffect(() => {
    if (!sb || estado !== "revisando") return
    let vivo = true
    void sb.rpc("es_cocina").then(({ data, error }) => { if (vivo) setEstado(error ? "error" : data ? "si" : "no") })
    return () => { vivo = false }
  }, [estado])

  if (estado === "si") return children
  if (estado === "revisando") return <Marco><p role="status">Entrando…</p></Marco>
  if (estado === "error") return <Marco><p role="alert">No se pudo conectar. Revisa tu internet.</p><Button onClick={() => setEstado("revisando")}>Intentar otra vez</Button></Marco>
  function entrar(e: FormEvent) { e.preventDefault(); if (texto.trim()) usarClave(texto) }
  return (
    <Marco>
      <p>{clave ? "Ese código no es válido. Pide el enlace otra vez." : "Abre el enlace de la cocina o pega aquí el código. Solo se pide una vez en cada celular."}</p>
      <form onSubmit={entrar} className="grid gap-4">
        <div className="grid gap-1.5"><Label htmlFor="codigo">Código o enlace</Label><Input id="codigo" autoComplete="off" autoCapitalize="none" spellCheck={false} value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
        <Button type="submit">Entrar</Button>
      </form>
    </Marco>
  )
}

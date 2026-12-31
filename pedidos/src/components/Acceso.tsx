import type { Session } from "@supabase/supabase-js"
import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { sb } from "@/lib/datos"

function Marco({ children }: { children: ReactNode }) {
  return (
    <main>
      <div className="mar"><img src="/logo.webp" alt="La Casa del Sushi" className="logo" /><div className="ola ola-1" /><div className="ola ola-2" /><div className="ola ola-3" />
        <h1 className="relative px-4 pt-7 font-brocha text-4xl md:px-9 md:text-6xl">Pedidos</h1></div>
      <div className="mx-auto grid max-w-sm gap-4 p-5">{children}</div>
    </main>
  )
}

/** Con Supabase pide iniciar sesion y revisa que la cuenta sea del equipo. Sin configurar, deja pasar. */
export function Acceso({ children }: { children: (salir?: () => void) => ReactNode }) {
  const [sesion, setSesion] = useState<Session | null | undefined>(sb ? undefined : null)
  const [equipo, setEquipo] = useState<boolean | "error" | null>(null)
  const [error, setError] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [intento, setIntento] = useState(0)
  const quien = sesion?.user.id

  useEffect(() => sb?.auth.onAuthStateChange((_e, s) => setSesion(s)).data.subscription.unsubscribe, [])
  useEffect(() => {
    if (!sb || !quien) return setEquipo(null)
    let vivo = true
    void sb.rpc("es_cocina").then(({ data, error }) => { if (vivo) setEquipo(error ? "error" : !!data) })
    return () => { vivo = false }
  }, [quien, intento])

  if (!sb) return children()
  const salir = () => void sb!.auth.signOut()

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setOcupado(true); setError("")
    const { error } = await sb!.auth.signInWithPassword({ email: String(f.get("correo")).trim(), password: String(f.get("clave")) })
    setOcupado(false)
    if (error) setError(error.code === "invalid_credentials" ? "El correo o la contraseña no coinciden." : "No se pudo entrar. Revisa tu internet e intenta otra vez.")
  }

  if (sesion === undefined || (sesion && equipo === null)) return <Marco><p role="status">Entrando…</p></Marco>
  if (!sesion) return (
    <Marco>
      <form onSubmit={entrar} className="grid gap-4">
        <div className="grid gap-1.5"><Label htmlFor="correo">Correo</Label><Input id="correo" name="correo" type="email" autoComplete="username" required /></div>
        <div className="grid gap-1.5"><Label htmlFor="clave">Contraseña</Label><Input id="clave" name="clave" type="password" autoComplete="current-password" required /></div>
        {error && <p role="alert" className="font-bold text-destructive">{error}</p>}
        <Button type="submit" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</Button>
      </form>
    </Marco>
  )
  if (equipo !== true) return (
    <Marco>
      <p>{equipo === "error" ? "No se pudo revisar tu acceso. Revisa tu internet y que ya hayas corrido supabase/esquema.sql." : "Esta cuenta todavía no es del equipo. Agrégala a cocina_equipo con la última parte de supabase/esquema.sql."}</p>
      <Button onClick={() => { setEquipo(null); setIntento((n) => n + 1) }}>Intentar otra vez</Button>
      <Button variant="outline" onClick={salir}>Usar otra cuenta</Button>
    </Marco>
  )
  return children(salir)
}

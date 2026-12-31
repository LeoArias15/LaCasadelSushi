import { useEffect, useState } from "react"
import { toast } from "sonner"

/** Evita que el celular apague la pantalla mientras se cocina. */
export function usePantallaEncendida() {
  const [encendida, setEncendida] = useState(false)
  const disponible = "wakeLock" in navigator
  useEffect(() => {
    if (!encendida) return
    let candado: WakeLockSentinel | undefined, vivo = true
    const pide = async () => {
      if (document.hidden) return
      try { const c = await navigator.wakeLock.request("screen"); if (vivo) candado = c; else void c.release() }
      catch { if (vivo) { setEncendida(false); toast.error("El celular no dejó mantener la pantalla encendida. Revisa el ahorro de batería.") } }
    }
    void pide()
    document.addEventListener("visibilitychange", pide)
    return () => { vivo = false; document.removeEventListener("visibilitychange", pide); void candado?.release() }
  }, [encendida])
  return { encendida, disponible, alternar: () => setEncendida((x) => !x) }
}

export function useAhora() {
  const [t, setT] = useState(Date.now)
  useEffect(() => {
    const ya = () => setT(Date.now())
    const i = setInterval(ya, 30000)
    document.addEventListener("visibilitychange", ya)
    return () => { clearInterval(i); document.removeEventListener("visibilitychange", ya) }
  }, [])
  return t
}

const BORRADOR = "casa-del-sushi-borrador"
export const borrador = {
  leer<T>(): T | null { try { return JSON.parse(localStorage.getItem(BORRADOR) ?? "null") } catch { return null } },
  guardar(x: unknown) { try { localStorage.setItem(BORRADOR, JSON.stringify(x)) } catch { /* sin espacio */ } },
  borrar() { try { localStorage.removeItem(BORRADOR) } catch { /* bloqueado */ } },
}

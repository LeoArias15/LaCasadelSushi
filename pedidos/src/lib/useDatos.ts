import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { almacen, VACIO, type Datos } from "./datos"

/** Lee los datos, los mantiene al dia y aplica los cambios al instante; si no se guardan, los regresa. */
export function useDatos() {
  const [datos, setDatos] = useState<Datos>(VACIO)
  const [listo, setListo] = useState(false)
  const [falla, setFalla] = useState(false)
  const pendientes = useRef(0)
  const cola = useRef<Promise<unknown>>(Promise.resolve())

  const leer = useCallback(async () => {
    if (pendientes.current) return
    try {
      const d = await almacen.cargar()
      if (pendientes.current) return // hubo un cambio mientras leia; se relee al terminar
      setDatos(d); setListo(true); setFalla(false)
    } catch { setFalla(true) }
  }, [])

  useEffect(() => { void leer(); return almacen.escuchar(() => void leer()) }, [leer])

  /** Guarda en orden. Devuelve si se pudo. */
  const guardar = useCallback(async (optimista: (d: Datos) => Datos, accion: () => Promise<void>, callado = false) => {
    pendientes.current++
    setDatos(optimista)
    const w = cola.current.then(accion)
    cola.current = w.catch(() => {})
    let ok = true
    try { await w } catch { ok = false; if (!callado) toast.error("No se guardó. Revisa tu internet e intenta otra vez.") }
    if (--pendientes.current === 0) await leer()
    return ok
  }, [leer])

  return { datos, listo, falla, leer, guardar }
}

// Donde se guardan los pedidos. Con Supabase se comparten en vivo; sin configurar, viven en este navegador.
import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js"
import { AJUSTES, RECETA, type Ajustes, type Conteo, type Existencias, type Pedido } from "./negocio"

export interface Datos { pedidos: Pedido[]; existencias: Record<string, Existencias>; ajustes: Ajustes }
export const VACIO: Datos = { pedidos: [], existencias: {}, ajustes: AJUSTES }

export interface Almacen {
  cargar(): Promise<Datos>
  /** Avisa cuando otro dispositivo cambia algo. */
  escuchar(cambio: () => void): () => void
  crear(p: Pedido): Promise<void>
  cambiar(id: string, c: Partial<Pedido>): Promise<void>
  marcar(id: string, clave: string, hecho: boolean): Promise<void>
  borrar(id: string): Promise<void>
  contar(dia: string, que: "placas" | "salsa", c: Conteo): Promise<void>
  ajustar(a: Ajustes): Promise<void>
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const llave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const GUARDADA = "casa-del-sushi-clave"
/** La clave llega en el enlace (#k=...) y se recuerda en el dispositivo. La base la revisa en cada consulta. */
function leerClave() {
  const k = new URLSearchParams(location.hash.slice(1)).get("k")?.trim()
  try { if (k) localStorage.setItem(GUARDADA, k); return k || localStorage.getItem(GUARDADA) || "" } catch { return k || "" }
}
export const clave = leerClave()
export const enlace = `${location.origin}/#k=${encodeURIComponent(clave)}`
/** Acepta el codigo solo o el enlace completo. */
export function usarClave(texto: string) {
  const k = texto.includes("k=") ? new URLSearchParams(texto.slice(texto.indexOf("k="))).get("k") ?? "" : texto.trim()
  location.hash = "k=" + encodeURIComponent(k.trim())
  location.reload()
}
export const sb: SupabaseClient | null = url && llave
  ? createClient(url, llave, { global: { headers: { "x-cocina": encodeURIComponent(clave) } }, auth: { persistSession: false, autoRefreshToken: false } })
  : null

const LLAVE = "casa-del-sushi-pedidos"
function local(): Almacen {
  const lee = (): Datos => { const t = localStorage.getItem(LLAVE); return t ? { ...VACIO, ...JSON.parse(t) } : structuredClone(VACIO) }
  const cambia = async (f: (d: Datos) => void) => { const d = lee(); f(d); localStorage.setItem(LLAVE, JSON.stringify(d)) }
  const en = (d: Datos, id: string) => { const p = d.pedidos.find((x) => x.id === id); if (!p) throw new Error("Pedido no encontrado"); return p }
  return {
    cargar: async () => lee(),
    escuchar(f) { const h = (e: StorageEvent) => { if (e.key === LLAVE) f() }; addEventListener("storage", h); return () => removeEventListener("storage", h) },
    crear: (p) => cambia((d) => { d.pedidos = [...d.pedidos.filter((x) => x.id !== p.id), p] }),
    cambiar: (id, c) => cambia((d) => { Object.assign(en(d, id), c) }),
    marcar: (id, k, si) => cambia((d) => { const p = en(d, id); p.hechos = p.hechos.filter((x) => x !== k).concat(si ? [k] : []) }),
    borrar: (id) => cambia((d) => { d.pedidos = d.pedidos.filter((x) => x.id !== id) }),
    contar: (dia, q, c) => cambia((d) => { d.existencias[dia] = { ...d.existencias[dia], [q]: c } }),
    ajustar: (a) => cambia((d) => { d.ajustes = a }),
  }
}

function enLinea(db: SupabaseClient): Almacen {
  let canal: RealtimeChannel | undefined
  const ok = async (q: PromiseLike<{ error: unknown }>) => {
    const { error } = await q
    if (error) throw error
    // Solo avisa "algo cambio", sin datos; cada celular vuelve a leer
    if (canal?.state === "joined") void canal.send({ type: "broadcast", event: "cambio", payload: {} })
  }
  // Sin "hechos" (vive en su propia tabla) ni "id"
  const fila = (c: Partial<Pedido>) => { const { hechos: _h, id: _i, ...r } = c; return r }
  return {
    async cargar() {
      const [p, e, a] = await Promise.all([
        db.from("cocina_pedidos").select("*, cocina_hechos(clave)").order("dia", { ascending: false }).limit(800),
        db.from("cocina_existencias").select("*").order("dia", { ascending: false }).limit(200),
        db.from("cocina_ajustes").select("*").eq("id", 1).maybeSingle(),
      ])
      const error = p.error ?? e.error ?? a.error
      if (error) throw error
      const existencias: Datos["existencias"] = {}
      for (const x of e.data ?? []) existencias[x.dia] = { ...existencias[x.dia], [x.que]: { v: Number(x.v), u: Number(x.u) } }
      return {
        pedidos: (p.data ?? []).map(({ cocina_hechos, ...x }) => ({
          ...x, envio: Number(x.envio), total: x.total == null ? null : Number(x.total), creado: Number(x.creado),
          hechos: (cocina_hechos as { clave: string }[]).map((h) => h.clave),
        })) as Pedido[],
        existencias,
        ajustes: a.data ? { precios: a.data.precios ?? {}, ocultos: a.data.ocultos ?? [], receta: { ...RECETA, ...a.data.receta } } : AJUSTES,
      }
    },
    escuchar(f) {
      let t: ReturnType<typeof setTimeout>
      const pronto = () => { clearTimeout(t); t = setTimeout(f, 120) }
      const visible = () => { if (!document.hidden) pronto() }
      const c = db.channel(`cocina-${clave}`).on("broadcast", { event: "cambio" }, pronto)
      c.subscribe((s) => { if (s === "SUBSCRIBED") pronto() })
      canal = c
      // Los celulares cortan la conexion al bloquearse: se vuelve a leer al regresar y cada 10 s
      const cada = setInterval(visible, 10000)
      document.addEventListener("visibilitychange", visible)
      addEventListener("online", pronto)
      return () => { clearTimeout(t); clearInterval(cada); document.removeEventListener("visibilitychange", visible); removeEventListener("online", pronto); void db.removeChannel(c) }
    },
    crear: (p) => ok(db.from("cocina_pedidos").upsert({ id: p.id, ...fila(p) })),
    cambiar: (id, c) => ok(db.from("cocina_pedidos").update(fila(c)).eq("id", id).select("id").single()),
    marcar: (id, clave, si) => ok(si
      ? db.from("cocina_hechos").upsert({ pedido_id: id, clave }, { ignoreDuplicates: true })
      : db.from("cocina_hechos").delete().eq("pedido_id", id).eq("clave", clave)),
    borrar: (id) => ok(db.from("cocina_pedidos").delete().eq("id", id)),
    contar: (dia, que, c) => ok(db.from("cocina_existencias").upsert({ dia, que, ...c })),
    ajustar: (a) => ok(db.from("cocina_ajustes").upsert({ id: 1, ...a })),
  }
}

export const almacen: Almacen = sb ? enLinea(sb) : local()

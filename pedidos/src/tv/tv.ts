// Vista para la tele: pedidos por entregar, del mas proximo al ultimo, acomodados en columnas sin tener que mover nada.
import "./polis"
import { AJUSTES, avisoHora, calcula, cuantas, diaInicial, diaLargo, etiquetas, guarniciones, hora12, medios, MENU, nombrePieza, piezas, porHora, pesos, porPersona, RECETA, SIN_PERSONA, sumaLineas, TIPOS, totalDe, type Ajustes, type Linea, type Pedido, type Pieza, type Tipo } from "../lib/negocio"

declare const __LLAVE__: string
const GUARDADA = "casa-del-sushi-clave"
const CADA = 5000, GIRA = 12000
const $ = (id: string) => document.getElementById(id) as HTMLElement
const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";")

let clave = ""
try { clave = localStorage.getItem(GUARDADA) || "" } catch { /* sin memoria */ }
const enHash = /[#&]k=([^&]+)/.exec(location.hash)
if (enHash) { clave = decodeURIComponent(enHash[1]); recuerda() }
function recuerda() { try { localStorage.setItem(GUARDADA, clave) } catch { /* sin memoria */ } }

let desfase = 0 // el reloj de la tele puede estar mal: se usa la hora del servidor
// Guadalajara es UTC-6 todo el ano: se compensa si la tele tiene otra zona horaria
const ahora = () => Date.now() + desfase + (new Date().getTimezoneOffset() - 360) * 60000

function pide(ruta: string, cuerpo: string | null, listo: (error: number, datos: unknown) => void) {
  const x = new XMLHttpRequest()
  x.open(cuerpo ? "POST" : "GET", "/sb/rest/v1/" + ruta, true)
  x.timeout = 12000
  x.setRequestHeader("apikey", __LLAVE__)
  x.setRequestHeader("x-cocina", encodeURIComponent(clave))
  if (cuerpo) x.setRequestHeader("Content-Type", "application/json")
  let ya = false
  x.onreadystatechange = () => {
    if (x.readyState !== 4 || ya) return
    ya = true
    let d: unknown = null
    if (x.status >= 200 && x.status < 300) {
      const f = Date.parse(x.getResponseHeader("Date") || "")
      if (f && Math.abs(f - Date.now()) > 90000) desfase = f - Date.now()
      else if (f) desfase = 0
      try { d = JSON.parse(x.responseText) } catch { listo(-1, null); return }
      listo(0, d)
    } else listo(x.status || -1, null)
  }
  x.send(cuerpo)
}

// ---- contenido de cada cuadro ----
let ajustes: Ajustes = AJUSTES
const PAGO = { "": "Falta cobrar", efectivo: "Pagado", transferencia: "Pagado" }
interface Cuadro { cab: string; seguido: string; secciones: string[]; clase: string }

const tags = (x: Pieza) => etiquetas(x).map((e) => ` <em>${esc(e)}</em>`).join("")
const renglon = (n: number | string, t: string, c = "") => `<div class="ren ${c}"><span class="n ${Number(n) > 1 ? "var" : ""}">${n}</span>${t}</div>`

/** Todo lo que lleva el pedido. Lo ya hecho se queda, tachado y en verde. */
function renglones(o: Pedido, lineas: Linea[]) {
  const sueltos: { t: string; n: number; h: boolean }[] = []
  let charolas = ""
  for (const l of lineas) {
    const van = piezas({ items: [l], st: o.st, hechos: o.hechos })
    if (!van.length) continue
    if (l.p === "charola" && van.every((x) => tags(x) === tags(van[0]) && x.hecho === van[0].hecho)) {
      // Todos los rollos van igual: no hace falta listar los cuatro
      charolas += renglon(l.n, `<u>${l.n > 1 ? "Charolas completas" : "Charola completa"}${l.f === "Mixto" ? "" : ` <span class="d">(${esc(l.f ? l.f.toLowerCase() : "fruta sin elegir")})</span>`}</u>${tags(van[0])}`, van[0].hecho ? "ya" : "")
      continue
    }
    const suma = l.p === "charola" ? [] as typeof sueltos : sueltos
    for (const x of van) {
      const t = `<u>${esc(nombrePieza(x))}${x.producto.trae ? ' <span class="d">piezas</span>' : ""}</u>${tags(x)}`, y = suma.find((s) => s.t === t && s.h === x.hecho)
      if (y) y.n += x.cantidad
      else suma.push({ t, n: x.cantidad, h: x.hecho })
    }
    if (l.p === "charola") charolas += renglon(l.n, `Charola: ${suma.map((s) => `<span class="${s.h ? "ya" : ""}">${s.n > 1 ? s.n + " " : ""}${s.t}</span>`).join(", ")}`)
  }
  return charolas + sueltos.map((s) => renglon(s.n, s.t, s.h ? "ya" : "")).join("")
}

function cuadro(o: Pedido): Cuadro {
  const ps = piezas(o), hay = cuantas(ps), faltan = cuantas(ps.filter((x) => !x.hecho)), gs = guarniciones(o)
  const lista = !faltan && gs.every((g) => g.hecho), a = avisoHora(o, ahora())
  const grupo = o.items.some((l) => l.quien)
  const pil = (s: string, c = "") => `<span class="pil ${c}">${esc(s)}</span>`
  const estado = lista ? pil("Listo para entregar", "ok") : faltan ? pil(`${hay - faltan} de ${hay} hechos`) : pil("Falta guarnición")
  const cab = (sigue: boolean) => `<div class="cab"><table><tr><td class="nom">${esc(o.nombre)}</td><td class="hora">${o.hora ? esc(hora12(o.hora)) : "Sin hora"}</td></tr></table>`
    + (sigue ? `<div class="inf">${pil("Continúa")}</div>` : `<div class="inf">${estado}${a ? pil(a.texto, a.tarde ? "mal" : "ya") : ""}</div><div class="pre ${o.pago ? "si" : ""}"><b>${pesos(totalDe(o, ajustes))}</b> ${PAGO[o.pago]} <span>${o.tipo === "d" ? "A domicilio" : "Recoge"}</span></div>`) + "</div>"
  const secciones: string[] = []
  if (o.nota) secciones.push(`<div class="not">${esc(o.nota)}</div>`)
  for (const g of porPersona(o.items)) {
    const gu = gs.find((x) => x.quien === g.quien)
    const r = renglones(o, g.cosas) + (gu ? renglon("", "<u>Guarnición</u>", gu.hecho ? "gua ya" : "gua") : "")
    if (r) secciones.push(`<div class="sec">${grupo ? `<div class="quien"><span>${pesos(sumaLineas(g.cosas, ajustes))}</span>${esc(g.quien || SIN_PERSONA)}</div>` : ""}${r}</div>`)
  }
  return { cab: cab(false), seguido: cab(true), secciones, clase: lista ? "lista" : a ? (a.tarde ? "tarde" : "pronto") : "" }
}

// ---- acomodo ----
const zona = $("zona")
let paginas = 1, pagina = 0

/** Mide cada parte y llena columnas en orden. Un pedido largo se parte entre personas, nunca a media persona. */
function acomoda(cuadros: Cuadro[], tam: number, columnas: number) {
  const W = zona.clientWidth, H = zona.clientHeight, sep = Math.round(W * 0.007)
  const ancho = Math.floor((W - sep * (columnas - 1)) / columnas), borde = Math.ceil(tam * 0.24), fondo = Math.ceil(tam * 0.5) + borde
  const regla = document.createElement("div")
  regla.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${ancho - borde}px;font-size:${tam}px`
  regla.innerHTML = cuadros.map((c) => [c.cab, c.seguido, ...c.secciones].map((h) => `<div class="at">${h}</div>`).join("")).join("")
  zona.appendChild(regla)
  const altos: number[] = []
  for (let i = 0; i < regla.children.length; i++) altos.push(Math.ceil(regla.children[i].getBoundingClientRect().height))
  zona.removeChild(regla)
  let col = 0, y = 0, k = 0, cabe = true
  const hojas: string[] = [""]
  const salta = () => { col++; y = 0; if (col % columnas === 0) hojas.push("") }
  const pon = (html: string, alto: number, clase: string) => {
    hojas[hojas.length - 1] += `<div class="car ${clase}" style="left:${(col % columnas) * (ancho + sep)}px;top:${y}px;width:${ancho}px;height:${Math.min(alto, H - y)}px">${html}</div>`
    y += alto + sep
  }
  for (const c of cuadros) {
    const hc = altos[k], hs = altos[k + 1], h = altos.slice(k + 2, k + 2 + c.secciones.length)
    k += 2 + c.secciones.length
    const todo = hc + h.reduce((s, n) => s + n, 0) + fondo
    if (y && y + todo > H && (todo <= H || y + hc + (h[0] || 0) + fondo > H)) salta()
    let html = c.cab, alto = hc
    c.secciones.forEach((s, i) => {
      if (y + alto + h[i] + fondo > H) {
        if (i) { pon(html, alto + fondo, c.clase); salta(); html = c.seguido; alto = hs }
        if (y + alto + h[i] + fondo > H) cabe = false
      }
      html += s; alto += h[i]
    })
    pon(html, alto + fondo, c.clase)
  }
  return { hojas, cabe }
}

function dibuja(cuadros: Cuadro[]) {
  const W = zona.clientWidth
  // De letra grande a chica: la primera con la que todo cabe en una pantalla. Si ni asi, varias pantallas que van girando.
  const chica = W * 0.0125
  let mejor = null as null | ReturnType<typeof acomoda>, usado = chica
  for (const f of [2.1, 1.9, 1.7, 1.55, 1.4, 1.28, 1.17, 1.08, 1, 0.92]) {
    const tam = chica * f, columnas = Math.max(2, Math.min(5, Math.floor(W / (tam * 15.5))))
    const r = acomoda(cuadros, tam, columnas)
    if (r.cabe && (r.hojas.length === 1 || f === 0.92)) { mejor = r; usado = tam; break }
    if (f === 0.92) { mejor = r; usado = tam }
  }
  paginas = mejor!.hojas.length
  if (pagina >= paginas) pagina = 0
  zona.innerHTML = mejor!.hojas.map((h) => `<div class="pag" style="font-size:${usado}px">${h}</div>`).join("")
  muestra()
}
function muestra() {
  for (let i = 0; i < zona.children.length; i++) (zona.children[i] as HTMLElement).style.display = i === pagina ? "block" : "none"
  $("pie").hidden = paginas < 2
  $("cual").textContent = `Pantalla ${pagina + 1} de ${paginas}`
}
const gira = (n: number) => { if (paginas > 1) { pagina = (pagina + n + paginas) % paginas; muestra() } }
let turno = setInterval(() => gira(1), GIRA)
/** Si alguien la cambia a mano, se queda ahi un minuto antes de volver a girar sola. */
let quieta = 0
function amano(n: number) {
  gira(n); clearInterval(turno); clearTimeout(quieta)
  quieta = window.setTimeout(() => { gira(1); turno = setInterval(() => gira(1), GIRA) }, 60000)
}
// Flechas, canal +/- (33 y 34) y la ruedita del control
const TECLAS: Record<number, number> = { 37: -1, 38: -1, 33: -1, 39: 1, 40: 1, 34: 1 }
window.addEventListener("keydown", (e) => {
  const n = TECLAS[e.keyCode]
  if (!$("entra").hidden || !n || paginas < 2) return
  e.preventDefault(); e.stopPropagation(); amano(n)
}, true)
let ultima = 0
window.addEventListener("wheel", (e) => {
  if (!e.deltaY || paginas < 2 || Date.now() - ultima < 500) return
  ultima = Date.now(); amano(e.deltaY > 0 ? 1 : -1)
})
$("ant").addEventListener("click", () => amano(-1))
$("sig").addEventListener("click", () => amano(1))

// ---- datos ----
let pedidos: Pedido[] | null = null, antes = "", dia = "", fallas = 0, vuelta = 0

function pinta(forzar = false) {
  if (!pedidos) return
  dia = diaInicial(pedidos, new Date(ahora()))
  const hoy = pedidos.filter((o) => o.dia === dia && o.st !== "c"), pen = hoy.filter((o) => o.st === "p").sort(porHora)
  const c = calcula(hoy, {}, RECETA), cuadros = pen.map(cuadro), firma = JSON.stringify(cuadros) + dia + [c.hechos, c.porHacer]
  if (!forzar && firma === antes) return
  antes = firma
  const gua = pen.reduce((s, o) => s + guarniciones(o).filter((g) => !g.hecho).length, 0)
  const n = (v: number | string, t: string, k = "") => `<div class="${k}"><b>${v}</b><span>${esc(t)}</span></div>`
  $("cuentas").innerHTML = n(pen.length, pen.length === 1 ? "pedido" : "pedidos", "pri") + n(c.hechos, `de ${c.hechos + c.porHacer} sushis hechos`, "gua") + n(c.porHacer, "por hacer", "pri")
    + (Object.keys(TIPOS) as Tipo[]).filter((t) => c.falta[t]).map((t) => n(medios(c.falta[t]!), TIPOS[t])).join("")
    + MENU.filter((p) => c.otros[p.nombre]).map((p) => n(c.otros[p.nombre], p.nombre)).join("") + (gua ? n(gua, gua === 1 ? "guarnición" : "guarniciones", "gua") : "")
  if (pen.length) dibuja(cuadros)
  else { paginas = 1; pagina = 0; $("pie").hidden = true; zona.innerHTML = `<div id="vacio">${hoy.length ? "Todo entregado" : "Sin pedidos por entregar"}</div>` }
}
function reloj() {
  const d = new Date(ahora()), h = d.getHours(), m = d.getMinutes()
  $("reloj").innerHTML = `${h % 12 || 12}:${m < 10 ? "0" : ""}${m} ${h < 12 ? "am" : "pm"}<small>${dia ? esc(diaLargo(dia)) : ""}</small>`
}
/** Los precios casi no cambian: se leen al entrar y cada minuto. */
function leePrecios(sigue: () => void) {
  pide("cocina_ajustes?select=precios&id=eq.1", null, (error, d) => {
    const f = (d as { precios: Record<string, number> }[] | null)?.[0]
    if (!error) ajustes = { ...AJUSTES, precios: f?.precios ?? {} }
    if (error && !vuelta) setTimeout(() => leePrecios(sigue), 3000) // sin precios no se muestra un total equivocado
    else sigue()
  })
}
function lee() {
  if (vuelta++ % 12 === 0 && vuelta > 1) leePrecios(() => {})
  const d = new Date(ahora() - 36 * 3600000), dos = (n: number) => (n < 10 ? "0" : "") + n
  // Solo lo que se muestra: ni telefonos ni direcciones llegan a la tele
  pide(`cocina_pedidos?select=id,nombre,dia,hora,tipo,nota,items,st,creado,envio,total,pago,cocina_hechos(clave)&dia=gte.${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}&order=dia&limit=500`, null, (error, datos) => {
    setTimeout(lee, CADA)
    fallas = error ? fallas + 1 : 0
    $("mal").hidden = fallas < 3
    $("mal").textContent = "Sin conexión. Lo que ves puede estar atrasado; se vuelve a intentar solo."
    if (error) return
    pedidos = (datos as (Pedido & { cocina_hechos: { clave: string }[] })[]).map((o) => ({ ...o, dir: "", tel: "", envio: Number(o.envio), total: o.total == null ? null : Number(o.total), creado: Number(o.creado), hechos: o.cocina_hechos.map((h) => h.clave) }))
    pinta(); reloj()
  })
}
function entra() {
  if (!clave) return pregunta("Escribe el código de la cocina")
  zona.innerHTML = '<div id="vacio">Cargando pedidos</div>'
  pide("rpc/es_cocina", "{}", (error, si) => {
    if (error) { zona.innerHTML = `<div id="vacio">No se pudo conectar (${error}).<br>Se intenta otra vez solo.</div>`; setTimeout(entra, 6000); return }
    if (!si) return pregunta("Ese código no es válido. Escríbelo otra vez.")
    recuerda(); $("entra").hidden = true; leePrecios(lee)
    // Las letras se piden hasta que hay texto: se vuelve a medir cuando ya llegaron
    for (const ms of [1200, 3500, 9000]) setTimeout(() => pinta(true), ms)
  })
}
function pregunta(t: string) { $("dice").textContent = t; $("entra").hidden = false; ($("cod") as HTMLInputElement).focus() }
$("entra").addEventListener("submit", (e) => {
  e.preventDefault()
  const v = ($("cod") as HTMLInputElement).value.replace(/\s/g, "")
  if (v) { clave = v.toLowerCase(); $("entra").hidden = true; entra() }
})
function mide() { document.documentElement.style.fontSize = Math.max(8, window.innerWidth / 100) + "px"; pinta(true) }
let espera = 0
window.addEventListener("resize", () => { clearTimeout(espera); espera = window.setTimeout(mide, 200) })

mide(); reloj(); setInterval(() => { reloj(); pinta() }, 15000)
entra()

import type { ReactNode } from "react"
import type { Tipo } from "@/lib/negocio"

const FUERA: Record<Tipo, [string, ReactNode]> = {
  C: ["#173a30", null],
  E: ["#d99a3d", <circle cx="30" cy="30" r="24" fill="none" stroke="#a96a1c" strokeWidth="4" strokeDasharray="2 5" />],
  P: ["#fff6df", <><circle cx="30" cy="30" r="26.5" fill="none" stroke="#cdbf9c" /><circle cx="30" cy="30" r="21" fill="#173a30" /></>],
  F: ["#e8455a", <><path d="M30 30 6.6 43.5A27 27 0 0 0 53.4 43.5Z" fill="#f3cc5c" /><path d="M30 30V3A27 27 0 0 1 53.4 43.5Z" fill="#9ccb62" /></>],
  M: ["#ff9a76", <circle cx="30" cy="30" r="23" fill="none" stroke="#fff" strokeWidth="8" strokeDasharray="5 9" />],
}

/** Corte de rollo dibujado, uno por tipo. */
export function Rollo({ tipo, className }: { tipo: Tipo; className?: string }) {
  const [color, detalle] = FUERA[tipo]
  return (
    <svg viewBox="0 0 60 60" className={className} aria-hidden="true">
      <circle cx="30" cy="30" r="27" fill={color} />
      {detalle}
      <circle cx="30" cy="30" r="19" fill="#fffdf6" />
      <circle cx="25" cy="27" r="7" fill="#8fbf5a" />
      <circle cx="35" cy="26" r="6" fill="#ff8a4c" />
      <circle cx="30" cy="36" r="7" fill="#ffb7a3" />
    </svg>
  )
}

export function Titulo({ kanji, children }: { kanji: string; children: ReactNode }) {
  return (
    <h2 className="flex flex-1 items-center gap-2.5 font-brocha text-2xl leading-tight">
      <span className="kanji" lang="ja" aria-hidden="true">{kanji}</span>
      {children}
    </h2>
  )
}

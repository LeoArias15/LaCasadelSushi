// Basado en NumberTicker de Magic UI (MIT). Se le agrego "formato" para medios rollos y pesos.
import { useEffect, useRef } from "react"
import { useMotionValue, useReducedMotion, useSpring } from "motion/react"
import { cn } from "@/lib/utils"

interface Props {
  value: number
  formato?: (n: number) => string
  className?: string
}

const entero = (n: number) => String(Math.round(n))

export function NumberTicker({ value, formato = entero, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const quieto = useReducedMotion()
  const mv = useMotionValue(0)
  const resorte = useSpring(mv, { damping: 32, stiffness: 190 })

  useEffect(() => {
    if (quieto) {
      resorte.jump(value)
      if (ref.current) ref.current.textContent = formato(value)
    } else mv.set(value)
  }, [mv, resorte, value, quieto, formato])

  useEffect(
    () =>
      resorte.on("change", (n) => {
        if (ref.current) ref.current.textContent = formato(Math.max(0, n))
      }),
    [resorte, formato]
  )

  return (
    <span className={cn("inline-block tabular-nums", className)}>
      <span className="sr-only">{formato(value)}</span>
      <span ref={ref} aria-hidden="true">{formato(0)}</span>
    </span>
  )
}

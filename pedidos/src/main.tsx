import "@fontsource/kaisei-decol/700.css"
import "@fontsource/zen-kaku-gothic-new/500.css"
import "@fontsource/zen-kaku-gothic-new/700.css"
import "@fontsource/zen-kaku-gothic-new/900.css"
import "./index.css"
import { MotionConfig } from "motion/react"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { Toaster } from "sonner"
import { Acceso } from "@/components/Acceso"
import { App } from "./App"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <Acceso>{(salir) => <App salir={salir} />}</Acceso>
      <Toaster position="top-center" visibleToasts={1} toastOptions={{ style: { background: "#f7f4ef", color: "#111113", border: "2px solid #ff5157", borderRadius: 14, fontFamily: "inherit", fontSize: 15, fontWeight: 700 }, actionButtonStyle: { background: "#111113", color: "#fff", minHeight: 36, padding: "0 14px", fontSize: 15 } }} />
    </MotionConfig>
  </StrictMode>
)

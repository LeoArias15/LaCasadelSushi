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
      <Acceso><App /></Acceso>
      <Toaster position="bottom-center" offset={{ bottom: 100 }} mobileOffset={{ bottom: 104 }} visibleToasts={1} toastOptions={{ style: { background: "#212124", color: "#f7f4ef", border: "2px solid #ff5157", borderRadius: 14, fontFamily: "inherit", fontSize: 15, fontWeight: 700 }, actionButtonStyle: { background: "#ff5157", color: "#160203", minHeight: 36, padding: "0 14px", fontSize: 15 } }} />
    </MotionConfig>
  </StrictMode>
)

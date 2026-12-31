// Arma public/tv/tv.js en ES5: la tele (LG webOS 3, Chrome 38) no entiende JavaScript moderno.
import { transformAsync } from "@babel/core"
import { parse } from "acorn"
import { build } from "esbuild"
import { existsSync, readFileSync } from "node:fs"

const env = { ...process.env }
for (const f of [".env", ".env.local"]) if (existsSync(f)) for (const l of readFileSync(f, "utf8").split("\n")) {
  const m = l.match(/^\s*(VITE_\w+)\s*=\s*(.*?)\s*$/)
  if (m && !process.env[m[1]]) env[m[1]] = m[2]
}
const babel = {
  name: "babel",
  setup(b) {
    b.onLoad({ filter: /[\\/]src[\\/].*\.ts$/ }, async ({ path }) => {
      const r = await transformAsync(readFileSync(path, "utf8"), {
        filename: path, configFile: false, babelrc: false,
        presets: [["@babel/preset-env", { targets: { chrome: "38" }, modules: false }], "@babel/preset-typescript"],
      })
      return { contents: r.code, loader: "js" }
    })
  },
}
await build({
  entryPoints: ["src/tv/tv.ts"], outfile: "public/tv/tv.js", bundle: true, format: "iife", target: "es5", charset: "ascii", minify: true, plugins: [babel],
  define: { __LLAVE__: JSON.stringify(env.VITE_SUPABASE_ANON_KEY ?? "") },
})
parse(readFileSync("public/tv/tv.js", "utf8"), { ecmaVersion: 5 }) // truena aqui si se cuela sintaxis nueva
console.log("tv.js listo en ES5")

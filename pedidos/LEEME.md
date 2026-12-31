# Pedidos, La Casa del Sushi

App interna para capturar pedidos y saber qué falta hacer: sushis, placas de Philadelphia y salsa.

## Probarla en tu compu

Necesitas Node 22 o más nuevo.

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`. Así, sin configurar nada, los pedidos se guardan **solo en ese navegador**. No los comparte y se pierden si borras los datos del navegador.

## Compartir los pedidos entre celulares (Supabase)

1. En Supabase abre **SQL Editor**, pega todo `supabase/esquema.sql` y dale **Run**. Crea tablas nuevas que empiezan con `cocina_`; no toca las de la app anterior.
2. Quita los guiones a las últimas líneas de `esquema.sql`, pon una clave larga y al azar (solo letras y números) y corre esa parte.
3. El enlace de la cocina es `https://tu-pagina/#k=TU-CLAVE`. Se abre una vez en cada celular. Quien lo tenga puede ver y cambiar pedidos: compártelo solo con la cocina. Si se filtra, repite el paso 2 con otra clave.
4. Copia `.env.example` como `.env` y llena la URL y la llave **anon / publishable** (Settings > API). Nunca pongas la `service_role`.
5. Reinicia `npm run dev` y abre el enlace.

Los pedidos que hayas capturado antes de conectar Supabase no se pasan solos. Conéctalo antes de empezar.

## Subirla a Vercel

Sube la carpeta a un repo, impórtala en Vercel (detecta Vite solo) y agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en **Environment Variables** antes de publicar. Si las agregas después, vuelve a desplegar.

En el celular: menú del navegador > **Agregar a pantalla de inicio**. La app necesita internet para abrir.

## Vista para la tele

`/tv` muestra los pedidos por entregar en cuadros, por hora de entrega. La primera vez pide el código de la cocina. Está hecha en ES5 (`src/tv/tv.ts`, `public/tv.html`) porque la LG con webOS 3 trae Chrome 38, donde la app normal no abre. `vercel.json` pasa `/sb` a Supabase: si cambias de proyecto, cambia ahí la dirección.

## Cómo hace las cuentas

- **Combinado:** medio rollo de cada tipo. **Charola:** 1 California, 1 Empanizado, 1 Philadelphia y 1 de Frutas.
- **Placas:** una por cada Philadelphia o Frutas, media en los combinados. Las que tienes listas bajan al palomear el sushi.
- **Salsa:** una tanda rinde 25 sushis. La charola cuenta como 4. Yakimeshi, primaveras y Bola Gohan no cuentan. Se redondea hacia arriba a media tanda y lo que tienes baja al entregar.
- **Bases:** California lleva el alga por fuera; los demás, por dentro. "Sin alga" en la nota se cuenta aparte. Los combinados y mitad y mitad suman medio.
- **Proteína:** todo es de camarón salvo que se elija otra en el artículo.
- **Guarnición:** una por pedido, o por persona en los de grupo.
- **Rollitos:** cada orden trae 2 piezas. Se captura y se cobra por orden; la cocina ve piezas.
- **Madrugada:** una entrega antes de las 5 am cuenta como del final de esa noche.
- **Total entregado:** queda fijo aunque después cambies precios.

Precios y receta se cambian en la pestaña **Precios**. Para agregar un producto, edita `MENU` en `src/lib/negocio.ts`.

## Comandos

`npm test` prueba las cuentas. `npm run build` genera la versión final en `dist`.

## Hecho con

React, Vite, Tailwind CSS, Supabase, Motion, componentes de shadcn/ui (MIT), NumberTicker de Magic UI (MIT) e íconos de Lucide (ISC).

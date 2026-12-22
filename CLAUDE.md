# Liga Inversa

Juego de navegador de criaturas originales (Kurimons). Idioma de trabajo: español, explicado sin tecnicismos.

## Publicación
- El propietario ha autorizado subir cada cambio terminado directamente a `main` (dado el 2026-12-22). No hace falta preguntar.
- Cada push a `main` publica en https://j5reyescolab-sys.github.io/liga-inversa/
- Antes de subir: `cd client && npm install && npm run build`. No incluir en el commit los cambios que `npm install` haga en `package-lock.json` si no se añadió ninguna dependencia.

## Reglas del juego pedidas
- Free to play, sin pay-to-win; solo donación voluntaria sin ventajas.
- Universo propio: sin nombres ni arte de Pokémon.
- Combate automático y simultáneo, sin turnos. Daño por tipos con tope x2.
- La historia inicial no se puede saltar.
- Dos monedas: oro (mejorar y comprar) y gemas (escasas; abren posibilidades gimnasio a gimnasio). Nada de miles de gemas salvo al final del juego. Cuanto más aguante la Liga, más oro y gemas.
- Progresión: los Kurimons se consiguen explorando zonas y capturándolos; los gimnasios y zonas se abren según los aspirantes atendidos. Cada fortificación es un combate real antes del líder.
- Las partidas guardadas nunca se reinician: los cambios de datos van en `client/src/persistence/migrate.ts`.

## Comprobaciones (desde `client/`)
- `npx tsx tools/verify.ts` (reglas), `tools/balance.ts` y `tools/extremes.ts` (equilibrio).

## Vista previa (pedida el 2026-12-22)
- Después de cada cambio en el juego, enseñar una vista previa para que se pueda probar, además del enlace publicado.
- Desde `client/`: `npm run build && node tools/preview.mjs <scratchpad>/vista-previa.html`, y enviarla con SendUserFile (`display: render`). Usa una partida aparte de la real.

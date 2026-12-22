// Vista previa: mete todo el juego (con sus dibujos) en un solo archivo que se puede abrir y probar.
// Uso (tras `npm run build`): `node tools/preview.mjs [salida.html]`
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const out = process.argv[2] ?? 'preview.html';
const asset = (ext) => readFileSync(`dist/assets/${readdirSync('dist/assets').find((f) => f.endsWith(ext))}`, 'utf8');
const images = Object.fromEntries(
  readdirSync('dist/kurimons').map((f) => [f, `data:image/webp;base64,${readFileSync(`dist/kurimons/${f}`).toString('base64')}`]),
);
// La dirección de cada dibujo se cambia por el dibujo incrustado.
const js = asset('.js').replace(/`\.\/kurimons\/\$\{String\((\w+)\)\.padStart\(3,`0`\)\}\.webp`/, (_, n) => `window.__KURI[String(${n}).padStart(3,'0')+'.webp']`);
if (!js.includes('window.__KURI')) throw new Error('No encuentro dónde se cargan los dibujos');
// La vista previa usa su propia partida para no tocar la de verdad.
const own = js.replaceAll('liga-inversa:save:', 'liga-inversa:preview:');
const safe = (code) => code.replace(/<\/script/gi, '<\\/script');
writeFileSync(out, `<!doctype html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>Vista previa — Liga Inversa</title><style>${asset('.css')}</style></head>
<body><div id="root"></div>
<script>window.__KURI=${JSON.stringify(images)};</script>
<script type="module">${safe(own)}</script></body></html>`);
console.log(out);

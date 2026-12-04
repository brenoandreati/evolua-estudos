// Gera worker/arquivos.ts com os arquivos de dist/ (em base64) para irem dentro do _worker.js.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
};
const IGNORAR = /(_headers|cyrillic|greek|vietnamese)/; // só as fontes com acentos do português
const arquivos = {};
function andar(dir) {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) andar(p);
    else if (!IGNORAR.test(nome)) arquivos['/' + relative('dist', p)] = { tipo: TIPOS[extname(p)] ?? 'application/octet-stream', b64: readFileSync(p).toString('base64') };
  }
}
andar('dist');
writeFileSync('worker/arquivos.ts', `// Gerado por scripts/embutir.mjs — não editar.\nexport const ARQUIVOS: Record<string, { tipo: string; b64: string }> = ${JSON.stringify(arquivos)};\n`);
console.log(Object.keys(arquivos).join('\n'));

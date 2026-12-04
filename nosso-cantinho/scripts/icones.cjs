// Gera os ícones do app (favicon SVG e PNGs para iPhone/Android) com o desenho das mãos em coração.
// Uso: node scripts/icones.cjs  (precisa do Playwright com Chromium)
const { chromium } = require('playwright');
const { writeFileSync } = require('node:fs');

const MAOS = 'M19.414 14.414C21 12.828 22 11.5 22 9.5a5.5 5.5 0 0 0-9.591-3.676.6.6 0 0 1-.818.001A5.5 5.5 0 0 0 2 9.5c0 2.3 1.5 4 3 5.5l5.535 5.362a2 2 0 0 0 2.879.052 2.12 2.12 0 0 0-.004-3 2.124 2.124 0 1 0 3-3 2.124 2.124 0 0 0 3.004 0 2 2 0 0 0 0-2.828l-1.881-1.882a2.41 2.41 0 0 0-3.409 0l-1.71 1.71a2 2 0 0 1-2.828 0 2 2 0 0 1 0-2.828l2.823-2.762';

// escala = tamanho do desenho em relação ao quadrado; raio = cantos (0 para iPhone/Android, que arredondam sozinhos)
function svg(escala, raio) {
  const lado = 24 / escala;
  const o = -(lado - 24) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o} ${o} ${lado} ${lado}"><rect x="${o}" y="${o}" width="${lado}" height="${lado}" rx="${raio * lado}" fill="#8FA98B"/><path d="${MAOS}" fill="none" stroke="#FFFDF8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

writeFileSync('public/favicon.svg', svg(0.72, 0.25) + '\n');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [nome, tam, escala] of [['apple-touch-icon.png', 180, 0.62], ['icone-192.png', 192, 0.62], ['icone-512.png', 512, 0.62], ['icone-maskable-512.png', 512, 0.5]]) {
    await p.setViewportSize({ width: tam, height: tam });
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${tam}px;height:${tam}px}</style>${svg(escala, 0)}`);
    await p.screenshot({ path: `public/${nome}` });
  }
  await b.close();
})();

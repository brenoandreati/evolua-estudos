// Publica na Cloudflare Pages num único envio: o _worker.js já traz o site embutido (veja worker/index.ts).
// Uso: CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npm run publicar
import { readFileSync } from 'node:fs';

const conta = process.env.CLOUDFLARE_ACCOUNT_ID;
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!conta || !token) throw new Error('Defina CLOUDFLARE_ACCOUNT_ID e CLOUDFLARE_API_TOKEN.');

const form = new FormData();
form.set('manifest', '{}');
form.set('branch', 'main');
form.set('_worker.js', new Blob([readFileSync('.publicar/_worker.js')], { type: 'application/javascript+module' }), '_worker.js');

const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${conta}/pages/projects/cantinho-do-casal/deployments`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
  body: form,
});
const j = await r.json();
if (!j.success) throw new Error(JSON.stringify(j.errors));
console.log('Publicado:', j.result.url, '→ https://cantinho-do-casal.pages.dev');

// Ponto de entrada único (modo "_worker.js" da Cloudflare Pages): as rotas /api e os arquivos do site,
// que vão embutidos no próprio código. Assim a publicação é um único envio, sem upload separado de arquivos.
import { onRequest as middleware } from '../functions/api/_middleware';
import { onRequestPost as login } from '../functions/api/login';
import { onRequestPost as logout } from '../functions/api/logout';
import { onRequestGet as me } from '../functions/api/me';
import { onRequestGet as listar, onRequestPost as criar } from '../functions/api/tasks/index';
import { onRequestDelete as excluir, onRequestPatch as alterar } from '../functions/api/tasks/[id]';
import type { Env, Rota } from '../server/env';
import { erro } from '../server/http';
import { ARQUIVOS } from './arquivos';

function rota(metodo: string, caminho: string): { fn: Rota; params: Record<string, string> } | null {
  const fixas: Record<string, Rota> = {
    'POST /api/login': login,
    'POST /api/logout': logout,
    'GET /api/me': me,
    'GET /api/tasks': listar,
    'POST /api/tasks': criar,
  };
  const fixa = fixas[`${metodo} ${caminho}`];
  if (fixa) return { fn: fixa, params: {} };
  const m = /^\/api\/tasks\/([^/]+)$/.exec(caminho);
  if (m && (metodo === 'PATCH' || metodo === 'DELETE')) {
    return { fn: metodo === 'PATCH' ? alterar : excluir, params: { id: decodeURIComponent(m[1]) } };
  }
  return null;
}

const SEGURANCA = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
};

function decodificar(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function arquivo(caminho: string): Response {
  if (caminho.startsWith('/assets/') && !ARQUIVOS[caminho]) return new Response('Não encontrado', { status: 404 });
  const a = ARQUIVOS[caminho] ?? ARQUIVOS['/index.html'];
  const imutavel = caminho.startsWith('/assets/') && ARQUIVOS[caminho];
  return new Response(decodificar(a.b64), {
    headers: {
      'Content-Type': a.tipo,
      'Cache-Control': imutavel ? 'public, max-age=31536000, immutable' : 'no-cache',
      ...SEGURANCA,
    },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return arquivo(url.pathname === '/' ? '/index.html' : url.pathname);

    const r = rota(request.method, url.pathname);
    const contexto = {
      request,
      env,
      params: r?.params ?? {},
      data: {} as Record<string, unknown>,
      functionPath: url.pathname,
      waitUntil: (p: Promise<unknown>) => ctx.waitUntil(p),
      passThroughOnException: () => {},
      next: async () => (r ? r.fn(contexto as never) : erro('Rota não encontrada.', 404)),
    };
    return middleware(contexto as never);
  },
};

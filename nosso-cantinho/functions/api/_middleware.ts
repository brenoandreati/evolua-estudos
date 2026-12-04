import type { Rota } from '../../server/env';
import { erro } from '../../server/http';
import { usuarioDaSessao } from '../../server/sessao';

const PUBLICAS = new Set(['/api/login', '/api/logout']);

export const onRequest: Rota = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);

  // Alterações só são aceitas vindas do próprio site.
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const origem = request.headers.get('Origin');
    if (origem && origem !== url.origin) return erro('Origem não permitida.', 403);
  }

  try {
    if (!PUBLICAS.has(url.pathname)) {
      const usuario = await usuarioDaSessao(env, request, Date.now());
      if (!usuario) return erro('Entre para continuar.', 401);
      context.data.usuario = usuario;
    }
    return await context.next();
  } catch (e) {
    console.error(e);
    return erro('Algo deu errado no servidor. Tente de novo.', 500);
  }
};

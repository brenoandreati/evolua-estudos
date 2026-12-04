import type { Rota } from '../../server/env';
import { json } from '../../server/http';
import { cookieApagado, encerrarSessao } from '../../server/sessao';

export const onRequestPost: Rota = async ({ request, env }) => {
  await encerrarSessao(env, request);
  return json({ ok: true }, 200, { 'Set-Cookie': cookieApagado(request) });
};

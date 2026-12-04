import type { Rota } from '../../server/env';
import { erro, json, lerJson } from '../../server/http';
import { bloqueado, cookieSessao, criarSessao, registrarFalha, senhaConfigurada, senhasIguais } from '../../server/sessao';

/** Um acesso só para a casa: basta a senha. */
export const onRequestPost: Rota = async ({ request, env }) => {
  const corpo = (await lerJson(request)) as { senha?: unknown } | null;
  if (!corpo || typeof corpo.senha !== 'string' || !corpo.senha) return erro('Digite a senha.');
  const agora = Date.now();

  const esperada = senhaConfigurada(env);
  if (!esperada) return erro('A senha ainda não foi configurada no servidor.', 503);
  if (await bloqueado(env, agora)) return erro('Muitas tentativas. Espere 15 minutos e tente de novo.', 429);

  if (!(await senhasIguais(corpo.senha, esperada))) {
    await registrarFalha(env, agora);
    return erro('Senha incorreta.', 401);
  }

  const token = await criarSessao(env, agora);
  return json({ ok: true }, 200, { 'Set-Cookie': cookieSessao(token, request) });
};

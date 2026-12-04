import { ehUsuario } from '../../shared/model';
import type { Rota } from '../../server/env';
import { erro, json, lerJson } from '../../server/http';
import { bloqueado, cookieSessao, criarSessao, registrarFalha, senhaConfigurada, senhasIguais } from '../../server/sessao';

export const onRequestPost: Rota = async ({ request, env }) => {
  const corpo = (await lerJson(request)) as { usuario?: unknown; senha?: unknown } | null;
  if (!corpo || !ehUsuario(corpo.usuario) || typeof corpo.senha !== 'string') return erro('Escolha quem está entrando e digite a senha.');
  const usuario = corpo.usuario;
  const agora = Date.now();

  const esperada = senhaConfigurada(env, usuario);
  if (!esperada) return erro(`A senha de ${usuario} ainda não foi configurada no servidor.`, 503);
  if (await bloqueado(env, usuario, agora)) return erro('Muitas tentativas. Espere 15 minutos e tente de novo.', 429);

  if (!(await senhasIguais(corpo.senha, esperada))) {
    await registrarFalha(env, usuario, agora);
    return erro('Senha incorreta.', 401);
  }

  const token = await criarSessao(env, usuario, agora);
  return json({ usuario }, 200, { 'Set-Cookie': cookieSessao(token, request) });
};

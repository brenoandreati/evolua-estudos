import { autorDe, validarDados, type DadosTarefa } from '../../../shared/model';
import type { Rota } from '../../../server/env';
import { erro, json, lerJson } from '../../../server/http';
import { buscarTarefa, incrementarVersao, listarTarefas, versaoAtual } from '../../../server/tarefas';

/**
 * Lista as tarefas. Com ?v=N, se nada mudou desde a versão N, responde só a versão
 * (é assim que os dois celulares se mantêm sincronizados a cada poucos segundos).
 */
export const onRequestGet: Rota = async ({ request, env }) => {
  const conhecida = new URL(request.url).searchParams.get('v');
  const versao = await versaoAtual(env);
  if (conhecida !== null && Number(conhecida) === versao) return json({ versao, mudou: false });
  return json({ versao, mudou: true, tarefas: await listarTarefas(env) });
};

export const onRequestPost: Rota = async ({ request, env }) => {
  const corpo = (await lerJson(request)) as Record<string, unknown> | null;
  const r = validarDados(corpo);
  if (!r.ok) return erro(r.erro);
  const d = r.valor as DadosTarefa;
  const autor = autorDe(corpo?.autor);
  const id = crypto.randomUUID();
  const agora = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO tarefas (id, titulo, descricao, responsavel, vencimento, prioridade, status,
         criada_por, criada_em, alterada_em, alterada_por)
       VALUES (?, ?, ?, ?, ?, ?, 'pendente', ?, ?, ?, ?)`,
    ).bind(id, d.titulo, d.descricao ?? '', d.responsavel, d.vencimento ?? null, d.prioridade, autor ?? '', agora, agora, autor ?? ''),
    incrementarVersao(env),
  ]);
  return json({ tarefa: await buscarTarefa(env, id) }, 201);
};

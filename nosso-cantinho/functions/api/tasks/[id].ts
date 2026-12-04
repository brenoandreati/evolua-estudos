import { autorDe, ehStatus, validarDados } from '../../../shared/model';
import type { Rota } from '../../../server/env';
import { erro, json, lerJson } from '../../../server/http';
import { buscarTarefa, incrementarVersao } from '../../../server/tarefas';

const COLUNAS: Record<string, string> = {
  titulo: 'titulo',
  descricao: 'descricao',
  responsavel: 'responsavel',
  vencimento: 'vencimento',
  prioridade: 'prioridade',
};

/** Edita os campos de uma tarefa e/ou muda o status. Qualquer um dos dois pode alterar qualquer tarefa. */
export const onRequestPatch: Rota = async ({ request, env, params }) => {
  const id = String(params.id);
  const atual = await buscarTarefa(env, id);
  if (!atual) return erro('Essa tarefa não existe mais.', 404);

  const corpo = (await lerJson(request)) as Record<string, unknown> | null;
  if (!corpo) return erro('Dados inválidos.');
  const autor = autorDe(corpo.autor);
  const { autor: _ignorado, ...campos } = corpo;
  const r = validarDados(campos, true);
  if (!r.ok) return erro(r.erro);

  const sets: string[] = [];
  const valores: unknown[] = [];
  for (const [campo, valor] of Object.entries(r.valor)) {
    sets.push(`${COLUNAS[campo]} = ?`);
    valores.push(valor);
  }

  if ('status' in corpo) {
    if (!ehStatus(corpo.status)) return erro('Status inválido.');
    if (corpo.status !== atual.status) {
      sets.push('status = ?');
      valores.push(corpo.status);
      if (corpo.status === 'concluida') {
        sets.push('concluida_em = ?', 'concluida_por = ?');
        valores.push(new Date().toISOString(), autor);
      } else {
        sets.push('concluida_em = NULL', 'concluida_por = NULL');
      }
    }
  }

  if (sets.length > 0) {
    sets.push('alterada_em = ?', 'alterada_por = ?');
    valores.push(new Date().toISOString(), autor ?? '');
    await env.DB.batch([
      env.DB.prepare(`UPDATE tarefas SET ${sets.join(', ')} WHERE id = ?`).bind(...valores, id),
      incrementarVersao(env),
    ]);
  }
  return json({ tarefa: await buscarTarefa(env, id) });
};

export const onRequestDelete: Rota = async ({ env, params }) => {
  const id = String(params.id);
  await env.DB.batch([env.DB.prepare('DELETE FROM tarefas WHERE id = ?').bind(id), incrementarVersao(env)]);
  return json({ ok: true });
};

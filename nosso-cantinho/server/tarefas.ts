import { autorDe, type Tarefa, type Usuario } from '../shared/model';
import type { Env } from './env';

interface Linha {
  id: string;
  titulo: string;
  descricao: string;
  responsavel: string;
  vencimento: string | null;
  prioridade: string;
  status: string;
  criada_por: string;
  criada_em: string;
  alterada_em: string;
  alterada_por: string;
  concluida_em: string | null;
  concluida_por: string | null;
}

export function deLinha(l: Linha): Tarefa {
  return {
    id: l.id,
    titulo: l.titulo,
    descricao: l.descricao,
    responsavel: l.responsavel as Usuario,
    vencimento: l.vencimento,
    prioridade: l.prioridade as Tarefa['prioridade'],
    status: l.status as Tarefa['status'],
    criadaPor: autorDe(l.criada_por),
    criadaEm: l.criada_em,
    alteradaEm: l.alterada_em,
    alteradaPor: autorDe(l.alterada_por),
    concluidaEm: l.concluida_em,
    concluidaPor: autorDe(l.concluida_por),
  };
}

export async function versaoAtual(env: Env): Promise<number> {
  const l = await env.DB.prepare('SELECT valor FROM versao WHERE id = 1').first<{ valor: number }>();
  return l?.valor ?? 0;
}

export function incrementarVersao(env: Env): D1PreparedStatement {
  return env.DB.prepare('UPDATE versao SET valor = valor + 1 WHERE id = 1');
}

export async function buscarTarefa(env: Env, id: string): Promise<Tarefa | null> {
  const l = await env.DB.prepare('SELECT * FROM tarefas WHERE id = ?').bind(id).first<Linha>();
  return l ? deLinha(l) : null;
}

export async function listarTarefas(env: Env): Promise<Tarefa[]> {
  const { results } = await env.DB.prepare('SELECT * FROM tarefas ORDER BY criada_em DESC').all<Linha>();
  return results.map(deLinha);
}

import type { DadosTarefa, Status, Tarefa, Usuario } from '../shared/model';

export class ErroApi extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function chamar<T>(caminho: string, metodo = 'GET', corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      credentials: 'same-origin',
      headers: corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroApi('Sem conexão com a internet.', 0);
  }
  const dados = (await resposta.json().catch(() => ({}))) as { erro?: string };
  if (!resposta.ok) throw new ErroApi(dados.erro ?? 'Algo deu errado. Tente de novo.', resposta.status);
  return dados as T;
}

export const api = {
  eu: () => chamar<{ ok: true }>('/me'),
  entrar: (senha: string) => chamar<{ ok: true }>('/login', 'POST', { senha }),
  sair: () => chamar<{ ok: true }>('/logout', 'POST'),
  tarefas: (versao: number | null) =>
    chamar<{ versao: number; mudou: boolean; tarefas?: Tarefa[] }>(versao === null ? '/tasks' : `/tasks?v=${versao}`),
  criar: (dados: DadosTarefa, autor: Usuario) => chamar<{ tarefa: Tarefa }>('/tasks', 'POST', { ...dados, autor }),
  alterar: (id: string, campos: Partial<DadosTarefa> & { status?: Status; autor?: Usuario | null }) =>
    chamar<{ tarefa: Tarefa }>(`/tasks/${encodeURIComponent(id)}`, 'PATCH', campos),
  excluir: (id: string) => chamar<{ ok: true }>(`/tasks/${encodeURIComponent(id)}`, 'DELETE'),
};

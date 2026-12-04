import { useCallback, useEffect, useRef, useState } from 'react';
import type { DadosTarefa, Status, Tarefa, Usuario } from '../shared/model';
import { api, ErroApi } from './api';
import { lembrarQuemSouEu, quemSouEu } from './quemSouEu';

const INTERVALO_MS = 3000;

export type Conexao = 'ok' | 'sem-conexao';

/**
 * Mantém a lista de tarefas igual nos dois celulares: a cada 3 segundos (com a tela aberta)
 * pergunta ao servidor se algo mudou e, se mudou, traz a lista nova. As alterações feitas aqui
 * aparecem na hora (antes mesmo de o servidor responder).
 */
export function useTarefas(aoPerderSessao: () => void, avisar: (msg: string) => void) {
  const [tarefas, setTarefas] = useState<Tarefa[] | null>(null);
  const [conexao, setConexao] = useState<Conexao>('ok');
  const versao = useRef<number | null>(null);
  const emAndamento = useRef(0);

  const tratarErro = useCallback(
    (e: unknown) => {
      if (e instanceof ErroApi && e.status === 401) aoPerderSessao();
      else if (e instanceof ErroApi && e.status === 0) setConexao('sem-conexao');
      return e instanceof ErroApi ? e.message : 'Algo deu errado. Tente de novo.';
    },
    [aoPerderSessao],
  );

  const sincronizar = useCallback(
    async (forcar = false) => {
      try {
        const r = await api.tarefas(forcar ? null : versao.current);
        setConexao('ok');
        // Enquanto uma alteração daqui está a caminho, a resposta pode estar desatualizada: espera a próxima.
        if (emAndamento.current > 0 || !r.mudou || !r.tarefas) return;
        versao.current = r.versao;
        setTarefas(r.tarefas);
      } catch (e) {
        tratarErro(e);
      }
    },
    [tratarErro],
  );

  useEffect(() => {
    void sincronizar(true);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void sincronizar();
    }, INTERVALO_MS);
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') void sincronizar();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('focus', aoVoltar);
    window.addEventListener('online', aoVoltar);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('focus', aoVoltar);
      window.removeEventListener('online', aoVoltar);
    };
  }, [sincronizar]);

  /** Aplica a mudança na tela, envia ao servidor e depois traz a versão oficial. */
  const executar = useCallback(
    async (otimista: (lista: Tarefa[]) => Tarefa[], pedido: () => Promise<unknown>): Promise<boolean> => {
      emAndamento.current++;
      setTarefas((l) => (l ? otimista(l) : l));
      let ok = true;
      try {
        await pedido();
      } catch (e) {
        ok = false;
        avisar(tratarErro(e));
      } finally {
        emAndamento.current--;
      }
      if (emAndamento.current === 0) await sincronizar(true);
      return ok;
    },
    [avisar, sincronizar, tratarErro],
  );

  const agora = () => new Date().toISOString();

  const criar = useCallback(
    (dados: DadosTarefa, autor: Usuario) => {
      lembrarQuemSouEu(autor);
      const provisoria: Tarefa = {
        ...dados,
        id: `nova-${Math.random().toString(36).slice(2)}`,
        status: 'pendente',
        criadaPor: autor,
        criadaEm: agora(),
        alteradaEm: agora(),
        alteradaPor: autor,
        concluidaEm: null,
        concluidaPor: null,
      };
      return executar((l) => [provisoria, ...l], () => api.criar(dados, autor));
    },
    [executar],
  );

  const editar = useCallback(
    (id: string, dados: DadosTarefa) =>
      executar(
        (l) => l.map((t) => (t.id === id ? { ...t, ...dados } : t)),
        () => api.alterar(id, { ...dados, autor: quemSouEu() }),
      ),
    [executar],
  );

  const mudarStatus = useCallback(
    (id: string, status: Status) =>
      executar(
        (l) =>
          l.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status,
                  concluidaEm: status === 'concluida' ? agora() : null,
                  concluidaPor: status === 'concluida' ? quemSouEu() : null,
                }
              : t,
          ),
        () => api.alterar(id, { status, autor: quemSouEu() }),
      ),
    [executar],
  );

  const excluir = useCallback(
    (id: string) =>
      executar(
        (l) => l.filter((t) => t.id !== id),
        () => api.excluir(id),
      ),
    [executar],
  );

  return { tarefas, conexao, criar, editar, mudarStatus, excluir };
}

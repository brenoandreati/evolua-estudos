import { CalendarDays, Check, Flag, Pencil, Trash2, UserPen } from 'lucide-react';
import { useState } from 'react';
import type { Status, Tarefa } from '../shared/model';
import { estaAtrasada, NOME_PRIORIDADE, textoConclusao, textoVencimento } from './dominio';
import { Avatar } from './ui';

interface Props {
  tarefa: Tarefa;
  hoje: string;
  aoMudarStatus: (t: Tarefa, s: Status) => void;
  aoEditar: (t: Tarefa) => void;
  aoExcluir: (t: Tarefa) => void;
}

export function TarefaCard({ tarefa: t, hoje, aoMudarStatus, aoEditar, aoExcluir }: Props) {
  const [aberta, setAberta] = useState(false);
  const concluida = t.status === 'concluida';
  const atrasada = estaAtrasada(t, hoje);

  return (
    <article className={`tarefa prioridade-${t.prioridade} ${concluida ? 'concluida' : ''} ${atrasada ? 'atrasada' : ''}`}>
      <button
        type="button"
        className="check"
        aria-pressed={concluida}
        aria-label={concluida ? `Reabrir “${t.titulo}”` : `Concluir “${t.titulo}”`}
        title={concluida ? 'Reabrir' : 'Concluir'}
        onClick={() => aoMudarStatus(t, concluida ? 'pendente' : 'concluida')}
      >
        <Check size={20} strokeWidth={3} />
      </button>

      <div className="tarefa-conteudo">
        <div className="tarefa-topo">
          <h3>{t.titulo}</h3>
          <div className="tarefa-acoes">
            <button type="button" className="botao-icone" onClick={() => aoEditar(t)} aria-label={`Editar “${t.titulo}”`} title="Editar">
              <Pencil size={17} />
            </button>
            <button type="button" className="botao-icone" onClick={() => aoExcluir(t)} aria-label={`Excluir “${t.titulo}”`} title="Excluir">
              <Trash2 size={17} />
            </button>
          </div>
        </div>

        {t.descricao && (
          <p className={`tarefa-descricao ${aberta ? 'aberta' : ''}`} onClick={() => setAberta((a) => !a)}>
            {t.descricao}
          </p>
        )}

        <div className="etiquetas">
          <span className="etiqueta pessoa">
            <Avatar nome={t.responsavel} tamanho="p" /> {t.responsavel}
          </span>
          {t.vencimento && !concluida && (
            <span className={`etiqueta ${atrasada ? 'vermelha' : t.vencimento === hoje ? 'amarela' : ''}`}>
              <CalendarDays size={14} /> {textoVencimento(t.vencimento, hoje)}
            </span>
          )}
          <span className={`etiqueta prio-${t.prioridade}`}>
            <Flag size={14} /> {NOME_PRIORIDADE[t.prioridade]}
          </span>
          {t.criadaPor && (
            <span className="etiqueta suave" title="Quem cadastrou">
              <UserPen size={14} /> por {t.criadaPor}
            </span>
          )}
        </div>

        {concluida ? (
          <p className="concluida-info">
            <Check size={15} strokeWidth={3} /> Concluída {t.concluidaEm ? textoConclusao(t.concluidaEm, hoje) : ''}
            {t.concluidaPor ? ` · marcada por ${t.concluidaPor}` : ''}
          </p>
        ) : (
          <div className="status-alternar" role="group" aria-label="Andamento">
            {(['pendente', 'andamento'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={t.status === s} className={t.status === s ? 'ativo' : ''} onClick={() => aoMudarStatus(t, s)}>
                {s === 'pendente' ? 'Pendente' : 'Em andamento'}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

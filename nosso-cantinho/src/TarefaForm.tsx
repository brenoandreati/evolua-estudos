import { useState, type FormEvent } from 'react';
import { LIMITE_DESCRICAO, LIMITE_TITULO, PRIORIDADES, USUARIOS, validarDados, type DadosTarefa, type Tarefa, type Usuario } from '../shared/model';
import { NOME_PRIORIDADE } from './dominio';
import { quemSouEu } from './quemSouEu';
import { Avatar, Modal } from './ui';

interface Props {
  tarefa?: Tarefa;
  responsavelInicial: Usuario | null;
  aoSalvar: (dados: DadosTarefa, autor: Usuario) => void;
  aoFechar: () => void;
}

export function TarefaForm({ tarefa, responsavelInicial, aoSalvar, aoFechar }: Props) {
  const [titulo, setTitulo] = useState(tarefa?.titulo ?? '');
  const [descricao, setDescricao] = useState(tarefa?.descricao ?? '');
  const [autor, setAutor] = useState<Usuario | null>(quemSouEu);
  const [responsavel, setResponsavel] = useState<Usuario | null>(tarefa?.responsavel ?? responsavelInicial ?? quemSouEu());
  const [vencimento, setVencimento] = useState(tarefa?.vencimento ?? '');
  const [prioridade, setPrioridade] = useState(tarefa?.prioridade ?? 'media');
  const [erro, setErro] = useState('');

  function salvar(e: FormEvent) {
    e.preventDefault();
    const r = validarDados({ titulo, descricao, responsavel, vencimento, prioridade });
    if (!r.ok) return setErro(r.erro);
    if (!tarefa && !autor) return setErro('Diga quem está cadastrando: Roberto ou Tamires.');
    aoSalvar(r.valor as DadosTarefa, (autor ?? tarefa?.criadaPor ?? r.valor.responsavel)!);
  }

  return (
    <Modal
      titulo={tarefa ? 'Editar tarefa' : 'Nova tarefa'}
      aoFechar={aoFechar}
      rodape={
        <>
          <button type="button" className="botao-secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" form="form-tarefa" className="botao-principal">
            {tarefa ? 'Salvar' : 'Adicionar'}
          </button>
        </>
      }
    >
      <form id="form-tarefa" className="formulario" onSubmit={salvar} noValidate>
        <label className="campo">
          <span>Nome da atividade</span>
          <input
            autoFocus
            value={titulo}
            maxLength={LIMITE_TITULO}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex.: Lavar a louça, comprar pão…"
          />
        </label>

        <label className="campo">
          <span>
            Descrição <em>(opcional)</em>
          </span>
          <textarea value={descricao} maxLength={LIMITE_DESCRICAO} rows={2} onChange={(e) => setDescricao(e.target.value)} placeholder="Algum detalhe?" />
        </label>

        <fieldset className="campo">
          <legend>Responsável</legend>
          <div className="opcoes">
            {USUARIOS.map((u) => (
              <button key={u} type="button" className={`opcao ${responsavel === u ? 'ativo' : ''}`} aria-pressed={responsavel === u} onClick={() => setResponsavel(u)}>
                <Avatar nome={u} tamanho="p" /> {u}
              </button>
            ))}
          </div>
        </fieldset>

        {!tarefa && (
          <fieldset className="campo">
            <legend>Quem está cadastrando?</legend>
            <div className="opcoes">
              {USUARIOS.map((u) => (
                <button key={u} type="button" className={`opcao ${autor === u ? 'ativo' : ''}`} aria-pressed={autor === u} onClick={() => setAutor(u)}>
                  <Avatar nome={u} tamanho="p" /> {u}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="campo">
          <legend>Prioridade</legend>
          <div className="opcoes">
            {PRIORIDADES.map((p) => (
              <button key={p} type="button" className={`opcao prio-${p} ${prioridade === p ? 'ativo' : ''}`} aria-pressed={prioridade === p} onClick={() => setPrioridade(p)}>
                <span className="bolinha" /> {NOME_PRIORIDADE[p]}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="campo">
          <span>
            Vencimento <em>(opcional)</em>
          </span>
          <div className="linha-data">
            <input type="date" value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
            {vencimento && (
              <button type="button" className="botao-texto" onClick={() => setVencimento('')}>
                Sem data
              </button>
            )}
          </div>
        </label>

        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
      </form>
    </Modal>
  );
}

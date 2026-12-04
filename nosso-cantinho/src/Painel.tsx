import { AlertTriangle, CheckCircle2, CircleDashed, Heart, HeartHandshake, ListTodo, LogOut, Plus, Sparkles, Timer, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { USUARIOS, type DadosTarefa, type Status, type Tarefa, type Usuario } from '../shared/model';
import { conquistas, contar, dataExtenso, dataLocal, filtrar, ordenar, saudacao, type Contagem, type FiltroPessoa, type FiltroStatus } from './dominio';
import { TarefaCard } from './TarefaCard';
import { TarefaForm } from './TarefaForm';
import { Avatar, Avisos, Modal, type Aviso } from './ui';
import { useTarefas } from './useTarefas';

type Aba = 'geral' | Usuario;

function useHoje(): string {
  const [hoje, setHoje] = useState(dataLocal);
  useEffect(() => {
    const t = window.setInterval(() => setHoje(dataLocal()), 60_000);
    return () => window.clearInterval(t);
  }, []);
  return hoje;
}

const CONCLUIDAS_VISIVEIS = 6;

export function Painel({ usuario, aoSair, aoPerderSessao }: { usuario: Usuario; aoSair: () => void; aoPerderSessao: () => void }) {
  const hoje = useHoje();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const avisar = useCallback((texto: string, acao?: Aviso['acao']) => setAviso({ id: Date.now(), texto, acao }), []);
  const fecharAviso = useCallback(() => setAviso(null), []);
  const { tarefas, conexao, criar, editar, mudarStatus, excluir } = useTarefas(usuario, aoPerderSessao, avisar);

  const [aba, setAba] = useState<Aba>('geral');
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('todas');
  const [filtroPessoa, setFiltroPessoa] = useState<FiltroPessoa>('todos');
  const [formulario, setFormulario] = useState<{ tarefa?: Tarefa } | null>(null);
  const [excluindo, setExcluindo] = useState<Tarefa | null>(null);
  const [verTodasConcluidas, setVerTodasConcluidas] = useState(false);

  const todas = tarefas ?? [];
  const pessoaDaAba: FiltroPessoa = aba === 'geral' ? filtroPessoa : aba;
  const base = aba === 'geral' ? todas : todas.filter((t) => t.responsavel === aba);
  const contagemBase = useMemo(() => contar(base, hoje), [base, hoje]);
  const lista = useMemo(() => ordenar(filtrar(todas, filtroStatus, pessoaDaAba, hoje), hoje), [todas, filtroStatus, pessoaDaAba, hoje]);
  const abertas = filtroStatus === 'todas' ? lista.filter((t) => t.status !== 'concluida') : lista;
  const concluidas = filtroStatus === 'todas' ? lista.filter((t) => t.status === 'concluida') : [];

  function trocarAba(nova: Aba) {
    setAba(nova);
    setFiltroStatus('todas');
    setVerTodasConcluidas(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function aoMudarStatus(t: Tarefa, status: Status) {
    const anterior = t.status;
    void mudarStatus(t.id, status);
    if (status === 'concluida') avisar(`“${t.titulo}” concluída 🎉`, { rotulo: 'Desfazer', executar: () => void mudarStatus(t.id, anterior) });
  }

  function aoSalvar(dados: DadosTarefa) {
    const editando = formulario?.tarefa;
    setFormulario(null);
    if (editando) void editar(editando.id, dados).then((ok) => ok && avisar('Tarefa atualizada.'));
    else void criar(dados).then((ok) => ok && avisar(`Tarefa adicionada para ${dados.responsavel}.`));
  }

  const card = (t: Tarefa) => (
    <TarefaCard key={t.id} tarefa={t} hoje={hoje} aoMudarStatus={aoMudarStatus} aoEditar={(x) => setFormulario({ tarefa: x })} aoExcluir={setExcluindo} />
  );

  return (
    <div className="app">
      <header className="topo">
        <div className="topo-linha">
          <div className="marca">
            <span className="logo" aria-hidden="true">
              <HeartHandshake size={22} />
            </span>
            <div>
              <h1>Nosso Cantinho</h1>
              <p>
                {saudacao()}, {usuario} <Heart size={12} className="coracao" fill="currentColor" />
              </p>
            </div>
          </div>
          <div className="topo-acoes">
            <span className={`sinc ${conexao}`} title={conexao === 'ok' ? 'Sincronizado' : 'Sem conexão — tentando de novo'}>
              {conexao === 'ok' ? <Wifi size={16} /> : <WifiOff size={16} />}
              <span className="sinc-texto">{conexao === 'ok' ? 'Sincronizado' : 'Sem conexão'}</span>
            </span>
            <button type="button" className="botao-icone" onClick={aoSair} aria-label="Sair" title="Sair">
              <LogOut size={19} />
            </button>
          </div>
        </div>

        <nav className="abas" aria-label="Abas">
          {(['geral', ...USUARIOS] as Aba[]).map((a) => {
            const abertasDa = todas.filter((t) => t.status !== 'concluida' && (a === 'geral' || t.responsavel === a)).length;
            return (
              <button key={a} type="button" className={aba === a ? 'ativo' : ''} aria-current={aba === a ? 'page' : undefined} onClick={() => trocarAba(a)}>
                {a === 'geral' ? <ListTodo size={16} /> : <Avatar nome={a} tamanho="p" />}
                {a === 'geral' ? 'Visão geral' : a}
                {abertasDa > 0 && <span className="contador">{abertasDa}</span>}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="conteudo">
        {tarefas === null ? (
          <p className="carregando">Abrindo o cantinho…</p>
        ) : (
          <>
            {aba === 'geral' ? (
              <>
                <p className="hoje">Hoje é {dataExtenso(hoje)}</p>
                <Numeros c={contagemBase} filtro={filtroStatus} aoFiltrar={setFiltroStatus} />
                <section className="resumos" aria-label="Resumo de cada um">
                  {USUARIOS.map((u) => (
                    <ResumoPessoa key={u} nome={u} c={contar(todas.filter((t) => t.responsavel === u), hoje)} aoAbrir={() => trocarAba(u)} />
                  ))}
                </section>
                <ConquistasCard tarefas={todas} hoje={hoje} />
              </>
            ) : (
              <section className={`cabecalho-pessoa pessoa-${aba.toLowerCase()}`}>
                <Avatar nome={aba} tamanho="g" />
                <div>
                  <h2>Tarefas {aba === 'Roberto' ? 'do Roberto' : 'da Tamires'}</h2>
                  <p>
                    {contagemBase.pendentes + contagemBase.andamento === 0
                      ? 'Tudo em dia por aqui ✨'
                      : `${contagemBase.pendentes + contagemBase.andamento} para fazer · ${contagemBase.concluidas} concluídas`}
                    {contagemBase.atrasadas > 0 && <strong className="texto-atraso"> · {contagemBase.atrasadas} atrasada{contagemBase.atrasadas > 1 ? 's' : ''}</strong>}
                  </p>
                </div>
              </section>
            )}

            <section className="lista-secao" aria-label="Tarefas">
              <div className="lista-topo">
                <h2>{aba === 'geral' ? 'Todas as tarefas' : 'Tarefas'}</h2>
                {aba === 'geral' && (
                  <div className="filtro-pessoa" role="group" aria-label="Responsável">
                    {(['todos', ...USUARIOS] as FiltroPessoa[]).map((p) => (
                      <button key={p} type="button" className={filtroPessoa === p ? 'ativo' : ''} aria-pressed={filtroPessoa === p} onClick={() => setFiltroPessoa(p)}>
                        {p === 'todos' ? 'Todos' : p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <FiltrosStatus c={contar(aba === 'geral' ? filtrar(todas, 'todas', filtroPessoa, hoje) : base, hoje)} filtro={filtroStatus} aoFiltrar={setFiltroStatus} />

              {abertas.length === 0 && concluidas.length === 0 ? (
                <Vazio filtro={filtroStatus} semTarefas={base.length === 0} aoNova={() => setFormulario({})} />
              ) : (
                <>
                  <div className="grade-tarefas">{abertas.map(card)}</div>
                  {filtroStatus === 'todas' && abertas.length === 0 && concluidas.length > 0 && (
                    <p className="tudo-feito">
                      <Sparkles size={18} /> Nada pendente. Que capricho!
                    </p>
                  )}
                  {concluidas.length > 0 && (
                    <>
                      <h3 className="subtitulo">Concluídas</h3>
                      <div className="grade-tarefas">{(verTodasConcluidas ? concluidas : concluidas.slice(0, CONCLUIDAS_VISIVEIS)).map(card)}</div>
                      {!verTodasConcluidas && concluidas.length > CONCLUIDAS_VISIVEIS && (
                        <button type="button" className="botao-texto centro" onClick={() => setVerTodasConcluidas(true)}>
                          Ver todas as {concluidas.length} concluídas
                        </button>
                      )}
                    </>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </main>

      <button type="button" className="fab" onClick={() => setFormulario({})} aria-label="Nova tarefa">
        <Plus size={24} strokeWidth={2.5} />
        <span>Nova tarefa</span>
      </button>

      {formulario && (
        <TarefaForm tarefa={formulario.tarefa} responsavelInicial={aba === 'geral' ? usuario : aba} aoSalvar={aoSalvar} aoFechar={() => setFormulario(null)} />
      )}

      {excluindo && (
        <Modal
          titulo="Excluir tarefa?"
          aoFechar={() => setExcluindo(null)}
          rodape={
            <>
              <button type="button" className="botao-secundario" onClick={() => setExcluindo(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="botao-perigo"
                onClick={() => {
                  const t = excluindo;
                  setExcluindo(null);
                  void excluir(t.id).then((ok) => ok && avisar('Tarefa excluída.'));
                }}
              >
                Excluir
              </button>
            </>
          }
        >
          <p>
            “<strong>{excluindo.titulo}</strong>” será apagada para vocês dois. Isso não pode ser desfeito.
          </p>
        </Modal>
      )}

      <Avisos aviso={aviso} aoFechar={fecharAviso} />
    </div>
  );
}

function Numeros({ c, filtro, aoFiltrar }: { c: Contagem; filtro: FiltroStatus; aoFiltrar: (f: FiltroStatus) => void }) {
  const itens: { f: FiltroStatus; rotulo: string; valor: number; icone: React.ReactNode; classe: string }[] = [
    { f: 'todas', rotulo: 'Total', valor: c.total, icone: <ListTodo size={20} />, classe: 'total' },
    { f: 'pendente', rotulo: 'Pendentes', valor: c.pendentes, icone: <CircleDashed size={20} />, classe: 'pendente' },
    { f: 'andamento', rotulo: 'Em andamento', valor: c.andamento, icone: <Timer size={20} />, classe: 'andamento' },
    { f: 'concluida', rotulo: 'Concluídas', valor: c.concluidas, icone: <CheckCircle2 size={20} />, classe: 'concluida' },
  ];
  return (
    <section className="numeros" aria-label="Números da casa">
      {itens.map((i) => (
        <button key={i.f} type="button" className={`numero ${i.classe} ${filtro === i.f ? 'ativo' : ''}`} onClick={() => aoFiltrar(i.f)}>
          <span className="numero-icone">{i.icone}</span>
          <strong>{i.valor}</strong>
          <span>{i.rotulo}</span>
        </button>
      ))}
    </section>
  );
}

function ResumoPessoa({ nome, c, aoAbrir }: { nome: Usuario; c: Contagem; aoAbrir: () => void }) {
  const progresso = c.total === 0 ? 0 : Math.round((c.concluidas / c.total) * 100);
  return (
    <button type="button" className={`resumo pessoa-${nome.toLowerCase()}`} onClick={aoAbrir} aria-label={`Ver tarefas ${nome === 'Roberto' ? 'do Roberto' : 'da Tamires'}`}>
      <div className="resumo-topo">
        <Avatar nome={nome} />
        <strong>{nome}</strong>
        {c.atrasadas > 0 && (
          <span className="etiqueta vermelha">
            <AlertTriangle size={13} /> {c.atrasadas} atrasada{c.atrasadas > 1 ? 's' : ''}
          </span>
        )}
      </div>
      <dl className="resumo-numeros">
        <div>
          <dt>Pendentes</dt>
          <dd>{c.pendentes}</dd>
        </div>
        <div>
          <dt>Em andamento</dt>
          <dd>{c.andamento}</dd>
        </div>
        <div>
          <dt>Concluídas</dt>
          <dd>{c.concluidas}</dd>
        </div>
      </dl>
      <div className="barra" aria-label={`${progresso}% concluído`}>
        <span style={{ width: `${progresso}%` }} />
      </div>
    </button>
  );
}

function ConquistasCard({ tarefas, hoje }: { tarefas: Tarefa[]; hoje: string }) {
  const q = conquistas(tarefas, hoje);
  return (
    <section className="conquistas" aria-label="Conquistas do nosso cantinho">
      <div className="conquistas-topo">
        <Heart size={18} fill="currentColor" />
        <h2>Conquistas do nosso cantinho</h2>
      </div>
      <p className="conquistas-principal">
        <strong>{q.semana}</strong> {q.semana === 1 ? 'tarefa concluída' : 'tarefas concluídas'} nesta semana
      </p>
      <ul>
        {USUARIOS.map((u) => (
          <li key={u}>
            <Avatar nome={u} tamanho="p" /> {q.porPessoa[u]} {q.porPessoa[u] === 1 ? 'finalizada' : 'finalizadas'} pel{u === 'Roberto' ? 'o' : 'a'} {u}
          </li>
        ))}
      </ul>
      <p className="conquistas-nota">
        {q.semana === 0 ? 'A semana está só começando 🌱' : 'Cuidando juntos da nossa casa ❤️'}
        {q.desdeSempre > 0 && ` · ${q.desdeSempre} desde o começo`}
      </p>
    </section>
  );
}

function FiltrosStatus({ c, filtro, aoFiltrar }: { c: Contagem; filtro: FiltroStatus; aoFiltrar: (f: FiltroStatus) => void }) {
  const itens: [FiltroStatus, string, number][] = [
    ['todas', 'Todas', c.total],
    ['pendente', 'Pendentes', c.pendentes],
    ['andamento', 'Em andamento', c.andamento],
    ['concluida', 'Concluídas', c.concluidas],
    ['atrasadas', 'Atrasadas', c.atrasadas],
  ];
  return (
    <div className="filtros" role="group" aria-label="Filtrar por status">
      {itens
        .filter(([f, , n]) => f !== 'atrasadas' || n > 0 || filtro === 'atrasadas')
        .map(([f, rotulo, n]) => (
          <button key={f} type="button" className={`chip ${f === 'atrasadas' ? 'chip-atraso' : ''} ${filtro === f ? 'ativo' : ''}`} aria-pressed={filtro === f} onClick={() => aoFiltrar(f)}>
            {rotulo} <span>{n}</span>
          </button>
        ))}
    </div>
  );
}

function Vazio({ filtro, semTarefas, aoNova }: { filtro: FiltroStatus; semTarefas: boolean; aoNova: () => void }) {
  if (semTarefas)
    return (
      <div className="vazio">
        <HeartHandshake size={40} />
        <p>Nenhuma tarefa por aqui ainda.</p>
        <button type="button" className="botao-principal" onClick={aoNova}>
          <Plus size={18} /> Adicionar a primeira
        </button>
      </div>
    );
  return (
    <div className="vazio">
      <Sparkles size={34} />
      <p>{filtro === 'atrasadas' ? 'Nenhuma tarefa atrasada. 👏' : 'Nenhuma tarefa com esse filtro.'}</p>
    </div>
  );
}

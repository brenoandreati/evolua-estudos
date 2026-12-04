// Regras puras do painel: datas, atrasos, contagens, ordem e conquistas.
import type { Prioridade, Status, Tarefa, Usuario } from '../shared/model';

export const FUSO = 'America/Sao_Paulo';

/** Data (AAAA-MM-DD) no horário de Brasília, seja qual for o fuso do aparelho. */
export function dataLocal(instante: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(instante);
}

function utc(data: string): number {
  return Date.parse(`${data}T00:00:00Z`);
}

export function diasEntre(de: string, ate: string): number {
  return Math.round((utc(ate) - utc(de)) / 86_400_000);
}

export function somarDias(data: string, dias: number): string {
  return new Date(utc(data) + dias * 86_400_000).toISOString().slice(0, 10);
}

/** Segunda-feira da semana de `hoje`. */
export function inicioDaSemana(hoje: string): string {
  const diaSemana = new Date(utc(hoje)).getUTCDay(); // 0 = domingo
  return somarDias(hoje, -((diaSemana + 6) % 7));
}

export function estaAtrasada(t: Tarefa, hoje: string): boolean {
  return t.status !== 'concluida' && t.vencimento !== null && t.vencimento < hoje;
}

export interface Contagem {
  total: number;
  pendentes: number;
  andamento: number;
  concluidas: number;
  atrasadas: number;
}

export function contar(tarefas: Tarefa[], hoje: string): Contagem {
  const c: Contagem = { total: tarefas.length, pendentes: 0, andamento: 0, concluidas: 0, atrasadas: 0 };
  for (const t of tarefas) {
    if (t.status === 'pendente') c.pendentes++;
    else if (t.status === 'andamento') c.andamento++;
    else c.concluidas++;
    if (estaAtrasada(t, hoje)) c.atrasadas++;
  }
  return c;
}

export interface Conquistas {
  semana: number;
  porPessoa: Record<Usuario, number>;
  desdeSempre: number;
}

/** Tarefas concluídas nesta semana (de segunda a hoje), por responsável. */
export function conquistas(tarefas: Tarefa[], hoje: string): Conquistas {
  const inicio = inicioDaSemana(hoje);
  const r: Conquistas = { semana: 0, porPessoa: { Roberto: 0, Tamires: 0 }, desdeSempre: 0 };
  for (const t of tarefas) {
    if (t.status !== 'concluida' || !t.concluidaEm) continue;
    r.desdeSempre++;
    if (dataLocal(new Date(t.concluidaEm)) >= inicio) {
      r.semana++;
      r.porPessoa[t.responsavel]++;
    }
  }
  return r;
}

const PESO_PRIORIDADE: Record<Prioridade, number> = { alta: 0, media: 1, baixa: 2 };

/** Abertas primeiro (atrasadas, depois por vencimento e prioridade); concluídas por último, as mais recentes antes. */
export function ordenar(tarefas: Tarefa[], hoje: string): Tarefa[] {
  return [...tarefas].sort((a, b) => {
    const ca = a.status === 'concluida';
    const cb = b.status === 'concluida';
    if (ca !== cb) return ca ? 1 : -1;
    if (ca) return (b.concluidaEm ?? '').localeCompare(a.concluidaEm ?? '');
    const aa = estaAtrasada(a, hoje);
    const ab = estaAtrasada(b, hoje);
    if (aa !== ab) return aa ? -1 : 1;
    if (a.vencimento !== b.vencimento) {
      if (a.vencimento === null) return 1;
      if (b.vencimento === null) return -1;
      return a.vencimento.localeCompare(b.vencimento);
    }
    if (a.prioridade !== b.prioridade) return PESO_PRIORIDADE[a.prioridade] - PESO_PRIORIDADE[b.prioridade];
    return b.criadaEm.localeCompare(a.criadaEm);
  });
}

export type FiltroStatus = 'todas' | Status | 'atrasadas';
export type FiltroPessoa = 'todos' | Usuario;

export function filtrar(tarefas: Tarefa[], status: FiltroStatus, pessoa: FiltroPessoa, hoje: string): Tarefa[] {
  return tarefas.filter((t) => {
    if (pessoa !== 'todos' && t.responsavel !== pessoa) return false;
    if (status === 'todas') return true;
    if (status === 'atrasadas') return estaAtrasada(t, hoje);
    return t.status === status;
  });
}

// ---------- Textos ----------

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export function dataCurta(data: string): string {
  const [, m, d] = data.split('-').map(Number);
  return `${d} ${MESES[m - 1]}`;
}

export function dataExtenso(data: string): string {
  const nomes = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const mesesLongos = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const [, m, d] = data.split('-').map(Number);
  return `${nomes[new Date(utc(data)).getUTCDay()]}, ${d} de ${mesesLongos[m - 1]}`;
}

/** "Vence hoje", "Vence amanhã", "Vence sex, 12 dez", "Atrasada há 3 dias". */
export function textoVencimento(vencimento: string, hoje: string): string {
  const dias = diasEntre(hoje, vencimento);
  if (dias < 0) return dias === -1 ? 'Atrasada desde ontem' : `Atrasada há ${-dias} dias`;
  if (dias === 0) return 'Vence hoje';
  if (dias === 1) return 'Vence amanhã';
  return `Vence ${DIAS[new Date(utc(vencimento)).getUTCDay()]}, ${dataCurta(vencimento)}`;
}

export function textoConclusao(concluidaEm: string, hoje: string): string {
  const dia = dataLocal(new Date(concluidaEm));
  const dias = diasEntre(dia, hoje);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'ontem';
  return `em ${dataCurta(dia)}`;
}

export function saudacao(instante: Date = new Date()): string {
  const hora = Number(new Intl.DateTimeFormat('en-US', { timeZone: FUSO, hour: 'numeric', hourCycle: 'h23' }).format(instante));
  if (hora < 5) return 'Boa noite';
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

export const NOME_STATUS: Record<Status, string> = { pendente: 'Pendente', andamento: 'Em andamento', concluida: 'Concluída' };
export const NOME_PRIORIDADE: Record<Prioridade, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };

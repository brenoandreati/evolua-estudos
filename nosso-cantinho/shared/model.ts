// Modelo comum ao site e ao servidor: tipos e validação de uma tarefa.

export const USUARIOS = ['Roberto', 'Tamires'] as const;
export type Usuario = (typeof USUARIOS)[number];

export const PRIORIDADES = ['baixa', 'media', 'alta'] as const;
export type Prioridade = (typeof PRIORIDADES)[number];

export const STATUS = ['pendente', 'andamento', 'concluida'] as const;
export type Status = (typeof STATUS)[number];

export interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  responsavel: Usuario;
  vencimento: string | null; // AAAA-MM-DD
  prioridade: Prioridade;
  status: Status;
  criadaPor: Usuario | null; // quem cadastrou (escolhido no formulário)
  criadaEm: string; // ISO 8601
  alteradaEm: string;
  alteradaPor: Usuario | null;
  concluidaEm: string | null;
  concluidaPor: Usuario | null;
}

/** Campos que a pessoa preenche no formulário. */
export interface DadosTarefa {
  titulo: string;
  descricao: string;
  responsavel: Usuario;
  vencimento: string | null;
  prioridade: Prioridade;
}

export const LIMITE_TITULO = 120;
export const LIMITE_DESCRICAO = 1000;

export function ehUsuario(v: unknown): v is Usuario {
  return typeof v === 'string' && (USUARIOS as readonly string[]).includes(v);
}

/** Nome de quem está usando o aparelho (enviado junto das alterações); qualquer outro valor vira null. */
export function autorDe(v: unknown): Usuario | null {
  return ehUsuario(v) ? v : null;
}

export function ehStatus(v: unknown): v is Status {
  return typeof v === 'string' && (STATUS as readonly string[]).includes(v);
}

function ehDataValida(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export type Resultado<T> = { ok: true; valor: T } | { ok: false; erro: string };

/**
 * Confere os campos de uma tarefa. Com `parcial`, só os campos presentes são conferidos
 * (usado na edição).
 */
export function validarDados(entrada: unknown, parcial = false): Resultado<Partial<DadosTarefa>> {
  if (!entrada || typeof entrada !== 'object') return { ok: false, erro: 'Dados inválidos.' };
  const e = entrada as Record<string, unknown>;
  const saida: Partial<DadosTarefa> = {};
  const presente = (k: string) => !parcial || k in e;

  if (presente('titulo')) {
    if (typeof e.titulo !== 'string' || !e.titulo.trim()) return { ok: false, erro: 'Dê um nome para a atividade.' };
    if (e.titulo.trim().length > LIMITE_TITULO) return { ok: false, erro: `O nome pode ter até ${LIMITE_TITULO} caracteres.` };
    saida.titulo = e.titulo.trim();
  }
  if (presente('descricao')) {
    const d = e.descricao ?? '';
    if (typeof d !== 'string') return { ok: false, erro: 'Descrição inválida.' };
    if (d.trim().length > LIMITE_DESCRICAO) return { ok: false, erro: `A descrição pode ter até ${LIMITE_DESCRICAO} caracteres.` };
    saida.descricao = d.trim();
  }
  if (presente('responsavel')) {
    if (!ehUsuario(e.responsavel)) return { ok: false, erro: 'Escolha o responsável: Roberto ou Tamires.' };
    saida.responsavel = e.responsavel;
  }
  if (presente('vencimento')) {
    const v = e.vencimento === '' || e.vencimento === undefined ? null : e.vencimento;
    if (v !== null && (typeof v !== 'string' || !ehDataValida(v))) return { ok: false, erro: 'Data de vencimento inválida.' };
    saida.vencimento = v as string | null;
  }
  if (presente('prioridade')) {
    if (typeof e.prioridade !== 'string' || !(PRIORIDADES as readonly string[]).includes(e.prioridade)) {
      return { ok: false, erro: 'Escolha a prioridade: baixa, média ou alta.' };
    }
    saida.prioridade = e.prioridade as Prioridade;
  }
  return { ok: true, valor: saida };
}

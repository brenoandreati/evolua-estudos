import type { Env } from './env';
import { lerCookie } from './http';

export const COOKIE = 'cantinho_sessao';
/** Há um acesso só, o da casa. */
const CASA = 'casa';
const DURACAO_MS = 90 * 24 * 60 * 60 * 1000; // 90 dias: o acesso continua mesmo fechando o navegador
const JANELA_TENTATIVAS_MS = 15 * 60 * 1000;
const MAX_TENTATIVAS = 10;

const encoder = new TextEncoder();

async function sha256(texto: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(texto)));
}

function hex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compara duas senhas sem revelar, pelo tempo de resposta, onde elas diferem. */
export async function senhasIguais(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([sha256(a), sha256(b)]);
  let diferenca = 0;
  for (let i = 0; i < ha.length; i++) diferenca |= ha[i] ^ hb[i];
  return diferenca === 0;
}

export function senhaConfigurada(env: Env): string | undefined {
  return env.SENHA && env.SENHA.length > 0 ? env.SENHA : undefined;
}

export async function bloqueado(env: Env, agora: number): Promise<boolean> {
  await env.DB.prepare('DELETE FROM tentativas_login WHERE em < ?').bind(agora - JANELA_TENTATIVAS_MS).run();
  const linha = await env.DB.prepare('SELECT COUNT(*) AS n FROM tentativas_login WHERE usuario = ?')
    .bind(CASA)
    .first<{ n: number }>();
  return (linha?.n ?? 0) >= MAX_TENTATIVAS;
}

export async function registrarFalha(env: Env, agora: number): Promise<void> {
  await env.DB.prepare('INSERT INTO tentativas_login (usuario, em) VALUES (?, ?)').bind(CASA, agora).run();
}

export async function criarSessao(env: Env, agora: number): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessoes WHERE expira_em < ?').bind(agora),
    env.DB.prepare('DELETE FROM tentativas_login WHERE usuario = ?').bind(CASA),
    env.DB.prepare('INSERT INTO sessoes (token_hash, usuario, expira_em) VALUES (?, ?, ?)').bind(
      hex(await sha256(token)),
      CASA,
      agora + DURACAO_MS,
    ),
  ]);
  return token;
}

export async function sessaoValida(env: Env, request: Request, agora: number): Promise<boolean> {
  const token = lerCookie(request, COOKIE);
  if (!token) return false;
  const linha = await env.DB.prepare('SELECT expira_em FROM sessoes WHERE token_hash = ?')
    .bind(hex(await sha256(token)))
    .first<{ expira_em: number }>();
  return !!linha && linha.expira_em >= agora;
}

export async function encerrarSessao(env: Env, request: Request): Promise<void> {
  const token = lerCookie(request, COOKIE);
  if (token) await env.DB.prepare('DELETE FROM sessoes WHERE token_hash = ?').bind(hex(await sha256(token))).run();
}

export function cookieSessao(token: string, request: Request): string {
  const seguro = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DURACAO_MS / 1000}${seguro}`;
}

export function cookieApagado(request: Request): string {
  const seguro = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${seguro}`;
}

import { USUARIOS, type Usuario } from '../shared/model';
import type { Env } from './env';
import { lerCookie } from './http';

export const COOKIE = 'cantinho_sessao';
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

export function senhaConfigurada(env: Env, usuario: Usuario): string | undefined {
  const senha = usuario === 'Roberto' ? env.SENHA_ROBERTO : env.SENHA_TAMIRES;
  return senha && senha.length > 0 ? senha : undefined;
}

export async function bloqueado(env: Env, usuario: Usuario, agora: number): Promise<boolean> {
  await env.DB.prepare('DELETE FROM tentativas_login WHERE em < ?').bind(agora - JANELA_TENTATIVAS_MS).run();
  const linha = await env.DB.prepare('SELECT COUNT(*) AS n FROM tentativas_login WHERE usuario = ?')
    .bind(usuario)
    .first<{ n: number }>();
  return (linha?.n ?? 0) >= MAX_TENTATIVAS;
}

export async function registrarFalha(env: Env, usuario: Usuario, agora: number): Promise<void> {
  await env.DB.prepare('INSERT INTO tentativas_login (usuario, em) VALUES (?, ?)').bind(usuario, agora).run();
}

export async function criarSessao(env: Env, usuario: Usuario, agora: number): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessoes WHERE expira_em < ?').bind(agora),
    env.DB.prepare('DELETE FROM tentativas_login WHERE usuario = ?').bind(usuario),
    env.DB.prepare('INSERT INTO sessoes (token_hash, usuario, expira_em) VALUES (?, ?, ?)').bind(
      hex(await sha256(token)),
      usuario,
      agora + DURACAO_MS,
    ),
  ]);
  return token;
}

export async function usuarioDaSessao(env: Env, request: Request, agora: number): Promise<Usuario | null> {
  const token = lerCookie(request, COOKIE);
  if (!token) return null;
  const linha = await env.DB.prepare('SELECT usuario, expira_em FROM sessoes WHERE token_hash = ?')
    .bind(hex(await sha256(token)))
    .first<{ usuario: string; expira_em: number }>();
  if (!linha || linha.expira_em < agora) return null;
  return (USUARIOS as readonly string[]).includes(linha.usuario) ? (linha.usuario as Usuario) : null;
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

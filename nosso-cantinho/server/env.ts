import type { Usuario } from '../shared/model';

export interface Env {
  DB: D1Database;
  SENHA_ROBERTO?: string;
  SENHA_TAMIRES?: string;
}

/** Dados que o middleware passa para as rotas. */
export interface Dados extends Record<string, unknown> {
  usuario: Usuario;
}

export type Rota = PagesFunction<Env, string, Dados>;

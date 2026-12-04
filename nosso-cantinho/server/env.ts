export interface Env {
  DB: D1Database;
  /** Senha única da casa (segredo da Cloudflare). */
  SENHA?: string;
}

export type Rota = PagesFunction<Env, string, Record<string, unknown>>;

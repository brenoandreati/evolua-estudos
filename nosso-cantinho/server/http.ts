export function json(corpo: unknown, status = 200, cabecalhos: HeadersInit = {}): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cabecalhos },
  });
}

export function erro(mensagem: string, status = 400): Response {
  return json({ erro: mensagem }, status);
}

export async function lerJson(request: Request): Promise<unknown> {
  if (!(request.headers.get('Content-Type') ?? '').includes('application/json')) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function lerCookie(request: Request, nome: string): string | null {
  const cabecalho = request.headers.get('Cookie') ?? '';
  for (const parte of cabecalho.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nome) return decodeURIComponent(v.join('='));
  }
  return null;
}

import type { Rota } from '../../server/env';
import { json } from '../../server/http';

export const onRequestGet: Rota = async ({ data }) => json({ usuario: data.usuario });

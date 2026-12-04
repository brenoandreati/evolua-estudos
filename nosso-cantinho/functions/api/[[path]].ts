import { erro } from '../../server/http';

// Qualquer outra rota /api que não existe.
export const onRequest = () => erro('Rota não encontrada.', 404);

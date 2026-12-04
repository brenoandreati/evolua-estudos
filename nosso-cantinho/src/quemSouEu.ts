import { ehUsuario, type Usuario } from '../shared/model';

// O acesso é um só para a casa. Para mostrar quem cadastrou e quem concluiu, cada aparelho lembra
// o nome escolhido por último em “Quem está cadastrando?”.
const CHAVE = 'cantinho:quem-sou-eu';

export function quemSouEu(): Usuario | null {
  const v = localStorage.getItem(CHAVE);
  return ehUsuario(v) ? v : null;
}

export function lembrarQuemSouEu(u: Usuario): void {
  localStorage.setItem(CHAVE, u);
}

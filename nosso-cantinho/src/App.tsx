import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { Login } from './Login';
import { Painel } from './Painel';

export function App() {
  const [estado, setEstado] = useState<'carregando' | 'fora' | 'dentro'>('carregando');

  useEffect(() => {
    api.eu().then(
      () => setEstado('dentro'),
      () => setEstado('fora'),
    );
  }, []);

  const perderSessao = useCallback(() => setEstado('fora'), []);
  const sair = useCallback(() => {
    void api.sair().finally(() => setEstado('fora'));
  }, []);

  if (estado === 'carregando') return <div className="abrindo" aria-label="Carregando" />;
  if (estado === 'fora') return <Login aoEntrar={() => setEstado('dentro')} />;
  return <Painel aoSair={sair} aoPerderSessao={perderSessao} />;
}

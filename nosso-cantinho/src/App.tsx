import { useCallback, useEffect, useState } from 'react';
import type { Usuario } from '../shared/model';
import { api } from './api';
import { Login } from './Login';
import { Painel } from './Painel';

export function App() {
  const [usuario, setUsuario] = useState<Usuario | null | 'carregando'>('carregando');

  useEffect(() => {
    api.eu().then(
      (r) => setUsuario(r.usuario),
      () => setUsuario(null),
    );
  }, []);

  const perderSessao = useCallback(() => setUsuario(null), []);
  const sair = useCallback(() => {
    void api.sair().finally(() => setUsuario(null));
  }, []);

  if (usuario === 'carregando') return <div className="abrindo" aria-label="Carregando" />;
  if (!usuario) return <Login aoEntrar={setUsuario} />;
  return <Painel key={usuario} usuario={usuario} aoSair={sair} aoPerderSessao={perderSessao} />;
}

import { HeartHandshake, LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, ErroApi } from './api';

export function Login({ aoEntrar }: { aoEntrar: () => void }) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    try {
      await api.entrar(senha);
      aoEntrar();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Algo deu errado. Tente de novo.');
      setEnviando(false);
    }
  }

  return (
    <main className="login">
      <form className="login-cartao" onSubmit={entrar}>
        <div className="login-marca">
          <span className="logo-grande" aria-hidden="true">
            <HeartHandshake size={34} />
          </span>
          <h1>Nosso Cantinho</h1>
          <p>As tarefas da nossa casa, num lugar só.</p>
        </div>

        <label className="campo">
          <span>Senha</span>
          <input
            type="password"
            autoComplete="current-password"
            autoFocus
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="Senha da casa"
            required
          />
        </label>

        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}

        <button className="botao-principal largo" type="submit" disabled={enviando}>
          <LogIn size={18} /> {enviando ? 'Acessando…' : 'Acessar'}
        </button>
        <p className="login-dica">Você continua conectado neste aparelho até tocar em “Sair”.</p>
      </form>
    </main>
  );
}

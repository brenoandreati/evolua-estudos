import { HeartHandshake, LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { USUARIOS, type Usuario } from '../shared/model';
import { api, ErroApi } from './api';
import { Avatar } from './ui';

const CHAVE_ULTIMO = 'cantinho:ultimo-usuario';

export function Login({ aoEntrar }: { aoEntrar: (u: Usuario) => void }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const salvo = localStorage.getItem(CHAVE_ULTIMO);
    return salvo === 'Roberto' || salvo === 'Tamires' ? salvo : null;
  });
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    if (!usuario) return setErro('Escolha quem está entrando.');
    setEnviando(true);
    setErro('');
    try {
      await api.entrar(usuario, senha);
      localStorage.setItem(CHAVE_ULTIMO, usuario);
      aoEntrar(usuario);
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

        <fieldset className="quem">
          <legend>Quem está entrando?</legend>
          <div className="quem-opcoes">
            {USUARIOS.map((u) => (
              <button
                key={u}
                type="button"
                className={`quem-opcao ${usuario === u ? 'ativo' : ''}`}
                aria-pressed={usuario === u}
                onClick={() => {
                  setUsuario(u);
                  setErro('');
                }}
              >
                <Avatar nome={u} tamanho="g" />
                <span>{u}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <label className="campo">
          <span>Senha</span>
          <input
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder={usuario ? `Senha de ${usuario}` : 'Sua senha'}
            required
          />
        </label>

        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}

        <button className="botao-principal largo" type="submit" disabled={enviando}>
          <LogIn size={18} /> {enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="login-dica">Você continua conectado neste aparelho até tocar em “Sair”.</p>
      </form>
    </main>
  );
}

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import type { Usuario } from '../shared/model';

export function Avatar({ nome, tamanho = 'm' }: { nome: Usuario; tamanho?: 'p' | 'm' | 'g' }) {
  return (
    <span className={`avatar avatar-${nome.toLowerCase()} avatar-${tamanho}`} aria-hidden="true">
      {nome[0]}
    </span>
  );
}

export function Modal({
  titulo,
  aoFechar,
  children,
  rodape,
}: {
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
  rodape?: ReactNode;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    document.addEventListener('keydown', aoTeclar);
    document.body.classList.add('sem-rolagem');
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.classList.remove('sem-rolagem');
      anterior?.focus?.();
    };
  }, [aoFechar]);

  return (
    <div className="fundo-modal" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} ref={caixa}>
        <header className="modal-topo">
          <h2>{titulo}</h2>
          <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar">
            <X size={20} />
          </button>
        </header>
        <div className="modal-corpo">{children}</div>
        {rodape && <footer className="modal-rodape">{rodape}</footer>}
      </div>
    </div>
  );
}

export interface Aviso {
  id: number;
  texto: string;
  acao?: { rotulo: string; executar: () => void };
}

export function Avisos({ aviso, aoFechar }: { aviso: Aviso | null; aoFechar: () => void }) {
  useEffect(() => {
    if (!aviso) return;
    const t = window.setTimeout(aoFechar, aviso.acao ? 5000 : 3500);
    return () => window.clearTimeout(t);
  }, [aviso, aoFechar]);
  if (!aviso) return null;
  return (
    <div className="aviso" role="status" key={aviso.id}>
      <span>{aviso.texto}</span>
      {aviso.acao && (
        <button
          type="button"
          onClick={() => {
            aviso.acao!.executar();
            aoFechar();
          }}
        >
          {aviso.acao.rotulo}
        </button>
      )}
    </div>
  );
}

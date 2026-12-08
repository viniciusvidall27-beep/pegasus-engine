import type { ReactNode } from 'react';
import type { PainelLateral } from '../tipos.js';
import {
  IconeEntidades,
  IconeExplorador,
  IconeMapa,
  IconePixel,
  IconeSnapshots,
  IconeSons,
} from './icones.js';

interface Props {
  ativo: PainelLateral;
  aoTrocar: (painel: PainelLateral) => void;
}

interface PropsBotao {
  titulo: string;
  ativo?: boolean;
  desabilitado?: boolean;
  aoClicar?: () => void;
  children: ReactNode;
}

function Botao({ titulo, ativo = false, desabilitado = false, aoClicar, children }: PropsBotao) {
  return (
    <button
      type="button"
      title={desabilitado ? `${titulo} (em breve)` : titulo}
      aria-label={titulo}
      aria-pressed={ativo}
      disabled={desabilitado}
      onClick={aoClicar}
      className={[
        'flex h-12 w-12 items-center justify-center border-l-2',
        ativo ? 'border-destaque text-white' : 'border-transparent text-texto-fraco',
        desabilitado ? 'cursor-not-allowed opacity-35' : 'hover:text-white',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

/** Barra vertical de ícones à esquerda, como a do VS Code. */
export function BarraAtividades({ ativo, aoTrocar }: Props) {
  return (
    <nav className="flex w-12 shrink-0 flex-col items-center bg-atividades pt-1">
      <img src="/logo.png" alt="Pegasus Engine" className="mb-2 mt-1 h-9 w-auto" />
      <Botao
        titulo="Explorador"
        ativo={ativo === 'explorador'}
        aoClicar={() => aoTrocar('explorador')}
      >
        <IconeExplorador />
      </Botao>
      <Botao
        titulo="Snapshots"
        ativo={ativo === 'snapshots'}
        aoClicar={() => aoTrocar('snapshots')}
      >
        <IconeSnapshots />
      </Botao>
      {/* Ferramentas das próximas etapas do MVP: aparecem desabilitadas até existirem. */}
      <Botao titulo="Editor de pixel" desabilitado>
        <IconePixel />
      </Botao>
      <Botao titulo="Editor de mapa" desabilitado>
        <IconeMapa />
      </Botao>
      <Botao titulo="Entidades" desabilitado>
        <IconeEntidades />
      </Botao>
      <Botao titulo="Sons" desabilitado>
        <IconeSons />
      </Botao>
    </nav>
  );
}

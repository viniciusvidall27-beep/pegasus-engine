import { useEffect, useRef } from 'react';
import type { EntradaLog } from '../tipos.js';
import { IconeLixeira } from './icones.js';

interface Props {
  logs: EntradaLog[];
  aoLimpar: () => void;
}

const COR_NIVEL = {
  info: 'text-texto',
  aviso: 'text-aviso',
  erro: 'text-erro',
} as const;

/** Console na parte de baixo: mensagens do editor, do servidor e do jogo. */
export function PainelConsole({ logs, aoLimpar }: Props) {
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ block: 'end' });
  }, [logs]);

  return (
    <section className="flex h-full flex-col border-t border-borda bg-lateral">
      <header className="flex items-center px-3 py-1">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-texto-fraco">
          Console
        </h2>
        <button
          type="button"
          onClick={aoLimpar}
          title="Limpar console"
          aria-label="Limpar console"
          className="ml-auto rounded p-0.5 text-texto-fraco hover:bg-white/10 hover:text-white"
        >
          <IconeLixeira tamanho={16} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2 font-mono text-[12px]">
        {logs.map((log) => (
          <div key={log.id} className={`whitespace-pre-wrap ${COR_NIVEL[log.nivel]}`}>
            <span className="text-texto-fraco">
              [{log.hora}] [{log.origem}]
            </span>{' '}
            {log.texto}
          </div>
        ))}
        <div ref={fim} />
      </div>
    </section>
  );
}

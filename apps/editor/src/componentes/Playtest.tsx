import { useCallback, useEffect, useRef } from 'react';
import {
  ehMensagemDoPlaytest,
  type MensagemParaPlaytest,
  type NivelLog,
  type ProjetoCompleto,
} from '@pegasus/schemas';
import { IconePlay, IconeReiniciar } from './icones.js';

interface Props {
  dados: ProjetoCompleto | null;
  /** Muda sempre que os dados devem ser recarregados no jogo. */
  versao: number;
  fps: number | null;
  aoLog: (nivel: NivelLog, texto: string) => void;
  aoFps: (fps: number) => void;
  /** Busca os dados mais recentes do servidor e roda de novo. */
  aoRodar: () => void;
}

/**
 * Roda o jogo num iframe isolado (sandbox sem "allow-same-origin"):
 * o código do jogo não consegue acessar o editor, o servidor nem os arquivos.
 */
export function Playtest({ dados, versao, fps, aoLog, aoFps, aoRodar }: Props) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const pronto = useRef(false);

  const enviar = useCallback((mensagem: MensagemParaPlaytest) => {
    // O iframe isolado não tem origem própria, então o destino precisa ser '*'.
    iframe.current?.contentWindow?.postMessage(mensagem, '*');
  }, []);

  const carregar = useCallback(() => {
    if (!dados || !pronto.current) return;
    enviar({ tipo: 'carregar', projeto: dados.projeto, mapas: dados.mapas });
    iframe.current?.focus();
  }, [dados, enviar]);

  // Mensagens que chegam do jogo.
  useEffect(() => {
    function aoMensagem(evento: MessageEvent) {
      if (evento.source !== iframe.current?.contentWindow) return;
      if (!ehMensagemDoPlaytest(evento.data)) return;
      const msg = evento.data;
      if (msg.tipo === 'pronto') {
        pronto.current = true;
        carregar();
      } else if (msg.tipo === 'fps') {
        aoFps(msg.valor);
      } else {
        aoLog(msg.nivel, msg.texto);
      }
    }
    window.addEventListener('message', aoMensagem);
    return () => window.removeEventListener('message', aoMensagem);
  }, [carregar, aoFps, aoLog]);

  // Recarrega o jogo quando chegam dados novos.
  useEffect(() => {
    carregar();
    // "versao" força o recarregamento mesmo que os dados sejam iguais.
  }, [versao, carregar]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-borda bg-aba px-2 py-1">
        <button
          type="button"
          onClick={aoRodar}
          disabled={!dados}
          title="Rodar com os arquivos salvos"
          className="flex items-center gap-1 rounded px-2 py-0.5 text-sucesso hover:bg-white/10 disabled:opacity-40"
        >
          <IconePlay tamanho={16} /> Rodar
        </button>
        <button
          type="button"
          onClick={() => enviar({ tipo: 'reiniciar' })}
          disabled={!dados}
          title="Reiniciar o jogo do começo"
          className="flex items-center gap-1 rounded px-2 py-0.5 hover:bg-white/10 disabled:opacity-40"
        >
          <IconeReiniciar tamanho={16} /> Reiniciar
        </button>
        <span className="ml-3 text-[12px] text-texto-fraco">
          Clique no jogo e use as setas ou WASD para andar.
        </span>
        <span className="ml-auto font-mono text-[12px] text-texto-fraco">FPS: {fps ?? '—'}</span>
      </div>

      <div className="relative min-h-0 flex-1 bg-black">
        {!dados && (
          <div className="absolute inset-0 flex items-center justify-center text-texto-fraco">
            Abra ou crie um projeto para jogar.
          </div>
        )}
        <iframe
          ref={iframe}
          title="Playtest"
          src="/playtest/index.html"
          sandbox="allow-scripts"
          className="h-full w-full border-0"
        />
      </div>
    </div>
  );
}

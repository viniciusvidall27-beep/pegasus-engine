import type { KeyboardEvent } from 'react';

interface Props {
  caminho: string;
  texto: string;
  alterado: boolean;
  salvando: boolean;
  aoMudar: (texto: string) => void;
  aoSalvar: () => void;
}

/**
 * Editor de texto simples para os arquivos JSON do projeto.
 * Ctrl+S salva. Tab insere dois espaços em vez de trocar o foco.
 */
export function EditorArquivo({ caminho, texto, alterado, salvando, aoMudar, aoSalvar }: Props) {
  function aoTeclar(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 's') {
      evento.preventDefault();
      aoSalvar();
      return;
    }
    if (evento.key === 'Tab') {
      evento.preventDefault();
      const alvo = evento.currentTarget;
      const { selectionStart: inicio, selectionEnd: fim } = alvo;
      const novo = `${texto.slice(0, inicio)}  ${texto.slice(fim)}`;
      aoMudar(novo);
      requestAnimationFrame(() => alvo.setSelectionRange(inicio + 2, inicio + 2));
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-borda bg-aba px-3 py-1 text-[12px]">
        <span className="font-mono text-texto-fraco">{caminho}</span>
        <button
          type="button"
          onClick={aoSalvar}
          disabled={!alterado || salvando}
          className="ml-auto rounded bg-destaque px-2 py-0.5 text-white disabled:opacity-40"
        >
          {salvando ? 'Salvando...' : 'Salvar (Ctrl+S)'}
        </button>
      </div>
      <textarea
        value={texto}
        onChange={(e) => aoMudar(e.target.value)}
        onKeyDown={aoTeclar}
        spellCheck={false}
        aria-label={`Conteúdo de ${caminho}`}
        className="min-h-0 flex-1 resize-none bg-editor p-3 font-mono text-[12.5px] leading-[1.5] text-texto outline-none"
      />
    </div>
  );
}

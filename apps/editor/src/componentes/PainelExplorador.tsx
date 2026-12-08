import { useState, type FormEvent } from 'react';
import type { ProjetoCompleto, ResumoProjeto } from '@pegasus/schemas';
import { IconeArquivo } from './icones.js';

interface Props {
  projetos: ResumoProjeto[];
  aberto: ProjetoCompleto | null;
  arquivosAlterados: Set<string>;
  aoAbrirProjeto: (id: string) => void;
  aoCriarProjeto: (nome: string) => Promise<boolean>;
  aoAbrirArquivo: (caminho: string) => void;
}

function TituloSecao({ children }: { children: string }) {
  return (
    <h2 className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-texto-fraco">
      {children}
    </h2>
  );
}

export function PainelExplorador(props: Props) {
  const { projetos, aberto, arquivosAlterados, aoAbrirProjeto, aoAbrirArquivo } = props;
  const [nome, setNome] = useState('');
  const [criando, setCriando] = useState(false);

  async function criar(evento: FormEvent) {
    evento.preventDefault();
    if (!nome.trim() || criando) return;
    setCriando(true);
    const ok = await props.aoCriarProjeto(nome.trim());
    setCriando(false);
    if (ok) setNome('');
  }

  const arquivos = aberto
    ? ['project.json', ...Object.keys(aberto.mapas).map((id) => `mapas/${id}.json`)]
    : [];

  return (
    <div className="flex h-full flex-col">
      <TituloSecao>Projetos</TituloSecao>
      <ul className="max-h-48 overflow-y-auto">
        {projetos.length === 0 && (
          <li className="px-4 py-1 text-texto-fraco">Nenhum projeto ainda. Crie um abaixo.</li>
        )}
        {projetos.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => aoAbrirProjeto(p.id)}
              className={[
                'w-full truncate px-4 py-1 text-left hover:bg-white/5',
                aberto?.projeto.id === p.id ? 'bg-white/10 text-white' : '',
              ].join(' ')}
            >
              {p.nome}
              <span className="ml-2 font-mono text-[11px] text-texto-fraco">{p.id}</span>
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={criar} className="flex gap-1 px-4 py-2">
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Nome do novo projeto"
          maxLength={80}
          aria-label="Nome do novo projeto"
          className="min-w-0 flex-1 rounded border border-borda bg-editor px-2 py-1 outline-none focus:border-destaque"
        />
        <button
          type="submit"
          disabled={!nome.trim() || criando}
          className="rounded bg-destaque px-2 py-1 text-white disabled:opacity-40"
        >
          Criar
        </button>
      </form>

      {aberto && (
        <>
          <TituloSecao>{`Arquivos · ${aberto.projeto.nome}`}</TituloSecao>
          <ul className="overflow-y-auto">
            {arquivos.map((caminho) => (
              <li key={caminho}>
                <button
                  type="button"
                  onClick={() => aoAbrirArquivo(caminho)}
                  className="flex w-full items-center gap-2 px-4 py-1 text-left hover:bg-white/5"
                >
                  <span className="text-texto-fraco">
                    <IconeArquivo tamanho={15} />
                  </span>
                  <span className="truncate font-mono text-[12px]">{caminho}</span>
                  {arquivosAlterados.has(caminho) && (
                    <span className="ml-auto text-aviso" title="Alterações não salvas">
                      ●
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-auto px-4 pb-3 pt-2 text-[11px] leading-relaxed text-texto-fraco">
            Por enquanto os arquivos são editados como JSON. Os editores visuais de mapa, pixel art
            e entidades entram nas próximas etapas.
          </p>
        </>
      )}
    </div>
  );
}

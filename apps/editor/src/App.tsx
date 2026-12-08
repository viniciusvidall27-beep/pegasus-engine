import { BarraAtividades } from './componentes/BarraAtividades.js';
import { BarraStatus } from './componentes/BarraStatus.js';
import { EditorArquivo } from './componentes/EditorArquivo.js';
import { IconeFechar } from './componentes/icones.js';
import { PainelConsole } from './componentes/PainelConsole.js';
import { PainelExplorador } from './componentes/PainelExplorador.js';
import { PainelSnapshots } from './componentes/PainelSnapshots.js';
import { Playtest } from './componentes/Playtest.js';
import { ABA_PLAYTEST } from './tipos.js';
import { useEstudio } from './useEstudio.js';

export function App() {
  const e = useEstudio();
  const arquivoAtivo = e.abaAtiva !== ABA_PLAYTEST ? e.arquivos[e.abaAtiva] : undefined;

  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1">
        <BarraAtividades ativo={e.painel} aoTrocar={e.setPainel} />

        <aside className="w-64 shrink-0 overflow-hidden border-r border-borda bg-lateral">
          {e.painel === 'explorador' ? (
            <PainelExplorador
              projetos={e.projetos}
              aberto={e.aberto}
              arquivosAlterados={e.arquivosAlterados}
              aoAbrirProjeto={(id) => void e.abrirProjeto(id)}
              aoCriarProjeto={e.criarProjeto}
              aoAbrirArquivo={e.abrirArquivo}
            />
          ) : (
            <PainelSnapshots
              projetoAberto={e.aberto !== null}
              snapshots={e.snapshots}
              aoRestaurar={e.restaurarSnapshot}
            />
          )}
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          {/* Abas */}
          <div className="flex shrink-0 overflow-x-auto bg-lateral" role="tablist">
            {e.abas.map((aba) => {
              const ativa = aba === e.abaAtiva;
              return (
                <div
                  key={aba}
                  className={[
                    'flex items-center gap-1 border-r border-borda pl-3 pr-1',
                    ativa ? 'bg-editor text-white' : 'bg-aba text-texto-fraco',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={ativa}
                    onClick={() => e.setAbaAtiva(aba)}
                    className="py-1.5 font-mono text-[12px]"
                  >
                    {aba === ABA_PLAYTEST ? '▶ Playtest' : aba}
                    {e.arquivosAlterados.has(aba) && <span className="ml-1 text-aviso">●</span>}
                  </button>
                  {aba !== ABA_PLAYTEST ? (
                    <button
                      type="button"
                      onClick={() => e.fecharAba(aba)}
                      aria-label={`Fechar ${aba}`}
                      className="rounded p-0.5 hover:bg-white/10"
                    >
                      <IconeFechar tamanho={14} />
                    </button>
                  ) : (
                    <span className="w-2" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Área central + console */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1">
              {/* O playtest fica sempre montado (só escondido) para o jogo não reiniciar ao trocar de aba. */}
              <div className={e.abaAtiva === ABA_PLAYTEST ? 'h-full' : 'hidden'}>
                <Playtest
                  dados={e.aberto}
                  versao={e.versaoPlaytest}
                  fps={e.fps}
                  aoLog={e.logDoPlaytest}
                  aoFps={e.setFps}
                  aoRodar={() => void e.recarregarProjeto()}
                />
              </div>
              {arquivoAtivo && (
                <EditorArquivo
                  caminho={e.abaAtiva}
                  texto={arquivoAtivo.texto}
                  alterado={e.arquivosAlterados.has(e.abaAtiva)}
                  salvando={e.salvando === e.abaAtiva}
                  aoMudar={(texto) => e.editarArquivo(e.abaAtiva, texto)}
                  aoSalvar={() => void e.salvarArquivo(e.abaAtiva)}
                />
              )}
            </div>
            <div className="h-44 shrink-0">
              <PainelConsole logs={e.logs} aoLimpar={e.limparLogs} />
            </div>
          </div>
        </main>
      </div>

      <BarraStatus
        nomeProjeto={e.aberto?.projeto.nome ?? null}
        fps={e.fps}
        alteracoesPendentes={e.arquivosAlterados.size}
      />
    </div>
  );
}

import { useState } from 'react';
import type { InfoSnapshot } from '@pegasus/schemas';

interface Props {
  projetoAberto: boolean;
  snapshots: InfoSnapshot[];
  aoRestaurar: (id: string) => Promise<void>;
}

function formatarData(iso: string): string {
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? iso : data.toLocaleString('pt-BR');
}

/** Lista as versões salvas automaticamente e permite voltar para qualquer uma. */
export function PainelSnapshots({ projetoAberto, snapshots, aoRestaurar }: Props) {
  const [confirmando, setConfirmando] = useState<string | null>(null);

  if (!projetoAberto) {
    return <p className="px-4 py-3 text-texto-fraco">Abra um projeto para ver os snapshots.</p>;
  }

  return (
    <div className="flex h-full flex-col">
      <h2 className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-texto-fraco">
        Snapshots
      </h2>
      <p className="px-4 pb-2 text-[11px] leading-relaxed text-texto-fraco">
        Antes de cada salvamento, a versão anterior do arquivo é guardada aqui. Restaurar também
        cria um snapshot, então dá para desfazer.
      </p>
      {snapshots.length === 0 && (
        <p className="px-4 py-1 text-texto-fraco">Nenhum snapshot ainda. Salve algum arquivo.</p>
      )}
      <ul className="overflow-y-auto">
        {snapshots.map((s) => (
          <li key={s.id} className="border-b border-borda/60 px-4 py-2">
            <div className="text-texto">{formatarData(s.criadoEm)}</div>
            <div className="truncate font-mono text-[11px] text-texto-fraco">
              {s.arquivos.join(', ')}
            </div>
            {confirmando === s.id ? (
              <div className="mt-1 flex items-center gap-2 text-[12px]">
                <span>Restaurar esta versão?</span>
                <button
                  type="button"
                  className="rounded bg-destaque px-2 text-white"
                  onClick={() => {
                    setConfirmando(null);
                    void aoRestaurar(s.id);
                  }}
                >
                  Sim
                </button>
                <button
                  type="button"
                  className="rounded px-2 hover:bg-white/10"
                  onClick={() => setConfirmando(null)}
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="mt-1 text-[12px] text-destaque hover:underline"
                onClick={() => setConfirmando(s.id)}
              >
                Restaurar
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

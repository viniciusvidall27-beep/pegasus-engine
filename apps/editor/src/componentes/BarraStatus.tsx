interface Props {
  nomeProjeto: string | null;
  fps: number | null;
  alteracoesPendentes: number;
}

export function BarraStatus({ nomeProjeto, fps, alteracoesPendentes }: Props) {
  return (
    <footer className="flex h-6 shrink-0 items-center gap-4 bg-status px-3 text-[12px] text-white">
      <span>Pegasus Engine</span>
      <span>{nomeProjeto ?? 'Nenhum projeto aberto'}</span>
      {alteracoesPendentes > 0 && (
        <span className="text-aviso">
          {alteracoesPendentes} arquivo(s) com alterações não salvas
        </span>
      )}
      <span className="ml-auto font-mono">FPS {fps ?? '—'}</span>
    </footer>
  );
}

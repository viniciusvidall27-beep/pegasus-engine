import type { ReactNode } from 'react';

interface PropsIcone {
  tamanho?: number;
}

function Icone({ tamanho = 22, children }: PropsIcone & { children: ReactNode }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconeExplorador = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />
  </Icone>
);

export const IconeSnapshots = (p: PropsIcone) => (
  <Icone {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Icone>
);

export const IconePixel = (p: PropsIcone) => (
  <Icone {...p}>
    <rect x="4" y="4" width="16" height="16" rx="1" />
    <path d="M4 10h16M4 15h16M10 4v16M15 4v16" />
  </Icone>
);

export const IconeMapa = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
    <path d="M9 4v14M15 6v14" />
  </Icone>
);

export const IconeEntidades = (p: PropsIcone) => (
  <Icone {...p}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5" />
  </Icone>
);

export const IconeSons = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </Icone>
);

export const IconeArquivo = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4" />
  </Icone>
);

export const IconePlay = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
  </Icone>
);

export const IconeReiniciar = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
    <path d="M4.5 4.5v4h4" />
  </Icone>
);

export const IconeFechar = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icone>
);

export const IconeLixeira = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" />
  </Icone>
);

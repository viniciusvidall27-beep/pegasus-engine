import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface Config {
  porta: number;
  /** Sempre 127.0.0.1: o servidor só aceita conexões do próprio computador. */
  host: string;
  pastaProjetos: string;
  /** Pasta com o build do editor (index.html). Null em desenvolvimento, quando o Vite serve o editor. */
  pastaEditor: string | null;
  /** Pasta com o build do runtime do playtest. */
  pastaPlaytest: string | null;
  abrirNavegador: boolean;
}

const PORTA_PADRAO = 4317;

function lerPorta(): number {
  const texto = process.env.PEGASUS_PORTA;
  if (!texto) return PORTA_PADRAO;
  const porta = Number(texto);
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
    throw new Error(`PEGASUS_PORTA inválida: "${texto}"`);
  }
  return porta;
}

/** Procura a raiz do repositório subindo a partir de uma pasta (usado em desenvolvimento). */
function acharRaizRepo(inicio: string): string | null {
  let atual = path.resolve(inicio);
  for (;;) {
    if (existsSync(path.join(atual, 'packages', 'runtime', 'package.json'))) return atual;
    const pai = path.dirname(atual);
    if (pai === atual) return null;
    atual = pai;
  }
}

function primeiraQueExiste(candidatas: (string | null)[]): string | null {
  for (const pasta of candidatas) {
    if (pasta && existsSync(path.join(pasta, 'index.html'))) return pasta;
  }
  return null;
}

export function lerConfig(): Config {
  // No build empacotado (servidor.cjs ou .exe), os arquivos estáticos ficam em "publico/" ao lado do servidor.
  const pastaDoBundle = typeof __dirname !== 'undefined' ? path.join(__dirname, 'publico') : null;
  const raizRepo = acharRaizRepo(process.cwd());

  return {
    porta: lerPorta(),
    host: '127.0.0.1',
    pastaProjetos:
      process.env.PEGASUS_PROJETOS ?? path.join(os.homedir(), 'PegasusEngine', 'Projetos'),
    pastaEditor: primeiraQueExiste([
      pastaDoBundle && path.join(pastaDoBundle, 'editor'),
      raizRepo && process.env.NODE_ENV === 'production'
        ? path.join(raizRepo, 'apps', 'editor', 'dist')
        : null,
    ]),
    pastaPlaytest: primeiraQueExiste([
      pastaDoBundle && path.join(pastaDoBundle, 'playtest'),
      raizRepo && path.join(raizRepo, 'packages', 'runtime', 'dist'),
    ]),
    abrirNavegador: process.env.PEGASUS_ABRIR_NAVEGADOR !== '0' && pastaDoBundle !== null,
  };
}

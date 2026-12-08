// Copia os builds do editor e do runtime para apps/servidor/dist/publico,
// que é de onde o servidor empacotado (servidor.cjs e o .exe) serve os arquivos.
import { cpSync, existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destino = path.join(raiz, 'apps', 'servidor', 'dist', 'publico');

const origens = {
  editor: path.join(raiz, 'apps', 'editor', 'dist'),
  playtest: path.join(raiz, 'packages', 'runtime', 'dist'),
};

rmSync(destino, { recursive: true, force: true });
for (const [nome, origem] of Object.entries(origens)) {
  if (!existsSync(path.join(origem, 'index.html'))) {
    console.error(`Build de "${nome}" não encontrado em ${origem}. Rode "npm run build" na raiz.`);
    process.exit(1);
  }
  cpSync(origem, path.join(destino, nome), { recursive: true });
}
console.log(`Arquivos públicos copiados para ${path.relative(raiz, destino)}`);

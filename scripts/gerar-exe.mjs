// Gera o executável da Pegasus Engine com o @yao-pkg/pkg.
// O .exe leva junto o Node.js, o servidor, o editor e o runtime: não precisa instalar nada.
//
// Uso: npm run gerar:exe              → saida/PegasusEngine.exe (Windows)
//      node scripts/gerar-exe.mjs linux → saida/pegasus-engine-linux (útil para testar)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pastaDist = path.join(raiz, 'apps', 'servidor', 'dist');
const pastaSaida = path.join(raiz, 'saida');

const alvos = {
  windows: { target: 'node22-win-x64', arquivo: 'PegasusEngine.exe' },
  linux: { target: 'node22-linux-x64', arquivo: 'pegasus-engine-linux' },
};
const alvo = alvos[process.argv[2] ?? 'windows'];
if (!alvo) {
  console.error(`Alvo desconhecido. Use: ${Object.keys(alvos).join(', ')}`);
  process.exit(1);
}

if (
  !existsSync(path.join(pastaDist, 'servidor.cjs')) ||
  !existsSync(path.join(pastaDist, 'publico'))
) {
  console.error('Build não encontrado. Rode "npm run build" antes.');
  process.exit(1);
}

// Configuração do pkg: o servidor é a entrada e a pasta "publico" vai embutida no executável.
writeFileSync(
  path.join(pastaDist, 'package.json'),
  JSON.stringify(
    {
      name: 'pegasus-engine',
      version: '0.1.0',
      bin: 'servidor.cjs',
      pkg: { assets: ['publico/**/*'] },
    },
    null,
    2,
  ),
);

mkdirSync(pastaSaida, { recursive: true });
const destino = path.join(pastaSaida, alvo.arquivo);
const binPkg = path.join(
  raiz,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'pkg.cmd' : 'pkg',
);

console.log(`Gerando ${path.relative(raiz, destino)} (${alvo.target})...`);
// --no-bytecode: empacota o JavaScript como texto. Com bytecode, o V8 do pkg quebra ao montar
// rastros de pilha (erro "Script::GetPositionInfo"). --public é necessário junto com isso.
const argumentos = [
  pastaDist,
  '--targets',
  alvo.target,
  '--output',
  destino,
  '--compress',
  'GZip',
  '--no-bytecode',
  '--public',
  '--public-packages',
  '*',
];
execFileSync(binPkg, argumentos, {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
console.log(`Pronto: ${destino}`);

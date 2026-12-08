import { exec } from 'node:child_process';
import { criarApp } from './app.js';
import { ArmazenamentoDisco } from './armazenamento/ArmazenamentoDisco.js';
import { lerConfig } from './config.js';

/** Abre o navegador padrão no endereço do editor (Windows, macOS ou Linux). */
function abrirNavegador(url: string): void {
  const comando =
    process.platform === 'win32'
      ? `start "" "${url}"`
      : process.platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`;
  exec(comando, (erro) => {
    if (erro) console.warn(`Não consegui abrir o navegador. Acesse ${url} manualmente.`);
  });
}

async function principal(): Promise<void> {
  const config = lerConfig();
  const armazenamento = new ArmazenamentoDisco(config.pastaProjetos);
  await armazenamento.iniciar();

  const app = await criarApp({
    armazenamento,
    pastaEditor: config.pastaEditor,
    pastaPlaytest: config.pastaPlaytest,
  });

  const url = `http://localhost:${config.porta}`;
  try {
    await app.listen({ port: config.porta, host: config.host });
  } catch (erro) {
    const codigo = (erro as NodeJS.ErrnoException).code;
    if (codigo === 'EADDRINUSE') {
      console.error(
        `A porta ${config.porta} já está em uso. A Pegasus Engine já está aberta? ` +
          `Se não, feche o programa que usa a porta ou defina PEGASUS_PORTA.`,
      );
    } else {
      console.error(erro);
    }
    process.exit(1);
  }

  console.info('');
  console.info('  Pegasus Engine rodando');
  console.info(`  Editor:   ${config.pastaEditor ? url : 'http://localhost:5173 (Vite)'}`);
  console.info(`  Projetos: ${armazenamento.pastaRaiz}`);
  if (!config.pastaPlaytest) {
    console.warn(
      '  Aviso: build do runtime não encontrado. Rode "npm run build -w @pegasus/runtime".',
    );
  }
  console.info('  Para fechar, feche esta janela ou aperte Ctrl+C.');
  console.info('');

  if (config.abrirNavegador && config.pastaEditor) abrirNavegador(url);

  const encerrar = () => {
    void app.close().then(() => process.exit(0));
  };
  process.on('SIGINT', encerrar);
  process.on('SIGTERM', encerrar);
}

void principal();

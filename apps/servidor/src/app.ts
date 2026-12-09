import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import {
  ErroConflito,
  ErroDadosInvalidos,
  ErroNaoEncontrado,
  type Armazenamento,
} from './armazenamento/Armazenamento.js';

export interface OpcoesApp {
  armazenamento: Armazenamento;
  pastaEditor: string | null;
  pastaPlaytest: string | null;
  /** Desliga os logs nos testes. */
  silencioso?: boolean;
}

/** Cabeçalho exigido nas chamadas que alteram dados (proteção contra sites maliciosos). */
export const CABECALHO_PEGASUS = 'x-pegasus';

const HOSTS_PERMITIDOS = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const TAMANHO_MAXIMO_CORPO = 5 * 1024 * 1024;

interface ParamsProjeto {
  id: string;
}
interface ParamsMapa extends ParamsProjeto {
  mapa: string;
}
interface ParamsSnapshot extends ParamsProjeto {
  snapshot: string;
}
interface ParamsAsset extends ParamsProjeto {
  asset: string;
}
interface CorpoAsset {
  asset?: unknown;
  /** A imagem PNG transformada em texto (base64), para caber dentro do JSON. */
  pngBase64?: unknown;
}

/**
 * Monta o servidor HTTP com a API de projetos e os arquivos estáticos.
 * Separado do index.ts para poder ser testado sem abrir porta de rede.
 */
export async function criarApp(opcoes: OpcoesApp): Promise<FastifyInstance> {
  const app = Fastify({
    logger: opcoes.silencioso ? false : { level: 'warn' },
    bodyLimit: TAMANHO_MAXIMO_CORPO,
  });
  const { armazenamento } = opcoes;

  app.addHook('onRequest', protegerRequisicao);
  app.setErrorHandler(tratarErro);

  // ---------------------------------------------------------------- API

  app.get('/api/saude', async () => ({ ok: true }));

  app.get('/api/projetos', async () => armazenamento.listarProjetos());

  app.post<{ Body: { nome?: unknown } }>('/api/projetos', async (req, res) => {
    const nome = typeof req.body?.nome === 'string' ? req.body.nome : '';
    const criado = await armazenamento.criarProjeto(nome);
    return res.code(201).send(criado);
  });

  app.get<{ Params: ParamsProjeto }>('/api/projetos/:id', async (req) =>
    armazenamento.abrirProjeto(req.params.id),
  );

  app.put<{ Params: ParamsProjeto; Body: { projeto?: unknown } }>(
    '/api/projetos/:id',
    async (req, res) => {
      await armazenamento.salvarProjeto(req.params.id, req.body?.projeto);
      return res.code(204).send();
    },
  );

  app.put<{ Params: ParamsMapa; Body: { mapa?: unknown } }>(
    '/api/projetos/:id/mapas/:mapa',
    async (req, res) => {
      await armazenamento.salvarMapa(req.params.id, req.params.mapa, req.body?.mapa);
      return res.code(204).send();
    },
  );

  app.get<{ Params: ParamsProjeto }>('/api/projetos/:id/snapshots', async (req) =>
    armazenamento.listarSnapshots(req.params.id),
  );

  app.post<{ Params: ParamsSnapshot }>(
    '/api/projetos/:id/snapshots/:snapshot/restaurar',
    async (req, res) => {
      await armazenamento.restaurarSnapshot(req.params.id, req.params.snapshot);
      return res.code(204).send();
    },
  );

  // ------------------------------------------------- Assets (versão 0.2)

  app.get<{ Params: ParamsProjeto }>('/api/projetos/:id/assets', async (req) =>
    armazenamento.listarAssets(req.params.id),
  );

  app.put<{ Params: ParamsAsset; Body: CorpoAsset }>(
    '/api/projetos/:id/assets/:asset',
    async (req, res) => {
      const png = decodificarBase64(req.body?.pngBase64);
      await armazenamento.salvarAsset(req.params.id, req.params.asset, req.body?.asset, png);
      return res.code(204).send();
    },
  );

  app.get<{ Params: ParamsAsset }>('/api/projetos/:id/assets/:asset/png', async (req, res) => {
    const png = await armazenamento.lerPngAsset(req.params.id, req.params.asset);
    // no-store: o navegador não guarda cópia, então a imagem nova aparece logo depois de salvar.
    return res.type('image/png').header('cache-control', 'no-store').send(Buffer.from(png));
  });

  app.delete<{ Params: ParamsAsset }>('/api/projetos/:id/assets/:asset', async (req, res) => {
    await armazenamento.apagarAsset(req.params.id, req.params.asset);
    return res.code(204).send();
  });

  // ------------------------------------------------- Arquivos estáticos

  if (opcoes.pastaPlaytest) {
    await app.register(fastifyStatic, {
      root: opcoes.pastaPlaytest,
      prefix: '/playtest/',
      decorateReply: false,
    });
  }

  if (opcoes.pastaEditor) {
    await app.register(fastifyStatic, { root: opcoes.pastaEditor, prefix: '/' });
    // Qualquer rota desconhecida fora da API devolve o editor (aplicação de página única).
    app.setNotFoundHandler((req, res) => {
      if (req.url.startsWith('/api/')) {
        return res.code(404).send({ mensagem: 'Rota não encontrada' });
      }
      return res.sendFile('index.html');
    });
  }

  return app;
}

/**
 * Bloqueia requisições que não vieram do próprio computador pelo endereço certo.
 * - Host diferente de localhost: protege contra "DNS rebinding".
 * - Alterações (POST/PUT/DELETE) exigem o cabeçalho x-pegasus. Um site qualquer aberto no
 *   navegador não consegue mandar esse cabeçalho para cá sem permissão de CORS, que não damos.
 */
async function protegerRequisicao(req: FastifyRequest, res: FastifyReply): Promise<void> {
  const host = req.headers.host ?? '';
  if (!HOSTS_PERMITIDOS.test(host)) {
    await res.code(403).send({ mensagem: 'Acesso permitido só pelo localhost' });
    return;
  }
  const altera = req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS';
  if (altera && req.url.startsWith('/api/') && req.headers[CABECALHO_PEGASUS] !== '1') {
    await res.code(403).send({ mensagem: 'Requisição sem o cabeçalho do editor' });
  }
}

/**
 * Converte o texto base64 de volta para os bytes da imagem.
 * Se o texto estiver faltando ou não for base64, devolve um erro claro.
 */
function decodificarBase64(texto: unknown): Uint8Array {
  if (typeof texto !== 'string' || texto.length === 0) {
    throw new ErroDadosInvalidos('Imagem faltando', [
      { campo: 'pngBase64', mensagem: 'Envie a imagem PNG em base64 no campo "pngBase64"' },
    ]);
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(texto)) {
    throw new ErroDadosInvalidos('Imagem inválida', [
      { campo: 'pngBase64', mensagem: 'O campo "pngBase64" não está em base64' },
    ]);
  }
  return new Uint8Array(Buffer.from(texto, 'base64'));
}

function tratarErro(erro: Error, req: FastifyRequest, res: FastifyReply): FastifyReply {
  if (erro instanceof ErroDadosInvalidos) {
    return res.code(422).send({ mensagem: erro.message, erros: erro.erros });
  }
  if (erro instanceof ErroNaoEncontrado) {
    return res.code(404).send({ mensagem: erro.message });
  }
  if (erro instanceof ErroConflito) {
    return res.code(409).send({ mensagem: erro.message });
  }
  const status = (erro as { statusCode?: number }).statusCode;
  if (status && status >= 400 && status < 500) {
    return res.code(status).send({ mensagem: erro.message });
  }
  req.log.error(erro);
  return res.code(500).send({ mensagem: 'Erro interno no servidor. Veja o terminal.' });
}

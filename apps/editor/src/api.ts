import type {
  CatalogoAssets,
  ErroValidacao,
  InfoSnapshot,
  ProjetoCompleto,
  ResumoProjeto,
} from '@pegasus/schemas';

/** Erro devolvido pelo servidor, com a lista de campos inválidos quando houver. */
export class ErroApi extends Error {
  constructor(
    mensagem: string,
    readonly status: number,
    readonly erros: ErroValidacao[] = [],
  ) {
    super(mensagem);
    this.name = 'ErroApi';
  }
}

async function chamar<T>(metodo: string, url: string, corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: {
        // O servidor exige este cabeçalho em toda alteração (proteção contra outros sites).
        'x-pegasus': '1',
        ...(corpo !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : null,
    });
  } catch {
    throw new ErroApi('Sem conexão com o servidor local. Ele está aberto?', 0);
  }

  if (resposta.status === 204) return undefined as T;
  const dados = (await resposta.json().catch(() => ({}))) as {
    mensagem?: string;
    erros?: ErroValidacao[];
  };
  if (!resposta.ok) {
    throw new ErroApi(dados.mensagem ?? `Erro ${resposta.status}`, resposta.status, dados.erros);
  }
  return dados as T;
}

const projeto = (id: string) => `/api/projetos/${encodeURIComponent(id)}`;

export const api = {
  listarProjetos: () => chamar<ResumoProjeto[]>('GET', '/api/projetos'),
  criarProjeto: (nome: string) => chamar<ProjetoCompleto>('POST', '/api/projetos', { nome }),
  abrirProjeto: (id: string) => chamar<ProjetoCompleto>('GET', projeto(id)),
  salvarProjeto: (id: string, dados: unknown) =>
    chamar<void>('PUT', projeto(id), { projeto: dados }),
  salvarMapa: (id: string, idMapa: string, mapa: unknown) =>
    chamar<void>('PUT', `${projeto(id)}/mapas/${encodeURIComponent(idMapa)}`, { mapa }),
  listarSnapshots: (id: string) => chamar<InfoSnapshot[]>('GET', `${projeto(id)}/snapshots`),
  restaurarSnapshot: (id: string, idSnapshot: string) =>
    chamar<void>('POST', `${projeto(id)}/snapshots/${encodeURIComponent(idSnapshot)}/restaurar`),

  // Assets (versão 0.2)
  listarAssets: (id: string) => chamar<CatalogoAssets>('GET', `${projeto(id)}/assets`),
  apagarAsset: (id: string, idAsset: string) =>
    chamar<void>('DELETE', `${projeto(id)}/assets/${encodeURIComponent(idAsset)}`),
  /**
   * Endereço da imagem PNG de um asset, para usar num <img>.
   * O "?v=" muda a cada recarga e obriga o navegador a buscar a versão nova da imagem.
   */
  urlPngAsset: (id: string, idAsset: string, versao: number) =>
    `${projeto(id)}/assets/${encodeURIComponent(idAsset)}/png?v=${versao}`,
};

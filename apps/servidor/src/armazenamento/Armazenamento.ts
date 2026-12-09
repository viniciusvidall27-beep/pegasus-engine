import type {
  CatalogoAssets,
  ErroValidacao,
  InfoSnapshot,
  ProjetoCompleto,
  ResumoProjeto,
} from '@pegasus/schemas';

/**
 * Contrato do armazenamento de projetos.
 * Hoje existe só a versão em disco; no futuro pode existir uma versão em nuvem
 * com a mesma interface, sem mudar o resto do servidor.
 */
export interface Armazenamento {
  listarProjetos(): Promise<ResumoProjeto[]>;
  criarProjeto(nome: string): Promise<ProjetoCompleto>;
  abrirProjeto(idProjeto: string): Promise<ProjetoCompleto>;
  salvarProjeto(idProjeto: string, projeto: unknown): Promise<void>;
  salvarMapa(idProjeto: string, idMapa: string, mapa: unknown): Promise<void>;
  listarSnapshots(idProjeto: string): Promise<InfoSnapshot[]>;
  restaurarSnapshot(idProjeto: string, idSnapshot: string): Promise<void>;

  // Assets (versão 0.2)
  listarAssets(idProjeto: string): Promise<CatalogoAssets>;
  salvarAsset(idProjeto: string, idAsset: string, asset: unknown, png: Uint8Array): Promise<void>;
  lerPngAsset(idProjeto: string, idAsset: string): Promise<Uint8Array>;
  apagarAsset(idProjeto: string, idAsset: string): Promise<void>;
}

/** Tipos de erro que o servidor transforma em respostas HTTP. */
export class ErroNaoEncontrado extends Error {
  override readonly name = 'ErroNaoEncontrado';
}

export class ErroConflito extends Error {
  override readonly name = 'ErroConflito';
}

export class ErroDadosInvalidos extends Error {
  override readonly name = 'ErroDadosInvalidos';

  constructor(
    mensagem: string,
    readonly erros: ErroValidacao[],
  ) {
    super(mensagem);
  }
}

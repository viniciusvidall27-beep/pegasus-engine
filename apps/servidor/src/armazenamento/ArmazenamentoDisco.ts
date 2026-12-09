import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  assetSchema,
  caminhoPngAsset,
  catalogoAssetsSchema,
  criarCatalogoVazio,
  criarProjetoInicial,
  formatarJson,
  gerarId,
  idSchema,
  mapaSchema,
  projetoSchema,
  validar,
  type CatalogoAssets,
  type InfoSnapshot,
  type Projeto,
  type ProjetoCompleto,
  type ResumoProjeto,
} from '@pegasus/schemas';
import {
  ErroConflito,
  ErroDadosInvalidos,
  ErroNaoEncontrado,
  type Armazenamento,
} from './Armazenamento.js';
import { lerDimensoesPng, TAMANHO_MAXIMO_PNG } from '../png.js';

const ARQUIVO_PROJETO = 'project.json';
const PASTA_MAPAS = 'mapas';
const PASTA_SNAPSHOTS = 'snapshots';
const ARQUIVO_CATALOGO = 'assets/catalogo.json';
/** Quantos snapshots manter por projeto. Os mais antigos são apagados. */
export const LIMITE_SNAPSHOTS = 50;
const FORMATO_ID_SNAPSHOT = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z(-\d+)?$/;

/**
 * Guarda cada projeto numa pasta do disco:
 *
 *   <raiz>/<id-do-projeto>/project.json
 *   <raiz>/<id-do-projeto>/mapas/<id-do-mapa>.json
 *   <raiz>/<id-do-projeto>/assets/catalogo.json
 *   <raiz>/<id-do-projeto>/assets/sprites/<id-do-asset>.png
 *   <raiz>/<id-do-projeto>/snapshots/<data-hora>/...
 */
export class ArmazenamentoDisco implements Armazenamento {
  private readonly raiz: string;

  constructor(raiz: string) {
    this.raiz = path.resolve(raiz);
  }

  async iniciar(): Promise<void> {
    await fs.mkdir(this.raiz, { recursive: true });
  }

  get pastaRaiz(): string {
    return this.raiz;
  }

  async listarProjetos(): Promise<ResumoProjeto[]> {
    const entradas = await fs.readdir(this.raiz, { withFileTypes: true });
    const projetos: ResumoProjeto[] = [];
    for (const entrada of entradas) {
      if (!entrada.isDirectory() || !idSchema.safeParse(entrada.name).success) continue;
      try {
        const projeto = await this.lerProjeto(entrada.name);
        projetos.push({ id: projeto.id, nome: projeto.nome });
      } catch {
        // Pasta que não é um projeto válido: ignora na listagem.
      }
    }
    return projetos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  async criarProjeto(nome: string): Promise<ProjetoCompleto> {
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length === 0 || nomeLimpo.length > 80) {
      throw new ErroDadosInvalidos('Nome de projeto inválido', [
        { campo: 'nome', mensagem: 'O nome precisa ter entre 1 e 80 caracteres' },
      ]);
    }

    const id = await this.idLivre(gerarId(nomeLimpo));
    const { projeto, mapas } = criarProjetoInicial(nomeLimpo);
    projeto.id = id;

    const pasta = this.pastaProjeto(id);
    await fs.mkdir(path.join(pasta, PASTA_MAPAS), { recursive: true });
    await fs.mkdir(path.join(pasta, PASTA_SNAPSHOTS), { recursive: true });
    await escreverJson(path.join(pasta, ARQUIVO_PROJETO), projeto);
    for (const mapa of mapas) {
      await escreverJson(path.join(pasta, PASTA_MAPAS, `${mapa.id}.json`), mapa);
    }

    return this.abrirProjeto(id);
  }

  async abrirProjeto(idProjeto: string): Promise<ProjetoCompleto> {
    const projeto = await this.lerProjeto(idProjeto);
    const pastaMapas = path.join(this.pastaProjeto(idProjeto), PASTA_MAPAS);

    const mapas: Record<string, unknown> = {};
    const arquivos = await fs.readdir(pastaMapas).catch(() => [] as string[]);
    for (const arquivo of arquivos.sort()) {
      if (!arquivo.endsWith('.json')) continue;
      const idMapa = arquivo.slice(0, -'.json'.length);
      if (!idSchema.safeParse(idMapa).success) continue;
      mapas[idMapa] = await lerJson(path.join(pastaMapas, arquivo), `${PASTA_MAPAS}/${arquivo}`);
    }
    return { projeto, mapas };
  }

  async salvarProjeto(idProjeto: string, projeto: unknown): Promise<void> {
    const pasta = this.pastaProjeto(idProjeto);
    await this.garantirQueExiste(idProjeto);

    const resultado = validar(projetoSchema, projeto);
    if (!resultado.ok) {
      throw new ErroDadosInvalidos(`${ARQUIVO_PROJETO} tem problemas`, resultado.erros);
    }
    if (resultado.dados.id !== idProjeto) {
      throw new ErroDadosInvalidos(`${ARQUIVO_PROJETO} tem problemas`, [
        { campo: 'id', mensagem: `O id não pode mudar (era "${idProjeto}")` },
      ]);
    }

    await this.criarSnapshot(idProjeto, [ARQUIVO_PROJETO]);
    await escreverJson(path.join(pasta, ARQUIVO_PROJETO), resultado.dados);
  }

  async salvarMapa(idProjeto: string, idMapa: string, mapa: unknown): Promise<void> {
    await this.garantirQueExiste(idProjeto);
    if (!idSchema.safeParse(idMapa).success) {
      throw new ErroNaoEncontrado(`Mapa "${idMapa}" inválido`);
    }

    const relativo = `${PASTA_MAPAS}/${idMapa}.json`;
    const resultado = validar(mapaSchema, mapa);
    if (!resultado.ok) {
      throw new ErroDadosInvalidos(`${relativo} tem problemas`, resultado.erros);
    }
    if (resultado.dados.id !== idMapa) {
      throw new ErroDadosInvalidos(`${relativo} tem problemas`, [
        { campo: 'id', mensagem: `O id precisa ser "${idMapa}", igual ao nome do arquivo` },
      ]);
    }

    const pasta = this.pastaProjeto(idProjeto);
    await fs.mkdir(path.join(pasta, PASTA_MAPAS), { recursive: true });
    await this.criarSnapshot(idProjeto, [relativo]);
    await escreverJson(path.join(pasta, relativo), resultado.dados);
  }

  async listarSnapshots(idProjeto: string): Promise<InfoSnapshot[]> {
    await this.garantirQueExiste(idProjeto);
    const pasta = path.join(this.pastaProjeto(idProjeto), PASTA_SNAPSHOTS);
    const ids = await this.idsSnapshots(pasta);

    const lista: InfoSnapshot[] = [];
    for (const id of ids.reverse()) {
      const arquivos = await listarArquivos(path.join(pasta, id));
      lista.push({ id, criadoEm: dataDoSnapshot(id), arquivos });
    }
    return lista;
  }

  async restaurarSnapshot(idProjeto: string, idSnapshot: string): Promise<void> {
    await this.garantirQueExiste(idProjeto);
    if (!FORMATO_ID_SNAPSHOT.test(idSnapshot)) {
      throw new ErroNaoEncontrado(`Snapshot "${idSnapshot}" não encontrado`);
    }
    const pastaProjeto = this.pastaProjeto(idProjeto);
    const pastaSnapshot = path.join(pastaProjeto, PASTA_SNAPSHOTS, idSnapshot);
    const arquivos = await listarArquivos(pastaSnapshot).catch(() => {
      throw new ErroNaoEncontrado(`Snapshot "${idSnapshot}" não encontrado`);
    });

    // Guarda o estado atual antes de restaurar, para a restauração também poder ser desfeita.
    await this.criarSnapshot(idProjeto, arquivos);
    for (const relativo of arquivos) {
      const destino = path.join(pastaProjeto, relativo);
      await fs.mkdir(path.dirname(destino), { recursive: true });
      await fs.copyFile(path.join(pastaSnapshot, relativo), destino);
    }
  }

  // ---------------------------------------------------------------------------
  // Assets (versão 0.2)

  async listarAssets(idProjeto: string): Promise<CatalogoAssets> {
    await this.garantirQueExiste(idProjeto);
    return this.lerCatalogo(idProjeto);
  }

  async salvarAsset(
    idProjeto: string,
    idAsset: string,
    asset: unknown,
    png: Uint8Array,
  ): Promise<void> {
    await this.garantirQueExiste(idProjeto);
    if (!idSchema.safeParse(idAsset).success) {
      throw new ErroNaoEncontrado(`Asset "${idAsset}" inválido`);
    }

    // 1. A ficha do asset segue as regras?
    const resultado = validar(assetSchema, asset);
    if (!resultado.ok) {
      throw new ErroDadosInvalidos(`O asset "${idAsset}" tem problemas`, resultado.erros);
    }
    const dados = resultado.dados;
    if (dados.id !== idAsset) {
      throw new ErroDadosInvalidos(`O asset "${idAsset}" tem problemas`, [
        { campo: 'id', mensagem: `O id precisa ser "${idAsset}", igual ao endereço usado` },
      ]);
    }

    // 2. O arquivo é mesmo um PNG, com o tamanho que a ficha diz?
    conferirPng(png, dados.frame.largura * dados.quantidadeFrames, dados.frame.altura);

    // 3. Guarda a versão antiga (se existir) e grava a nova.
    const relativoPng = caminhoPngAsset(idAsset);
    await this.criarSnapshot(idProjeto, [ARQUIVO_CATALOGO, relativoPng]);

    const pasta = this.pastaProjeto(idProjeto);
    await fs.mkdir(path.join(pasta, path.dirname(relativoPng)), { recursive: true });
    await escreverBinario(path.join(pasta, relativoPng), png);

    const catalogo = await this.lerCatalogo(idProjeto);
    const posicao = catalogo.assets.findIndex((a) => a.id === idAsset);
    if (posicao >= 0) {
      catalogo.assets[posicao] = dados; // já existia: substitui
    } else {
      catalogo.assets.push(dados); // novo: adiciona no fim
    }
    await escreverJson(path.join(pasta, ARQUIVO_CATALOGO), catalogo);
  }

  async lerPngAsset(idProjeto: string, idAsset: string): Promise<Uint8Array> {
    await this.garantirQueExiste(idProjeto);
    if (!idSchema.safeParse(idAsset).success) {
      throw new ErroNaoEncontrado(`Asset "${idAsset}" não encontrado`);
    }
    try {
      return await fs.readFile(path.join(this.pastaProjeto(idProjeto), caminhoPngAsset(idAsset)));
    } catch {
      throw new ErroNaoEncontrado(`Asset "${idAsset}" não encontrado`);
    }
  }

  async apagarAsset(idProjeto: string, idAsset: string): Promise<void> {
    await this.garantirQueExiste(idProjeto);
    const catalogo = await this.lerCatalogo(idProjeto);
    const restantes = catalogo.assets.filter((a) => a.id !== idAsset);
    if (restantes.length === catalogo.assets.length) {
      throw new ErroNaoEncontrado(`Asset "${idAsset}" não encontrado`);
    }

    // O snapshot guarda o PNG e o catálogo antes de apagar: dá para desfazer.
    const relativoPng = caminhoPngAsset(idAsset);
    await this.criarSnapshot(idProjeto, [ARQUIVO_CATALOGO, relativoPng]);

    const pasta = this.pastaProjeto(idProjeto);
    await escreverJson(path.join(pasta, ARQUIVO_CATALOGO), { ...catalogo, assets: restantes });
    await fs.rm(path.join(pasta, relativoPng), { force: true });
  }

  /** Lê o catálogo. Se o arquivo ainda não existe, o projeto simplesmente não tem assets. */
  private async lerCatalogo(idProjeto: string): Promise<CatalogoAssets> {
    const caminho = path.join(this.pastaProjeto(idProjeto), ARQUIVO_CATALOGO);
    if (!(await existe(caminho))) return criarCatalogoVazio();

    const bruto = await lerJson(caminho, ARQUIVO_CATALOGO);
    const resultado = validar(catalogoAssetsSchema, bruto);
    if (!resultado.ok) {
      throw new ErroDadosInvalidos(`${ARQUIVO_CATALOGO} tem problemas`, resultado.erros);
    }
    return resultado.dados;
  }

  // ---------------------------------------------------------------------------

  /**
   * Caminho da pasta de um projeto. Valida o id para impedir acesso fora da raiz
   * (por exemplo, um id "../../Windows").
   */
  private pastaProjeto(idProjeto: string): string {
    if (!idSchema.safeParse(idProjeto).success) {
      throw new ErroNaoEncontrado(`Projeto "${idProjeto}" não encontrado`);
    }
    const pasta = path.resolve(this.raiz, idProjeto);
    if (path.dirname(pasta) !== this.raiz) {
      throw new ErroNaoEncontrado(`Projeto "${idProjeto}" não encontrado`);
    }
    return pasta;
  }

  private async garantirQueExiste(idProjeto: string): Promise<void> {
    const arquivo = path.join(this.pastaProjeto(idProjeto), ARQUIVO_PROJETO);
    try {
      await fs.access(arquivo);
    } catch {
      throw new ErroNaoEncontrado(`Projeto "${idProjeto}" não encontrado`);
    }
  }

  private async lerProjeto(idProjeto: string): Promise<Projeto> {
    await this.garantirQueExiste(idProjeto);
    const bruto = await lerJson(
      path.join(this.pastaProjeto(idProjeto), ARQUIVO_PROJETO),
      ARQUIVO_PROJETO,
    );
    const resultado = validar(projetoSchema, bruto);
    if (!resultado.ok) {
      throw new ErroDadosInvalidos(`${ARQUIVO_PROJETO} tem problemas`, resultado.erros);
    }
    return resultado.dados;
  }

  private async idLivre(base: string): Promise<string> {
    let candidato = base;
    for (let n = 2; await existe(path.join(this.raiz, candidato)); n++) {
      candidato = `${base.slice(0, 60)}-${n}`;
      if (n > 999) throw new ErroConflito('Não há um id livre para este nome de projeto');
    }
    return candidato;
  }

  /** Copia os arquivos que vão ser sobrescritos para uma nova pasta de snapshot. */
  private async criarSnapshot(idProjeto: string, relativos: string[]): Promise<void> {
    const pastaProjeto = this.pastaProjeto(idProjeto);
    const pastaSnapshots = path.join(pastaProjeto, PASTA_SNAPSHOTS);

    const existentes: string[] = [];
    for (const relativo of relativos) {
      if (await existe(path.join(pastaProjeto, relativo))) existentes.push(relativo);
    }
    if (existentes.length === 0) return;

    const id = await idSnapshotLivre(pastaSnapshots);
    for (const relativo of existentes) {
      const destino = path.join(pastaSnapshots, id, relativo);
      await fs.mkdir(path.dirname(destino), { recursive: true });
      await fs.copyFile(path.join(pastaProjeto, relativo), destino);
    }
    await this.apagarSnapshotsAntigos(pastaSnapshots);
  }

  private async apagarSnapshotsAntigos(pastaSnapshots: string): Promise<void> {
    const ids = await this.idsSnapshots(pastaSnapshots);
    const excedentes = ids.slice(0, Math.max(0, ids.length - LIMITE_SNAPSHOTS));
    for (const id of excedentes) {
      await fs.rm(path.join(pastaSnapshots, id), { recursive: true, force: true });
    }
  }

  /** Ids dos snapshots em ordem do mais antigo para o mais novo. */
  private async idsSnapshots(pastaSnapshots: string): Promise<string[]> {
    const entradas = await fs.readdir(pastaSnapshots, { withFileTypes: true }).catch(() => []);
    return entradas
      .filter((e) => e.isDirectory() && FORMATO_ID_SNAPSHOT.test(e.name))
      .map((e) => e.name)
      .sort();
  }
}

// -----------------------------------------------------------------------------
// Funções auxiliares de arquivo

async function existe(caminho: string): Promise<boolean> {
  try {
    await fs.access(caminho);
    return true;
  } catch {
    return false;
  }
}

async function lerJson(caminho: string, nomeParaErro: string): Promise<unknown> {
  const texto = await fs.readFile(caminho, 'utf8');
  try {
    return JSON.parse(texto) as unknown;
  } catch (erro) {
    throw new ErroDadosInvalidos(`${nomeParaErro} não é um JSON válido`, [
      { campo: '', mensagem: erro instanceof Error ? erro.message : String(erro) },
    ]);
  }
}

/** Escreve num arquivo temporário e renomeia: se o PC desligar no meio, o arquivo antigo não corrompe. */
async function escreverJson(caminho: string, dados: unknown): Promise<void> {
  const temporario = `${caminho}.tmp`;
  await fs.writeFile(temporario, formatarJson(dados), 'utf8');
  await fs.rename(temporario, caminho);
}

/** Mesma ideia do escreverJson, mas para arquivos binários (como imagens PNG). */
async function escreverBinario(caminho: string, bytes: Uint8Array): Promise<void> {
  const temporario = `${caminho}.tmp`;
  await fs.writeFile(temporario, bytes);
  await fs.rename(temporario, caminho);
}

/** Confere se os bytes são um PNG com a largura e a altura esperadas. */
function conferirPng(png: Uint8Array, larguraEsperada: number, alturaEsperada: number): void {
  if (png.length > TAMANHO_MAXIMO_PNG) {
    throw new ErroDadosInvalidos('Imagem grande demais', [
      { campo: 'png', mensagem: 'O PNG pode ter no máximo 1 MB' },
    ]);
  }
  const dimensoes = lerDimensoesPng(png);
  if (!dimensoes) {
    throw new ErroDadosInvalidos('Imagem inválida', [
      { campo: 'png', mensagem: 'O arquivo enviado não é um PNG' },
    ]);
  }
  if (dimensoes.largura !== larguraEsperada || dimensoes.altura !== alturaEsperada) {
    throw new ErroDadosInvalidos('Imagem com tamanho errado', [
      {
        campo: 'png',
        mensagem: `O PNG tem ${dimensoes.largura}x${dimensoes.altura}, mas a ficha pede ${larguraEsperada}x${alturaEsperada} (largura do frame × quantidade de frames, altura do frame)`,
      },
    ]);
  }
}

async function listarArquivos(pasta: string, prefixo = ''): Promise<string[]> {
  const entradas = await fs.readdir(pasta, { withFileTypes: true });
  const arquivos: string[] = [];
  for (const entrada of entradas) {
    const relativo = prefixo ? `${prefixo}/${entrada.name}` : entrada.name;
    if (entrada.isDirectory()) {
      arquivos.push(...(await listarArquivos(path.join(pasta, entrada.name), relativo)));
    } else {
      arquivos.push(relativo);
    }
  }
  return arquivos.sort();
}

async function idSnapshotLivre(pastaSnapshots: string): Promise<string> {
  const base = new Date().toISOString().replace(/[:.]/g, '-');
  let id = base;
  for (let n = 2; await existe(path.join(pastaSnapshots, id)); n++) id = `${base}-${n}`;
  return id;
}

/** Converte "2026-12-06T23-05-01-123Z" de volta para ISO 8601. */
function dataDoSnapshot(id: string): string {
  const [data = '', hora = ''] = id.split('T');
  const [h, m, s, ms] = hora.replace(/Z.*$/, '').split('-');
  return `${data}T${h}:${m}:${s}.${ms}Z`;
}

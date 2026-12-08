import { gerarId } from './comum.js';
import type { Mapa } from './mapa.js';
import { VERSAO_SCHEMA_ATUAL, type Projeto } from './projeto.js';
import { TILE, TILES_PROVISORIOS } from './tilesetProvisorio.js';

/**
 * Modelo de projeto novo: uma vila pequena pronta para testar no playtest.
 * Cercada de árvores, com um lago, um caminho de terra e uma casa de pedra.
 */
export function criarProjetoInicial(nome: string): { projeto: Projeto; mapas: Mapa[] } {
  const projeto: Projeto = {
    id: gerarId(nome),
    nome,
    versaoSchema: VERSAO_SCHEMA_ATUAL,
    pacotes: ['rpg-topdown'],
    tamanhoTile: 16,
    paleta: 'endesga32',
    resolucao: { largura: 256, altura: 224, escala: 3 },
    mapaInicial: 'vila',
  };
  return { projeto, mapas: [criarMapaVila()] };
}

export function criarMapaVila(): Mapa {
  const largura = 32;
  const altura = 24;
  const chao: number[] = new Array<number>(largura * altura).fill(TILE.grama);
  const pintar = (x: number, y: number, tile: number) => {
    chao[y * largura + x] = tile;
  };

  // Grama escura espalhada de forma fixa (sem aleatoriedade, para o mapa ser sempre igual).
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      if ((x * 7 + y * 13) % 11 === 0) pintar(x, y, TILE.gramaEscura);
    }
  }

  // Caminho de terra em cruz.
  for (let x = 1; x < largura - 1; x++) pintar(x, 12, TILE.terra);
  for (let y = 1; y < altura - 1; y++) pintar(16, y, TILE.terra);

  // Lago no canto inferior esquerdo.
  for (let y = 16; y <= 20; y++) {
    for (let x = 3; x <= 9; x++) {
      const borda = (y === 16 || y === 20) && (x === 3 || x === 9);
      if (!borda) pintar(x, y, TILE.agua);
    }
  }

  // Casa de pedra no canto superior direito, com porta virada para o caminho.
  for (let y = 3; y <= 8; y++) {
    for (let x = 21; x <= 27; x++) {
      const parede = y === 3 || y === 8 || x === 21 || x === 27;
      pintar(x, y, parede ? TILE.pedra : TILE.pisoMadeira);
    }
  }
  pintar(24, 8, TILE.pisoMadeira);
  for (let y = 9; y < 12; y++) pintar(24, y, TILE.terra);

  // Borda de árvores em volta do mapa.
  for (let x = 0; x < largura; x++) {
    pintar(x, 0, TILE.arvore);
    pintar(x, altura - 1, TILE.arvore);
  }
  for (let y = 0; y < altura; y++) {
    pintar(0, y, TILE.arvore);
    pintar(largura - 1, y, TILE.arvore);
  }
  // Algumas árvores soltas.
  for (const [x, y] of [
    [5, 4],
    [8, 6],
    [11, 3],
    [12, 18],
    [26, 17],
    [28, 20],
  ] as const) {
    pintar(x, y, TILE.arvore);
  }

  const solidos = new Set(TILES_PROVISORIOS.filter((t) => t.solido).map((t) => t.indice));
  const colisao = chao.map((tile) => (solidos.has(tile) ? 1 : 0)) as (0 | 1)[];

  return {
    id: 'vila',
    nome: 'Vila Inicial',
    largura,
    altura,
    tileset: 'provisorio',
    camadas: { chao, colisao },
    jogadorInicio: { x: 16, y: 14 },
  };
}

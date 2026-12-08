/**
 * Paletas de cores disponíveis para os projetos.
 * Toda imagem do jogo é convertida para as cores da paleta escolhida no project.json.
 */

export const IDS_PALETA = ['endesga32', 'pico8', 'gameboy'] as const;
export type IdPaleta = (typeof IDS_PALETA)[number];

export interface Paleta {
  id: IdPaleta;
  nome: string;
  /** Cores em hexadecimal, no formato '#rrggbb'. */
  cores: readonly string[];
}

/** Endesga 32, criada por ENDESGA. Paleta padrão da engine. */
const ENDESGA32: Paleta = {
  id: 'endesga32',
  nome: 'Endesga 32',
  cores: [
    '#be4a2f',
    '#d77643',
    '#ead4aa',
    '#e4a672',
    '#b86f50',
    '#733e39',
    '#3e2731',
    '#a22633',
    '#e43b44',
    '#f77622',
    '#feae34',
    '#fee761',
    '#63c74d',
    '#3e8948',
    '#265c42',
    '#193c3e',
    '#124e89',
    '#0099db',
    '#2ce8f5',
    '#ffffff',
    '#c0cbdc',
    '#8b9bb4',
    '#5a6988',
    '#3a4466',
    '#262b44',
    '#181425',
    '#ff0044',
    '#68386c',
    '#b55088',
    '#f6757a',
    '#e8b796',
    '#c28569',
  ],
};

/** Paleta do console de fantasia PICO-8. */
const PICO8: Paleta = {
  id: 'pico8',
  nome: 'PICO-8',
  cores: [
    '#000000',
    '#1d2b53',
    '#7e2553',
    '#008751',
    '#ab5236',
    '#5f574f',
    '#c2c3c7',
    '#fff1e8',
    '#ff004d',
    '#ffa300',
    '#ffec27',
    '#00e436',
    '#29adff',
    '#83769c',
    '#ff77a8',
    '#ffccaa',
  ],
};

/** Quatro tons de verde no estilo do Game Boy original. */
const GAMEBOY: Paleta = {
  id: 'gameboy',
  nome: 'Game Boy',
  cores: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
};

export const PALETAS: Readonly<Record<IdPaleta, Paleta>> = {
  endesga32: ENDESGA32,
  pico8: PICO8,
  gameboy: GAMEBOY,
};

export function obterPaleta(id: IdPaleta): Paleta {
  return PALETAS[id];
}

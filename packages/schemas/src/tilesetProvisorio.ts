/**
 * Tileset provisório da engine, desenhado por código com cores da Endesga 32.
 * Serve para testar mapas antes de existir o editor de pixel (etapa 5).
 */

export interface TileProvisorio {
  indice: number;
  nome: string;
  /** Cor de base do tile. */
  cor: string;
  /** Cor dos detalhes desenhados por cima. */
  detalhe: string;
  /** Se este tile normalmente bloqueia passagem (usado ao gerar mapas). */
  solido: boolean;
}

export const TILES_PROVISORIOS: readonly TileProvisorio[] = [
  { indice: 0, nome: 'grama', cor: '#63c74d', detalhe: '#3e8948', solido: false },
  { indice: 1, nome: 'grama-escura', cor: '#3e8948', detalhe: '#265c42', solido: false },
  { indice: 2, nome: 'terra', cor: '#e4a672', detalhe: '#b86f50', solido: false },
  { indice: 3, nome: 'agua', cor: '#0099db', detalhe: '#2ce8f5', solido: true },
  { indice: 4, nome: 'pedra', cor: '#8b9bb4', detalhe: '#5a6988', solido: true },
  { indice: 5, nome: 'piso-madeira', cor: '#b86f50', detalhe: '#733e39', solido: false },
  { indice: 6, nome: 'arvore', cor: '#265c42', detalhe: '#193c3e', solido: true },
];

export const TILE = {
  grama: 0,
  gramaEscura: 1,
  terra: 2,
  agua: 3,
  pedra: 4,
  pisoMadeira: 5,
  arvore: 6,
} as const;

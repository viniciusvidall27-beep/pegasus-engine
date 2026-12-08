import { z } from 'zod';
import { idSchema } from './comum.js';

/** Tamanho máximo de um mapa, em tiles. Evita arquivos gigantes por engano. */
export const LIMITE_LADO_MAPA = 256;

const posicaoTileSchema = z.object({
  x: z.number().int('x precisa ser inteiro').min(0, 'x não pode ser negativo'),
  y: z.number().int('y precisa ser inteiro').min(0, 'y não pode ser negativo'),
});

export type PosicaoTile = z.infer<typeof posicaoTileSchema>;

/**
 * Mapa do jogo. As camadas são listas com um valor por tile, linha por linha
 * (índice = y * largura + x).
 * - chao: índice do tile no tileset (0, 1, 2...).
 * - colisao: 1 = bloqueia passagem, 0 = livre.
 */
export const mapaSchema = z
  .object({
    id: idSchema,
    nome: z.string().min(1, 'O mapa precisa de um nome').max(80),
    largura: z.number().int().min(1).max(LIMITE_LADO_MAPA),
    altura: z.number().int().min(1).max(LIMITE_LADO_MAPA),
    /** Por enquanto só existe o tileset provisório da engine. Na etapa 5 entram os tilesets do usuário. */
    tileset: z.literal('provisorio'),
    camadas: z.object({
      chao: z.array(z.number().int().min(0, 'Índice de tile não pode ser negativo')),
      colisao: z.array(z.union([z.literal(0), z.literal(1)])),
    }),
    jogadorInicio: posicaoTileSchema,
  })
  .superRefine((mapa, ctx) => {
    const total = mapa.largura * mapa.altura;

    if (mapa.camadas.chao.length !== total) {
      ctx.addIssue({
        code: 'custom',
        path: ['camadas', 'chao'],
        message: `A camada "chao" tem ${mapa.camadas.chao.length} tiles, mas o mapa ${mapa.largura}x${mapa.altura} precisa de ${total}`,
      });
    }
    if (mapa.camadas.colisao.length !== total) {
      ctx.addIssue({
        code: 'custom',
        path: ['camadas', 'colisao'],
        message: `A camada "colisao" tem ${mapa.camadas.colisao.length} tiles, mas o mapa ${mapa.largura}x${mapa.altura} precisa de ${total}`,
      });
    }

    const { x, y } = mapa.jogadorInicio;
    if (x >= mapa.largura || y >= mapa.altura) {
      ctx.addIssue({
        code: 'custom',
        path: ['jogadorInicio'],
        message: `O jogador começa fora do mapa (${x}, ${y})`,
      });
    } else if (mapa.camadas.colisao[y * mapa.largura + x] === 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['jogadorInicio'],
        message: `O jogador começa em cima de um tile com colisão (${x}, ${y})`,
      });
    }
  });

export type Mapa = z.infer<typeof mapaSchema>;

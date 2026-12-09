import { z } from 'zod';
import { idSchema } from './comum.js';

/**
 * Assets são as imagens do jogo (sprites e sprite sheets).
 * Cada asset tem um PNG em assets/sprites/<id>.png e uma entrada no assets/catalogo.json.
 */

export const TIPOS_ASSET = ['sprite', 'spritesheet'] as const;
export type TipoAsset = (typeof TIPOS_ASSET)[number];

export const ORIGENS_ASSET = ['editor', 'importado'] as const;
export type OrigemAsset = (typeof ORIGENS_ASSET)[number];

/** Uma animação é uma sequência de frames do sprite sheet tocada numa velocidade */
export const animacaoSchema = z.object({
  /** Nome da animação */
  nome: idSchema,
  frames: z.array(z.number().int().min(0)).min(1, 'A animação precisa de pelo menos 1 frame'),
  fps: z.number().int().min(1, 'O FPS mínimo é 1').max(60, 'O FPS máximo é 60'),
  repetir: z.boolean(),
});

export type Animacao = z.infer<typeof animacaoSchema>;

export const assetSchema = z
  .object({
    id: idSchema,
    nome: z.string().min(1, 'O asset precisa de um nome').max(80),
    tipo: z.enum(TIPOS_ASSET),
    origem: z.enum(ORIGENS_ASSET),
    /** Tamanho de cada frame em pixels */
    frame: z.object({
      largura: z.number().int().min(8).max(64),
      altura: z.number().int().min(8).max(64),
    }),
    /** Quantos frames existem no PNG, lado a lado na horizontal */
    quantidadeFrames: z.number().int().min(1).max(64),
    animacoes: z.array(animacaoSchema),
    /** Ponto do frame que fica "no chão" (normalmente os pés). */
    ancora: z.object({
      x: z.number().int().min(0),
      y: z.number().int().min(0),
    }),
  })
  .superRefine((asset, ctx) => {
    if (asset.tipo === 'sprite' && asset.quantidadeFrames !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['quantidadeFrames'],
        message: 'Um asset do tipo "sprite" tem só 1 frame. Use "spritesheet" para animações',
      });
    }

    if (asset.ancora.x >= asset.frame.largura || asset.ancora.y >= asset.frame.altura) {
      ctx.addIssue({
        code: 'custom',
        path: ['ancora'],
        message: `A âncora (${asset.ancora.x}, ${asset.ancora.y}) está fora do frame ${asset.frame.largura}x${asset.frame.altura}`,
      });
    }

    const nomesVistos = new Set<string>();
    asset.animacoes.forEach((animacao, i) => {
      if (nomesVistos.has(animacao.nome)) {
        ctx.addIssue({
          code: 'custom',
          path: ['animacoes', i, 'nome'],
          message: `Já existe uma animação chamada "${animacao.nome}"`,
        });
      }
      nomesVistos.add(animacao.nome);

      animacao.frames.forEach((frame, j) => {
        if (frame >= asset.quantidadeFrames) {
          ctx.addIssue({
            code: 'custom',
            path: ['animacoes', i, 'frames', j],
            message: `O frame ${frame} não existe (o asset tem ${asset.quantidadeFrames} Frame(s), de 0 a $asset.quantidadeFrames - 1)`,
          });
        }
      });
    });
  });

export type Asset = z.infer<typeof assetSchema>;

/** O catálogo é a lista de todos os assets do projeto. */
export const catalogoAssetsSchema = z
  .object({
    versaoSchema: z.literal(1),
    assets: z.array(assetSchema),
  })
  .superRefine((catalogo, ctx) => {
    const idsVistos = new Set<string>();
    catalogo.assets.forEach((asset, i) => {
      if (idsVistos.has(asset.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['assets', i, 'id'],
          message: `O id "${asset.id}" aparece mais de uma vez no catálogo`,
        });
      }
      idsVistos.add(asset.id);
    });
  });

export type CatalogoAssets = z.infer<typeof catalogoAssetsSchema>;

/** Catálogo vazio, usado quando o projeto ainda não tem nenhum asset. */

export function criarCatalogoVazio(): CatalogoAssets {
  return { versaoSchema: 1, assets: [] };
}

/**
 * Caminho do PNG de um asset, relativo à pasta do projeto.
 * O caminho vem sempre do id (que já é validado), nunca de um texto livre:
 * assim ninguém consegue gravar um arquivo fora da pasta de assets.
 */
export function caminhoPngAsset(id: string): string {
  return `assets/sprites/${id}.png`;
}

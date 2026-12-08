import type Phaser from 'phaser';
import { TILES_PROVISORIOS } from '@pegasus/schemas';

export const CHAVE_TILESET_PROVISORIO = 'tileset-provisorio';
export const CHAVE_JOGADOR_PROVISORIO = 'jogador-provisorio';

const TAM = 16;

/** Pinta um pixel (ou retângulo) com uma cor. */
function px(ctx: CanvasRenderingContext2D, cor: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = cor;
  ctx.fillRect(x, y, w, h);
}

/**
 * Desenha o tileset provisório (uma linha com todos os tiles) numa textura de canvas.
 * Os desenhos são simples de propósito: a arte de verdade vem do editor de pixel.
 */
export function criarTilesetProvisorio(cena: Phaser.Scene): void {
  if (cena.textures.exists(CHAVE_TILESET_PROVISORIO)) return;

  const textura = cena.textures.createCanvas(
    CHAVE_TILESET_PROVISORIO,
    TAM * TILES_PROVISORIOS.length,
    TAM,
  );
  if (!textura) throw new Error('Não foi possível criar a textura do tileset provisório');
  const ctx = textura.getContext();

  for (const tile of TILES_PROVISORIOS) {
    const ox = tile.indice * TAM;
    px(ctx, tile.cor, ox, 0, TAM, TAM);

    switch (tile.nome) {
      case 'grama':
      case 'grama-escura':
        for (const [x, y] of [
          [3, 4],
          [10, 2],
          [6, 11],
          [13, 9],
          [1, 14],
        ] as const) {
          px(ctx, tile.detalhe, ox + x, y, 1, 2);
        }
        break;
      case 'terra':
        for (const [x, y] of [
          [2, 3],
          [9, 6],
          [5, 12],
          [12, 13],
        ] as const) {
          px(ctx, tile.detalhe, ox + x, y, 2, 1);
        }
        break;
      case 'agua':
        px(ctx, tile.detalhe, ox + 2, 4, 4, 1);
        px(ctx, tile.detalhe, ox + 9, 9, 4, 1);
        px(ctx, tile.detalhe, ox + 4, 13, 3, 1);
        break;
      case 'pedra':
        // Tijolos: linhas horizontais e juntas alternadas.
        for (let y = 3; y < TAM; y += 4) px(ctx, tile.detalhe, ox, y, TAM, 1);
        for (let linha = 0; linha < 4; linha++) {
          const deslocamento = linha % 2 === 0 ? 4 : 10;
          px(ctx, tile.detalhe, ox + deslocamento, linha * 4, 1, 3);
        }
        break;
      case 'piso-madeira':
        for (let y = 3; y < TAM; y += 4) px(ctx, tile.detalhe, ox, y, TAM, 1);
        break;
      case 'arvore':
        // Copa redonda escura sobre grama.
        px(ctx, '#63c74d', ox, 0, TAM, TAM);
        px(ctx, tile.cor, ox + 3, 1, 10, 12);
        px(ctx, tile.cor, ox + 1, 3, 14, 8);
        px(ctx, tile.detalhe, ox + 4, 9, 8, 3);
        px(ctx, '#733e39', ox + 7, 12, 2, 4);
        break;
      default:
        break;
    }
  }

  textura.refresh();
}

/** Frames do jogador, um por direção, lado a lado numa textura de 64x16. */
export const FRAMES_JOGADOR = ['baixo', 'cima', 'esquerda', 'direita'] as const;

/** Desenha um personagem provisório de túnica verde, com um frame para cada direção. */
export function criarJogadorProvisorio(cena: Phaser.Scene): void {
  if (cena.textures.exists(CHAVE_JOGADOR_PROVISORIO)) return;

  const textura = cena.textures.createCanvas(
    CHAVE_JOGADOR_PROVISORIO,
    TAM * FRAMES_JOGADOR.length,
    TAM,
  );
  if (!textura) throw new Error('Não foi possível criar a textura do jogador provisório');
  const ctx = textura.getContext();

  const pele = '#e8b796';
  const cabelo = '#733e39';
  const tunica = '#3e8948';
  const contorno = '#181425';

  FRAMES_JOGADOR.forEach((direcao, i) => {
    const ox = i * TAM;
    // Corpo base (igual para todas as direções).
    px(ctx, contorno, ox + 4, 1, 8, 1);
    px(ctx, cabelo, ox + 4, 2, 8, 3);
    px(ctx, pele, ox + 4, 5, 8, 4);
    px(ctx, tunica, ox + 3, 9, 10, 5);
    px(ctx, '#feae34', ox + 3, 11, 10, 1); // cinto
    px(ctx, contorno, ox + 4, 14, 3, 2); // pé esquerdo
    px(ctx, contorno, ox + 9, 14, 3, 2); // pé direito

    // Rosto muda com a direção.
    if (direcao === 'baixo') {
      px(ctx, contorno, ox + 6, 6, 1, 1);
      px(ctx, contorno, ox + 9, 6, 1, 1);
    } else if (direcao === 'cima') {
      px(ctx, cabelo, ox + 4, 5, 8, 3);
    } else if (direcao === 'esquerda') {
      px(ctx, cabelo, ox + 9, 5, 3, 2);
      px(ctx, contorno, ox + 5, 6, 1, 1);
    } else {
      px(ctx, cabelo, ox + 4, 5, 3, 2);
      px(ctx, contorno, ox + 10, 6, 1, 1);
    }

    textura.add(direcao, 0, ox, 0, TAM, TAM);
  });

  textura.refresh();
}

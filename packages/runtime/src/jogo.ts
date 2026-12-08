import Phaser from 'phaser';
import type { Mapa, Projeto } from '@pegasus/schemas';
import { CHAVE_CENA_MAPA, CenaMapa, type DadosCenaMapa } from './cenas/CenaMapa.js';

export interface OpcoesJogo {
  /** Elemento HTML onde o canvas do jogo será colocado. */
  pai: HTMLElement;
  projeto: Projeto;
  /** Mapas já validados, indexados pelo id. */
  mapas: Record<string, Mapa>;
}

export interface ControleJogo {
  /** Quadros por segundo medidos pelo Phaser. */
  fps(): number;
  destruir(): void;
}

/**
 * Cria e inicia o jogo a partir dos dados do projeto.
 * Lança erro se o mapa inicial não existir.
 */
export function iniciarJogo({ pai, projeto, mapas }: OpcoesJogo): ControleJogo {
  const mapaInicial = mapas[projeto.mapaInicial];
  if (!mapaInicial) {
    throw new Error(`O mapa inicial "${projeto.mapaInicial}" não foi encontrado no projeto`);
  }

  const { largura, altura, escala } = projeto.resolucao;
  const jogo = new Phaser.Game({
    type: Phaser.AUTO,
    parent: pai,
    width: largura,
    height: altura,
    pixelArt: true,
    // Ocupa o espaço disponível mantendo a proporção, até no máximo "escala" vezes o tamanho original.
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      max: { width: largura * escala, height: altura * escala },
    },
    backgroundColor: '#181425',
    banner: false,
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 0 }, debug: false },
    },
    scene: [],
  });

  const dados: DadosCenaMapa = { mapa: mapaInicial };
  jogo.scene.add(CHAVE_CENA_MAPA, CenaMapa, true, dados);

  return {
    fps: () => jogo.loop.actualFps,
    destruir: () => jogo.destroy(true),
  };
}

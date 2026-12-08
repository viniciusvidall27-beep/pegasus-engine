/**
 * Regras de movimento do jogador, separadas do Phaser para poderem ser testadas sozinhas.
 */

export interface EntradaDirecional {
  cima: boolean;
  baixo: boolean;
  esquerda: boolean;
  direita: boolean;
}

export type Direcao = 'cima' | 'baixo' | 'esquerda' | 'direita';

export interface Velocidade {
  vx: number;
  vy: number;
}

/**
 * Calcula a velocidade a partir das teclas apertadas.
 * Na diagonal a velocidade é normalizada, para o jogador não andar mais rápido que em linha reta.
 * Teclas opostas apertadas juntas se anulam.
 */
export function calcularVelocidade(entrada: EntradaDirecional, velocidade: number): Velocidade {
  const dx = (entrada.direita ? 1 : 0) - (entrada.esquerda ? 1 : 0);
  const dy = (entrada.baixo ? 1 : 0) - (entrada.cima ? 1 : 0);
  if (dx === 0 && dy === 0) return { vx: 0, vy: 0 };

  const comprimento = Math.hypot(dx, dy);
  return { vx: (dx / comprimento) * velocidade, vy: (dy / comprimento) * velocidade };
}

/**
 * Escolhe para onde o personagem está virado.
 * Movimento vertical tem prioridade na diagonal, como em muitos RPGs 16-bit.
 * Parado, mantém a direção anterior.
 */
export function calcularDirecao(vel: Velocidade, anterior: Direcao): Direcao {
  if (vel.vy < 0) return 'cima';
  if (vel.vy > 0) return 'baixo';
  if (vel.vx < 0) return 'esquerda';
  if (vel.vx > 0) return 'direita';
  return anterior;
}

/** Converte posição em tiles para o centro do tile em pixels. */
export function centroDoTile(tile: number, tamanhoTile: number): number {
  return tile * tamanhoTile + tamanhoTile / 2;
}

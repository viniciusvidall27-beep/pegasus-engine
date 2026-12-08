import { describe, expect, it } from 'vitest';
import { criarProjetoInicial } from '@pegasus/schemas';
import { carregarDados } from '../src/carregar.js';
import { calcularDirecao, calcularVelocidade, centroDoTile } from '../src/movimento.js';

const parado = { cima: false, baixo: false, esquerda: false, direita: false };

describe('calcularVelocidade', () => {
  it('fica parado sem teclas', () => {
    expect(calcularVelocidade(parado, 80)).toEqual({ vx: 0, vy: 0 });
  });

  it('anda na velocidade cheia em linha reta', () => {
    expect(calcularVelocidade({ ...parado, direita: true }, 80)).toEqual({ vx: 80, vy: 0 });
  });

  it('normaliza a diagonal', () => {
    const { vx, vy } = calcularVelocidade({ ...parado, direita: true, baixo: true }, 80);
    expect(Math.hypot(vx, vy)).toBeCloseTo(80);
  });

  it('teclas opostas se anulam', () => {
    expect(calcularVelocidade({ ...parado, esquerda: true, direita: true }, 80)).toEqual({
      vx: 0,
      vy: 0,
    });
  });
});

describe('calcularDirecao', () => {
  it('prioriza o movimento vertical na diagonal', () => {
    expect(calcularDirecao({ vx: 50, vy: -50 }, 'baixo')).toBe('cima');
  });

  it('mantém a direção anterior quando parado', () => {
    expect(calcularDirecao({ vx: 0, vy: 0 }, 'esquerda')).toBe('esquerda');
  });
});

describe('centroDoTile', () => {
  it('converte tile para o centro em pixels', () => {
    expect(centroDoTile(3, 16)).toBe(56);
  });
});

describe('carregarDados', () => {
  const { projeto, mapas } = criarProjetoInicial('Teste');
  const mapasPorId = Object.fromEntries(mapas.map((m) => [m.id, m]));

  it('aceita o projeto inicial', () => {
    expect(carregarDados(projeto, mapasPorId).ok).toBe(true);
  });

  it('avisa quando o mapa inicial não existe', () => {
    const resultado = carregarDados({ ...projeto, mapaInicial: 'castelo' }, mapasPorId);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.erros.some((e) => e.campo === 'mapaInicial')).toBe(true);
    }
  });

  it('avisa quando o id do mapa não bate com o arquivo', () => {
    const resultado = carregarDados(projeto, { ...mapasPorId, floresta: mapas[0] });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.erros[0]?.arquivo).toBe('mapas/floresta.json');
    }
  });
});

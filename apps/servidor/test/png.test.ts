import { describe, expect, it } from 'vitest';
import { lerDimensoesPng } from '../src/png.js';
import { cabecalhoPng } from './ajudantes.js';

describe('lerDimensoesPng', () => {
  it('lê largura e altura de um PNG', () => {
    expect(lerDimensoesPng(cabecalhoPng(64, 16))).toEqual({ largura: 64, altura: 16 });
  });

  it('recusa arquivo que não é PNG', () => {
    const texto = new TextEncoder().encode('isto não é uma imagem, é só um texto qualquer');
    expect(lerDimensoesPng(texto)).toBeNull();
  });

  it('recusa arquivo curto demais', () => {
    expect(lerDimensoesPng(new Uint8Array([0x89, 0x50]))).toBeNull();
  });

  it('recusa PNG com largura zero', () => {
    expect(lerDimensoesPng(cabecalhoPng(0, 16))).toBeNull();
  });
});

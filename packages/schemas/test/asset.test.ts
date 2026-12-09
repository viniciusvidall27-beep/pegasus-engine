import { describe, expect, it } from 'vitest';
import {
  assetSchema,
  caminhoPngAsset,
  catalogoAssetsSchema,
  criarCatalogoVazio,
  validar,
  type Asset,
} from '../src/index.js';

/** Um asset válido usado como base nos testes. Cada teste muda só o que precisa. */
function assetDeExemplo(): Asset {
  return {
    id: 'heroi',
    nome: 'Herói',
    tipo: 'spritesheet',
    origem: 'editor',
    frame: { largura: 16, altura: 16 },
    quantidadeFrames: 4,
    animacoes: [{ nome: 'andar_baixo', frames: [0, 1, 2, 3], fps: 8, repetir: true }],
    ancora: { x: 8, y: 15 },
  };
}

describe('assetSchema', () => {
  it('aceita um asset válido', () => {
    expect(validar(assetSchema, assetDeExemplo()).ok).toBe(true);
  });

  it('recusa sprite simples com mais de 1 frame', () => {
    const resultado = validar(assetSchema, { ...assetDeExemplo(), tipo: 'sprite', animacoes: [] });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erros[0]?.campo).toBe('quantidadeFrames');
  });

  it('recusa âncora fora do frame', () => {
    const resultado = validar(assetSchema, { ...assetDeExemplo(), ancora: { x: 16, y: 0 } });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erros[0]?.campo).toBe('ancora');
  });

  it('recusa animação usando frame que não existe', () => {
    const asset = assetDeExemplo();
    asset.animacoes = [{ nome: 'pular', frames: [0, 9], fps: 8, repetir: false }];
    const resultado = validar(assetSchema, asset);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erros[0]?.campo).toBe('animacoes.0.frames.1');
  });

  it('recusa duas animações com o mesmo nome', () => {
    const asset = assetDeExemplo();
    asset.animacoes = [
      { nome: 'andar', frames: [0], fps: 8, repetir: true },
      { nome: 'andar', frames: [1], fps: 8, repetir: true },
    ];
    expect(validar(assetSchema, asset).ok).toBe(false);
  });
});

describe('catalogoAssetsSchema', () => {
  it('aceita o catálogo vazio', () => {
    expect(validar(catalogoAssetsSchema, criarCatalogoVazio()).ok).toBe(true);
  });

  it('recusa ids repetidos', () => {
    const catalogo = { versaoSchema: 1, assets: [assetDeExemplo(), assetDeExemplo()] };
    const resultado = validar(catalogoAssetsSchema, catalogo);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erros[0]?.campo).toBe('assets.1.id');
  });
});

describe('caminhoPngAsset', () => {
  it('monta o caminho a partir do id', () => {
    expect(caminhoPngAsset('heroi')).toBe('assets/sprites/heroi.png');
  });
});

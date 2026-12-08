import { describe, expect, it } from 'vitest';
import {
  PALETAS,
  criarMapaVila,
  criarProjetoInicial,
  formatarJson,
  gerarId,
  mapaSchema,
  projetoSchema,
  validar,
} from '../src/index.js';

describe('gerarId', () => {
  it('transforma nomes livres em ids válidos', () => {
    expect(gerarId('Vila Inicial!')).toBe('vila-inicial');
    expect(gerarId('Ação & Aventura')).toBe('acao-aventura');
  });

  it('usa "projeto" quando o nome não tem letras nem números', () => {
    expect(gerarId('!!!')).toBe('projeto');
  });
});

describe('paletas', () => {
  it('Endesga 32 tem 32 cores válidas', () => {
    expect(PALETAS.endesga32.cores).toHaveLength(32);
    for (const cor of PALETAS.endesga32.cores) {
      expect(cor).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe('projetoSchema', () => {
  it('aceita o projeto inicial', () => {
    const { projeto } = criarProjetoInicial('Meu Jogo');
    expect(validar(projetoSchema, projeto).ok).toBe(true);
  });

  it('recusa id com caminho de pasta', () => {
    const { projeto } = criarProjetoInicial('Meu Jogo');
    const resultado = validar(projetoSchema, { ...projeto, id: '../segredos' });
    expect(resultado.ok).toBe(false);
  });
});

describe('mapaSchema', () => {
  it('aceita o mapa da vila', () => {
    expect(validar(mapaSchema, criarMapaVila()).ok).toBe(true);
  });

  it('aponta o campo quando a camada tem tamanho errado', () => {
    const mapa = criarMapaVila();
    const resultado = validar(mapaSchema, {
      ...mapa,
      camadas: { ...mapa.camadas, chao: mapa.camadas.chao.slice(1) },
    });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.erros[0]?.campo).toBe('camadas.chao');
    }
  });

  it('recusa jogador começando em cima de uma parede', () => {
    const mapa = criarMapaVila();
    const resultado = validar(mapaSchema, { ...mapa, jogadorInicio: { x: 0, y: 0 } });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.erros[0]?.campo).toBe('jogadorInicio');
    }
  });

  it('recusa jogador fora do mapa', () => {
    const mapa = criarMapaVila();
    const resultado = validar(mapaSchema, { ...mapa, jogadorInicio: { x: 999, y: 2 } });
    expect(resultado.ok).toBe(false);
  });
});

describe('formatarJson', () => {
  it('coloca as camadas do mapa em linhas com a largura do mapa', () => {
    const mapa = criarMapaVila();
    const texto = formatarJson(mapa);
    expect(JSON.parse(texto)).toEqual(mapa);
    // Uma linha por linha do mapa na camada "chao", mais as linhas das outras listas.
    const linhasComNumeros = texto.split('\n').filter((l) => /^\s+\d+(, \d+)*,?$/.test(l));
    expect(linhasComNumeros.length).toBe(mapa.altura * 2);
  });

  it('não muda objetos sem listas de números', () => {
    expect(JSON.parse(formatarJson({ a: 'b', c: [{ d: 1 }] }))).toEqual({ a: 'b', c: [{ d: 1 }] });
  });
});

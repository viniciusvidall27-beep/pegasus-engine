import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Asset, CatalogoAssets, InfoSnapshot } from '@pegasus/schemas';
import { CABECALHO_PEGASUS, criarApp } from '../src/app.js';
import { ArmazenamentoDisco } from '../src/armazenamento/ArmazenamentoDisco.js';
import { cabecalhoPng, paraBase64 } from './ajudantes.js';

const cabecalhos = { [CABECALHO_PEGASUS]: '1', host: 'localhost:4317' };
const URL_ASSETS = '/api/projetos/teste/assets';

let pasta: string;
let app: FastifyInstance;

// Antes de cada teste: pasta temporária nova, servidor novo e um projeto chamado "Teste".
beforeEach(async () => {
  pasta = await mkdtemp(path.join(os.tmpdir(), 'pegasus-assets-'));
  const armazenamento = new ArmazenamentoDisco(pasta);
  await armazenamento.iniciar();
  app = await criarApp({ armazenamento, pastaEditor: null, pastaPlaytest: null, silencioso: true });
  await app.inject({
    method: 'POST',
    url: '/api/projetos',
    headers: cabecalhos,
    payload: { nome: 'Teste' },
  });
});

// Depois de cada teste: fecha o servidor e apaga a pasta temporária.
afterEach(async () => {
  await app.close();
  await rm(pasta, { recursive: true, force: true });
});

/** Herói com 4 frames de 16x16: o PNG precisa ter 64x16. */
function heroi(): Asset {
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

function salvar(asset: unknown, png: Uint8Array, id = 'heroi') {
  return app.inject({
    method: 'PUT',
    url: `${URL_ASSETS}/${id}`,
    headers: cabecalhos,
    payload: { asset, pngBase64: paraBase64(png) },
  });
}

describe('API de assets', () => {
  it('projeto novo começa com o catálogo vazio', async () => {
    const res = await app.inject({ method: 'GET', url: URL_ASSETS, headers: cabecalhos });
    expect(res.statusCode).toBe(200);
    expect(res.json<CatalogoAssets>().assets).toEqual([]);
  });

  it('salva um asset e devolve o mesmo PNG depois', async () => {
    const png = cabecalhoPng(64, 16);
    expect((await salvar(heroi(), png)).statusCode).toBe(204);

    const catalogo = await app.inject({ method: 'GET', url: URL_ASSETS, headers: cabecalhos });
    expect(catalogo.json<CatalogoAssets>().assets.map((a) => a.id)).toEqual(['heroi']);

    const imagem = await app.inject({
      method: 'GET',
      url: `${URL_ASSETS}/heroi/png`,
      headers: cabecalhos,
    });
    expect(imagem.statusCode).toBe(200);
    expect(imagem.headers['content-type']).toBe('image/png');
    expect(new Uint8Array(imagem.rawPayload)).toEqual(png);
  });

  it('salvar de novo substitui o asset e guarda a versão antiga num snapshot', async () => {
    await salvar(heroi(), cabecalhoPng(64, 16));
    await salvar({ ...heroi(), nome: 'Herói Novo' }, cabecalhoPng(64, 16));

    const catalogo = await app.inject({ method: 'GET', url: URL_ASSETS, headers: cabecalhos });
    const assets = catalogo.json<CatalogoAssets>().assets;
    expect(assets).toHaveLength(1);
    expect(assets[0]?.nome).toBe('Herói Novo');

    const snaps = await app.inject({
      method: 'GET',
      url: '/api/projetos/teste/snapshots',
      headers: cabecalhos,
    });
    expect(snaps.json<InfoSnapshot[]>()[0]?.arquivos).toEqual([
      'assets/catalogo.json',
      'assets/sprites/heroi.png',
    ]);
  });

  it('recusa PNG com tamanho diferente do que a ficha diz', async () => {
    const res = await salvar(heroi(), cabecalhoPng(16, 16));
    expect(res.statusCode).toBe(422);
    expect(res.json<{ erros: { campo: string }[] }>().erros[0]?.campo).toBe('png');
  });

  it('recusa arquivo que não é PNG', async () => {
    const res = await salvar(heroi(), new TextEncoder().encode('não sou uma imagem'));
    expect(res.statusCode).toBe(422);
  });

  it('recusa ficha inválida', async () => {
    const res = await salvar({ ...heroi(), ancora: { x: 99, y: 0 } }, cabecalhoPng(64, 16));
    expect(res.statusCode).toBe(422);
    expect(res.json<{ erros: { campo: string }[] }>().erros[0]?.campo).toBe('ancora');
  });

  it('recusa quando o id da ficha não bate com o endereço', async () => {
    const res = await salvar(heroi(), cabecalhoPng(64, 16), 'vilao');
    expect(res.statusCode).toBe(422);
  });

  it('apaga um asset', async () => {
    await salvar(heroi(), cabecalhoPng(64, 16));
    const res = await app.inject({
      method: 'DELETE',
      url: `${URL_ASSETS}/heroi`,
      headers: cabecalhos,
    });
    expect(res.statusCode).toBe(204);

    const catalogo = await app.inject({ method: 'GET', url: URL_ASSETS, headers: cabecalhos });
    expect(catalogo.json<CatalogoAssets>().assets).toEqual([]);

    const imagem = await app.inject({
      method: 'GET',
      url: `${URL_ASSETS}/heroi/png`,
      headers: cabecalhos,
    });
    expect(imagem.statusCode).toBe(404);
  });

  it('avisa quando o asset não existe', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: `${URL_ASSETS}/fantasma`,
      headers: cabecalhos,
    });
    expect(res.statusCode).toBe(404);
  });

  it('não deixa sair da pasta de assets', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `${URL_ASSETS}/..%2F..%2Fproject/png`,
      headers: cabecalhos,
    });
    expect(res.statusCode).toBe(404);
  });
});

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Mapa, ProjetoCompleto } from '@pegasus/schemas';
import { CABECALHO_PEGASUS, criarApp } from '../src/app.js';
import { ArmazenamentoDisco } from '../src/armazenamento/ArmazenamentoDisco.js';

const cabecalhos = { [CABECALHO_PEGASUS]: '1', host: 'localhost:4317' };

let pasta: string;
let app: FastifyInstance;

beforeEach(async () => {
  pasta = await mkdtemp(path.join(os.tmpdir(), 'pegasus-teste-'));
  const armazenamento = new ArmazenamentoDisco(pasta);
  await armazenamento.iniciar();
  app = await criarApp({ armazenamento, pastaEditor: null, pastaPlaytest: null, silencioso: true });
});

afterEach(async () => {
  await app.close();
  await rm(pasta, { recursive: true, force: true });
});

async function criarProjeto(nome = 'Vila Teste'): Promise<ProjetoCompleto> {
  const res = await app.inject({
    method: 'POST',
    url: '/api/projetos',
    headers: cabecalhos,
    payload: { nome },
  });
  expect(res.statusCode).toBe(201);
  return res.json<ProjetoCompleto>();
}

describe('projetos', () => {
  it('cria, lista e abre um projeto com o mapa inicial', async () => {
    const criado = await criarProjeto();
    expect(criado.projeto.id).toBe('vila-teste');
    expect(Object.keys(criado.mapas)).toEqual(['vila']);

    const lista = await app.inject({ method: 'GET', url: '/api/projetos', headers: cabecalhos });
    expect(lista.json()).toEqual([{ id: 'vila-teste', nome: 'Vila Teste' }]);

    const aberto = await app.inject({
      method: 'GET',
      url: '/api/projetos/vila-teste',
      headers: cabecalhos,
    });
    expect(aberto.statusCode).toBe(200);
  });

  it('gera um id diferente para nomes repetidos', async () => {
    await criarProjeto('Meu Jogo');
    const segundo = await criarProjeto('Meu Jogo');
    expect(segundo.projeto.id).toBe('meu-jogo-2');
  });

  it('recusa nome vazio', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/projetos',
      headers: cabecalhos,
      payload: { nome: '   ' },
    });
    expect(res.statusCode).toBe(422);
  });

  it('não deixa sair da pasta de projetos', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/projetos/..%2F..%2Fetc',
      headers: cabecalhos,
    });
    expect(res.statusCode).toBe(404);
  });
});

describe('segurança', () => {
  it('recusa alterações sem o cabeçalho do editor', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/projetos',
      headers: { host: 'localhost:4317' },
      payload: { nome: 'Ataque' },
    });
    expect(res.statusCode).toBe(403);
  });

  it('recusa Host que não é localhost', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/projetos',
      headers: { host: 'site-malicioso.com' },
    });
    expect(res.statusCode).toBe(403);
  });
});

describe('mapas e snapshots', () => {
  it('salva um mapa válido e cria um snapshot da versão anterior', async () => {
    const { mapas } = await criarProjeto();
    const mapa = mapas.vila as Mapa;
    const alterado: Mapa = { ...mapa, nome: 'Vila Alterada' };

    const res = await app.inject({
      method: 'PUT',
      url: '/api/projetos/vila-teste/mapas/vila',
      headers: cabecalhos,
      payload: { mapa: alterado },
    });
    expect(res.statusCode).toBe(204);

    const noDisco = JSON.parse(
      await readFile(path.join(pasta, 'vila-teste', 'mapas', 'vila.json'), 'utf8'),
    ) as Mapa;
    expect(noDisco.nome).toBe('Vila Alterada');

    const snaps = await app.inject({
      method: 'GET',
      url: '/api/projetos/vila-teste/snapshots',
      headers: cabecalhos,
    });
    const lista = snaps.json<{ id: string; arquivos: string[] }[]>();
    expect(lista).toHaveLength(1);
    expect(lista[0]?.arquivos).toEqual(['mapas/vila.json']);
  });

  it('recusa mapa inválido e devolve o campo com problema', async () => {
    const { mapas } = await criarProjeto();
    const mapa = mapas.vila as Mapa;
    const res = await app.inject({
      method: 'PUT',
      url: '/api/projetos/vila-teste/mapas/vila',
      headers: cabecalhos,
      payload: { mapa: { ...mapa, jogadorInicio: { x: 0, y: 0 } } },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json<{ erros: { campo: string }[] }>().erros[0]?.campo).toBe('jogadorInicio');
  });

  it('restaura um snapshot', async () => {
    const { mapas } = await criarProjeto();
    const original = mapas.vila as Mapa;
    await app.inject({
      method: 'PUT',
      url: '/api/projetos/vila-teste/mapas/vila',
      headers: cabecalhos,
      payload: { mapa: { ...original, nome: 'Versão Nova' } },
    });

    const snaps = await app.inject({
      method: 'GET',
      url: '/api/projetos/vila-teste/snapshots',
      headers: cabecalhos,
    });
    const id = snaps.json<{ id: string }[]>()[0]?.id ?? '';

    const res = await app.inject({
      method: 'POST',
      url: `/api/projetos/vila-teste/snapshots/${id}/restaurar`,
      headers: cabecalhos,
    });
    expect(res.statusCode).toBe(204);

    const aberto = await app.inject({
      method: 'GET',
      url: '/api/projetos/vila-teste',
      headers: cabecalhos,
    });
    expect((aberto.json<ProjetoCompleto>().mapas.vila as Mapa).nome).toBe(original.nome);
  });
});

import { z } from 'zod';
import { idSchema } from './comum.js';
import { IDS_PALETA } from './paletas.js';

/** Versão atual do formato dos arquivos. Sobe quando um schema muda de forma incompatível. */
export const VERSAO_SCHEMA_ATUAL = 1;

export const PACOTES_GENERO = ['rpg-topdown'] as const;
export type PacoteGenero = (typeof PACOTES_GENERO)[number];

export const projetoSchema = z.object({
  id: idSchema,
  nome: z.string().min(1, 'O projeto precisa de um nome').max(80),
  versaoSchema: z.literal(VERSAO_SCHEMA_ATUAL),
  pacotes: z.array(z.enum(PACOTES_GENERO)).min(1, 'Escolha pelo menos um pacote de gênero'),
  tamanhoTile: z.literal(16),
  paleta: z.enum(IDS_PALETA),
  resolucao: z.object({
    largura: z.number().int().min(64).max(1920),
    altura: z.number().int().min(64).max(1080),
    escala: z.number().int().min(1).max(8),
  }),
  mapaInicial: idSchema,
});

export type Projeto = z.infer<typeof projetoSchema>;

/** Dados que o servidor devolve ao abrir um projeto: o project.json e todos os mapas. */
export interface ProjetoCompleto {
  projeto: Projeto;
  mapas: Record<string, unknown>;
}

export interface ResumoProjeto {
  id: string;
  nome: string;
}

export interface InfoSnapshot {
  id: string;
  /** Data e hora em ISO 8601. */
  criadoEm: string;
  arquivos: string[];
}

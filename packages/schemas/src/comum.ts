import { z } from 'zod';

/**
 * Identificador usado em nomes de arquivos e URLs.
 * Só letras minúsculas, números, hífen e sublinhado: isso impede caminhos como "../".
 */
export const idSchema = z
  .string()
  .min(1, 'O id não pode ser vazio')
  .max(64, 'O id pode ter no máximo 64 caracteres')
  .regex(/^[a-z0-9][a-z0-9_-]*$/, 'Use só letras minúsculas, números, "-" e "_" no id');

export type Id = z.infer<typeof idSchema>;

/** Transforma um nome livre ("Vila Inicial!") em id válido ("vila-inicial"). */
export function gerarId(nome: string): string {
  const id = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return id.length > 0 ? id : 'projeto';
}

export interface ErroValidacao {
  /** Caminho do campo com problema, por exemplo "camadas.chao". Vazio = o objeto inteiro. */
  campo: string;
  mensagem: string;
}

/** Converte os erros do Zod para uma lista simples, fácil de mostrar no console do editor. */
export function formatarErros(erro: z.ZodError): ErroValidacao[] {
  return erro.issues.map((issue) => ({
    campo: issue.path.map(String).join('.'),
    mensagem: issue.message,
  }));
}

export type ResultadoValidacao<T> = { ok: true; dados: T } | { ok: false; erros: ErroValidacao[] };

/** Valida qualquer valor contra um schema e devolve um resultado sem lançar exceção. */
export function validar<T>(schema: z.ZodType<T>, valor: unknown): ResultadoValidacao<T> {
  const resultado = schema.safeParse(valor);
  if (resultado.success) {
    return { ok: true, dados: resultado.data };
  }
  return { ok: false, erros: formatarErros(resultado.error) };
}

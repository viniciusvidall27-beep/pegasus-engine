import type { Projeto } from './projeto.js';

/**
 * Protocolo de mensagens entre o editor e o playtest (que roda num iframe isolado).
 * Toda comunicação é feita com window.postMessage.
 */

/** Mensagens que o editor envia para o playtest. */
export type MensagemParaPlaytest =
  { tipo: 'carregar'; projeto: Projeto; mapas: Record<string, unknown> } | { tipo: 'reiniciar' };

export type NivelLog = 'info' | 'aviso' | 'erro';

/** Mensagens que o playtest envia para o editor. */
export type MensagemDoPlaytest =
  | { tipo: 'pronto' }
  | { tipo: 'fps'; valor: number }
  | { tipo: 'log'; nivel: NivelLog; texto: string };

export function ehMensagemDoPlaytest(dado: unknown): dado is MensagemDoPlaytest {
  if (typeof dado !== 'object' || dado === null || !('tipo' in dado)) return false;
  const tipo = (dado as { tipo: unknown }).tipo;
  return tipo === 'pronto' || tipo === 'fps' || tipo === 'log';
}

export function ehMensagemParaPlaytest(dado: unknown): dado is MensagemParaPlaytest {
  if (typeof dado !== 'object' || dado === null || !('tipo' in dado)) return false;
  const tipo = (dado as { tipo: unknown }).tipo;
  return tipo === 'carregar' || tipo === 'reiniciar';
}

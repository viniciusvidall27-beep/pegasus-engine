import type { NivelLog } from '@pegasus/schemas';

export interface EntradaLog {
  id: number;
  nivel: NivelLog;
  texto: string;
  /** Hora no formato HH:MM:SS. */
  hora: string;
  /** De onde veio a mensagem. */
  origem: 'editor' | 'playtest';
}

/** Id da aba fixa do playtest. As outras abas usam o caminho do arquivo como id. */
export const ABA_PLAYTEST = 'playtest';

export type PainelLateral = 'explorador' | 'snapshots';

export interface ArquivoAberto {
  /** Texto atual no editor. */
  texto: string;
  /** Texto da última versão salva (para saber se há alterações). */
  textoSalvo: string;
}

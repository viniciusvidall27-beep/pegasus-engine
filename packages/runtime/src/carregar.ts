import {
  mapaSchema,
  projetoSchema,
  validar,
  type ErroValidacao,
  type Mapa,
  type Projeto,
} from '@pegasus/schemas';

export interface ErroCarregamento extends ErroValidacao {
  /** Arquivo onde está o problema, por exemplo "mapas/vila.json". */
  arquivo: string;
}

export type ResultadoCarregamento =
  | { ok: true; projeto: Projeto; mapas: Record<string, Mapa> }
  | { ok: false; erros: ErroCarregamento[] };

/**
 * Valida o projeto e todos os mapas antes de rodar o jogo.
 * Junta todos os erros de uma vez, para o usuário corrigir tudo numa passada só.
 */
export function carregarDados(
  projetoBruto: unknown,
  mapasBrutos: Record<string, unknown>,
): ResultadoCarregamento {
  const erros: ErroCarregamento[] = [];

  const projeto = validar(projetoSchema, projetoBruto);
  if (!projeto.ok) {
    erros.push(...projeto.erros.map((e) => ({ ...e, arquivo: 'project.json' })));
  }

  const mapas: Record<string, Mapa> = {};
  for (const [id, bruto] of Object.entries(mapasBrutos)) {
    const arquivo = `mapas/${id}.json`;
    const mapa = validar(mapaSchema, bruto);
    if (!mapa.ok) {
      erros.push(...mapa.erros.map((e) => ({ ...e, arquivo })));
    } else if (mapa.dados.id !== id) {
      erros.push({
        arquivo,
        campo: 'id',
        mensagem: `O id "${mapa.dados.id}" não bate com o nome do arquivo ("${id}")`,
      });
    } else {
      mapas[id] = mapa.dados;
    }
  }

  if (projeto.ok && !(projeto.dados.mapaInicial in mapasBrutos)) {
    erros.push({
      arquivo: 'project.json',
      campo: 'mapaInicial',
      mensagem: `O mapa inicial "${projeto.dados.mapaInicial}" não existe na pasta mapas/`,
    });
  }

  if (erros.length > 0 || !projeto.ok) return { ok: false, erros };
  return { ok: true, projeto: projeto.dados, mapas };
}

export function descreverErro(erro: ErroCarregamento): string {
  const campo = erro.campo ? ` → ${erro.campo}` : '';
  return `${erro.arquivo}${campo}: ${erro.mensagem}`;
}

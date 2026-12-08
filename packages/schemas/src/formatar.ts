/**
 * Formata JSON de um jeito legível para pessoas.
 * Listas só de números (como as camadas de um mapa) ficam em linhas com `largura` itens,
 * em vez de um número por linha. Assim o mapa "aparece" desenhado no arquivo.
 */
export function formatarJson(dados: unknown): string {
  const largura = larguraDasLinhas(dados);
  const texto = JSON.stringify(dados, null, 2);

  const formatado = texto.replace(
    /^( *)("[^"]*": )?\[\n((?:\s*-?\d+(?:\.\d+)?,?\n)+)\s*\]/gm,
    (_trecho, indentacao: string, chave: string | undefined, corpo: string) => {
      const numeros = corpo
        .split(',')
        .map((n) => n.trim())
        .filter((n) => n.length > 0);
      const linhas: string[] = [];
      for (let i = 0; i < numeros.length; i += largura) {
        linhas.push(`${indentacao}  ${numeros.slice(i, i + largura).join(', ')}`);
      }
      return `${indentacao}${chave ?? ''}[\n${linhas.join(',\n')}\n${indentacao}]`;
    },
  );
  return `${formatado}\n`;
}

/** Usa a largura do mapa quando o objeto tem esse campo; senão, 16 itens por linha. */
function larguraDasLinhas(dados: unknown): number {
  if (typeof dados === 'object' && dados !== null && 'largura' in dados) {
    const largura = (dados as { largura: unknown }).largura;
    if (typeof largura === 'number' && Number.isInteger(largura) && largura > 0) return largura;
  }
  return 16;
}

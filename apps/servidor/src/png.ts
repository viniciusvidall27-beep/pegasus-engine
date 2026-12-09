/**
 * Leitura do cabeçalho de arquivos PNG.
 *
 * Todo PNG começa com uma "assinatura" fixa de 8 bytes, seguida de um bloco chamado IHDR,
 * que guarda a largura e a altura da imagem. Lendo só esse começo, o servidor confere se o
 * arquivo é mesmo um PNG e qual o tamanho dele, sem precisar abrir a imagem inteira.
 */

/** Os 8 bytes que todo arquivo PNG tem no começo. */
const ASSINATURA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Tamanho máximo aceito para um PNG de asset: 1 MB. Sprites 16x16 têm poucos KB. */
export const TAMANHO_MAXIMO_PNG = 1024 * 1024;

export interface DimensoesPng {
  largura: number;
  altura: number;
}

/**
 * Confere se os bytes são um PNG e devolve largura e altura.
 * Devolve null se não for um PNG válido.
 */
export function lerDimensoesPng(bytes: Uint8Array): DimensoesPng | null {
  // Assinatura (8) + tamanho do bloco (4) + nome "IHDR" (4) + largura (4) + altura (4) = 24 bytes.
  if (bytes.length < 24) return null;

  for (let i = 0; i < ASSINATURA_PNG.length; i++) {
    if (bytes[i] !== ASSINATURA_PNG[i]) return null;
  }

  const nomeDoBloco = String.fromCharCode(...bytes.subarray(12, 16));
  if (nomeDoBloco !== 'IHDR') return null;

  // Largura e altura são números de 4 bytes, do byte mais importante para o menos ("big-endian").
  const leitor = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const largura = leitor.getUint32(16);
  const altura = leitor.getUint32(20);
  if (largura === 0 || altura === 0) return null;

  return { largura, altura };
}

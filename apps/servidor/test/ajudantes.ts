/**
 * Funções de apoio usadas por mais de um arquivo de teste.
 */

/**
 * Monta só o começo (cabeçalho) de um PNG, com a largura e a altura pedidas.
 * O servidor lê apenas esse começo para conferir o tamanho, então isso basta para os testes.
 */
export function cabecalhoPng(largura: number, altura: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0); //assinatura PNG
  const escritor = new DataView(bytes.buffer);
  escritor.setUint32(8, 13); //tamnaho do bloco "IHDR"
  bytes.set([0x49, 0x48, 0x44, 0x52], 12); //"IHDR"
  escritor.setUint32(16, largura);
  escritor.setUint32(20, altura);
  return bytes;
}

/** Converte bytes para texto base64, o formato usado para mandar o PNG dentro de um JSON. */
export function paraBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64');
}

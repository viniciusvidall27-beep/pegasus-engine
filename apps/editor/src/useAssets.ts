import { useCallback, useEffect, useState } from 'react';
import type { Asset } from '@pegasus/schemas';
import { api } from './api.js';

/**
 * Cuida da lista de assets do projeto aberto: busca no servidor, recarrega e apaga.
 *
 * @param idProjeto projeto aberto (ou null, se nenhum estiver aberto)
 * @param gatilho número que muda sempre que os dados do projeto são recarregados
 *                (por exemplo, depois de restaurar um snapshot); quando muda, a lista é buscada de novo
 * @param aoErro função que mostra um erro no console do editor
 * @param aoInfo função que mostra uma mensagem no console do editor
 */
export function useAssets(
  idProjeto: string | null,
  gatilho: number,
  aoErro: (erro: unknown) => void,
  aoInfo: (texto: string) => void,
) {
  const [assets, setAssets] = useState<Asset[]>([]);
  // Muda a cada recarga. Vai no endereço das imagens para o navegador não mostrar uma versão velha.
  const [versao, setVersao] = useState(0);

  const recarregar = useCallback(async () => {
    if (!idProjeto) {
      setAssets([]);
      return;
    }
    try {
      const catalogo = await api.listarAssets(idProjeto);
      setAssets(catalogo.assets);
      setVersao((v) => v + 1);
    } catch (erro) {
      aoErro(erro);
    }
  }, [idProjeto, aoErro]);

  // Busca a lista quando o projeto muda ou quando o gatilho avisa que os dados foram rearregados.
  useEffect(() => {
    void recarregar();
  }, [recarregar, gatilho]);

  const apagar = useCallback(
    async (idAsset: string) => {
      if (!idProjeto) return;
      try {
        await api.apagarAsset(idProjeto, idAsset);
        aoInfo(`asset "${idAsset}" apagado. Dá para desfazer pelo painel de Snapshots.`);
        await recarregar();
      } catch (erro) {
        aoErro(erro);
      }
    },
    [idProjeto, recarregar, aoErro, aoInfo],
  );

  return { assets, versao, recarregar, apagar };
}

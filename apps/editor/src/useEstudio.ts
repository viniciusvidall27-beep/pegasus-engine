import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  formatarJson,
  type InfoSnapshot,
  type NivelLog,
  type ProjetoCompleto,
  type ResumoProjeto,
} from '@pegasus/schemas';
import { api, ErroApi } from './api.js';
import { ABA_PLAYTEST, type ArquivoAberto, type EntradaLog, type PainelLateral } from './tipos.js';

const LIMITE_LOGS = 500;
const PREFIXO_MAPA = 'mapas/';

function horaAgora(): string {
  return new Date().toLocaleTimeString('pt-BR', { hour12: false });
}

/** Lê o conteúdo de um arquivo do projeto aberto ("project.json" ou "mapas/<id>.json"). */
function conteudoDoArquivo(dados: ProjetoCompleto, caminho: string): unknown {
  if (caminho === 'project.json') return dados.projeto;
  if (caminho.startsWith(PREFIXO_MAPA)) {
    return dados.mapas[caminho.slice(PREFIXO_MAPA.length, -'.json'.length)];
  }
  return undefined;
}

/**
 * Estado central do editor: projetos, abas, arquivos abertos, console e snapshots.
 * Fica fora dos componentes para eles cuidarem só da tela.
 */
export function useEstudio() {
  const [projetos, setProjetos] = useState<ResumoProjeto[]>([]);
  const [aberto, setAberto] = useState<ProjetoCompleto | null>(null);
  const [painel, setPainel] = useState<PainelLateral>('explorador');
  const [abas, setAbas] = useState<string[]>([ABA_PLAYTEST]);
  const [abaAtiva, setAbaAtiva] = useState<string>(ABA_PLAYTEST);
  const [arquivos, setArquivos] = useState<Record<string, ArquivoAberto>>({});
  const [salvando, setSalvando] = useState<string | null>(null);
  const [logs, setLogs] = useState<EntradaLog[]>([]);
  const [fps, setFps] = useState<number | null>(null);
  const [versaoPlaytest, setVersaoPlaytest] = useState(0);
  const [snapshots, setSnapshots] = useState<InfoSnapshot[]>([]);
  const proximoIdLog = useRef(1);

  const registrar = useCallback(
    (nivel: NivelLog, texto: string, origem: EntradaLog['origem'] = 'editor') => {
      const entrada: EntradaLog = {
        id: proximoIdLog.current++,
        nivel,
        texto,
        hora: horaAgora(),
        origem,
      };
      setLogs((anteriores) => [...anteriores, entrada].slice(-LIMITE_LOGS));
    },
    [],
  );

  const logDoPlaytest = useCallback(
    (nivel: NivelLog, texto: string) => registrar(nivel, texto, 'playtest'),
    [registrar],
  );

  /** Mostra no console um erro vindo da API, com os campos inválidos. */
  const registrarErro = useCallback(
    (erro: unknown) => {
      if (erro instanceof ErroApi) {
        registrar('erro', erro.message);
        for (const e of erro.erros) {
          registrar('erro', `  ${e.campo || '(arquivo inteiro)'}: ${e.mensagem}`);
        }
      } else {
        registrar('erro', erro instanceof Error ? erro.message : String(erro));
      }
    },
    [registrar],
  );

  const registrarInfo = useCallback((texto: string) => registrar('info', texto), [registrar]);
  const atualizarListaProjetos = useCallback(async () => {
    try {
      setProjetos(await api.listarProjetos());
    } catch (erro) {
      registrarErro(erro);
    }
  }, [registrarErro]);

  const atualizarSnapshots = useCallback(
    async (idProjeto: string) => {
      try {
        setSnapshots(await api.listarSnapshots(idProjeto));
      } catch (erro) {
        registrarErro(erro);
      }
    },
    [registrarErro],
  );

  useEffect(() => {
    void atualizarListaProjetos();
  }, [atualizarListaProjetos]);

  /** Troca o projeto aberto e fecha as abas de arquivo do projeto anterior. */
  const mostrarProjeto = useCallback(
    (dados: ProjetoCompleto) => {
      setAberto(dados);
      setAbas([ABA_PLAYTEST]);
      setAbaAtiva(ABA_PLAYTEST);
      setArquivos({});
      setFps(null);
      setVersaoPlaytest((v) => v + 1);
      void atualizarSnapshots(dados.projeto.id);
    },
    [atualizarSnapshots],
  );

  const abrirProjeto = useCallback(
    async (id: string) => {
      try {
        const dados = await api.abrirProjeto(id);
        mostrarProjeto(dados);
        registrar('info', `Projeto "${dados.projeto.nome}" aberto.`);
      } catch (erro) {
        registrarErro(erro);
      }
    },
    [mostrarProjeto, registrar, registrarErro],
  );

  const criarProjeto = useCallback(
    async (nome: string): Promise<boolean> => {
      try {
        const dados = await api.criarProjeto(nome);
        await atualizarListaProjetos();
        mostrarProjeto(dados);
        registrar('info', `Projeto "${dados.projeto.nome}" criado com a Vila Inicial.`);
        return true;
      } catch (erro) {
        registrarErro(erro);
        return false;
      }
    },
    [atualizarListaProjetos, mostrarProjeto, registrar, registrarErro],
  );

  /**
   * Busca o projeto de novo no servidor e atualiza os arquivos abertos que não têm
   * alterações pendentes. Usado depois de salvar e de restaurar snapshots.
   */
  const recarregarProjeto = useCallback(async () => {
    if (!aberto) return;
    try {
      const dados = await api.abrirProjeto(aberto.projeto.id);
      setAberto(dados);
      setArquivos((atuais) => {
        const novos: Record<string, ArquivoAberto> = {};
        for (const [caminho, arquivo] of Object.entries(atuais)) {
          const alterado = arquivo.texto !== arquivo.textoSalvo;
          const conteudo = conteudoDoArquivo(dados, caminho);
          if (alterado || conteudo === undefined) {
            novos[caminho] = arquivo;
          } else {
            const texto = formatarJson(conteudo);
            novos[caminho] = { texto, textoSalvo: texto };
          }
        }
        return novos;
      });
      setVersaoPlaytest((v) => v + 1);
      void atualizarSnapshots(dados.projeto.id);
    } catch (erro) {
      registrarErro(erro);
    }
  }, [aberto, atualizarSnapshots, registrarErro]);

  const abrirArquivo = useCallback(
    (caminho: string) => {
      if (!aberto) return;
      if (!arquivos[caminho]) {
        const conteudo = conteudoDoArquivo(aberto, caminho);
        if (conteudo === undefined) return;
        const texto = formatarJson(conteudo);
        setArquivos((atuais) => ({ ...atuais, [caminho]: { texto, textoSalvo: texto } }));
      }
      setAbas((atuais) => (atuais.includes(caminho) ? atuais : [...atuais, caminho]));
      setAbaAtiva(caminho);
    },
    [aberto, arquivos],
  );

  const fecharAba = useCallback(
    (caminho: string) => {
      if (caminho === ABA_PLAYTEST) return;
      const arquivo = arquivos[caminho];
      if (arquivo && arquivo.texto !== arquivo.textoSalvo) {
        registrar('aviso', `"${caminho}" foi fechado com alterações não salvas (descartadas).`);
      }
      setAbas((atuais) => atuais.filter((a) => a !== caminho));
      setArquivos((atuais) => {
        const { [caminho]: _removido, ...resto } = atuais;
        return resto;
      });
      setAbaAtiva((ativa) => (ativa === caminho ? ABA_PLAYTEST : ativa));
    },
    [arquivos, registrar],
  );

  const editarArquivo = useCallback((caminho: string, texto: string) => {
    setArquivos((atuais) => {
      const arquivo = atuais[caminho];
      return arquivo ? { ...atuais, [caminho]: { ...arquivo, texto } } : atuais;
    });
  }, []);

  const salvarArquivo = useCallback(
    async (caminho: string) => {
      const arquivo = arquivos[caminho];
      if (!aberto || !arquivo || salvando) return;

      let dados: unknown;
      try {
        dados = JSON.parse(arquivo.texto);
      } catch (erro) {
        registrar('erro', `"${caminho}" não é um JSON válido: ${(erro as Error).message}`);
        return;
      }

      setSalvando(caminho);
      try {
        const id = aberto.projeto.id;
        if (caminho === 'project.json') {
          await api.salvarProjeto(id, dados);
        } else {
          await api.salvarMapa(id, caminho.slice(PREFIXO_MAPA.length, -'.json'.length), dados);
        }
        setArquivos((atuais) => ({
          ...atuais,
          [caminho]: { ...arquivo, textoSalvo: arquivo.texto },
        }));
        registrar('info', `"${caminho}" salvo. O playtest foi atualizado.`);
        await recarregarProjeto();
      } catch (erro) {
        registrarErro(erro);
      } finally {
        setSalvando(null);
      }
    },
    [aberto, arquivos, salvando, recarregarProjeto, registrar, registrarErro],
  );

  const restaurarSnapshot = useCallback(
    async (idSnapshot: string) => {
      if (!aberto) return;
      try {
        await api.restaurarSnapshot(aberto.projeto.id, idSnapshot);
        registrar('info', 'Snapshot restaurado.');
        await recarregarProjeto();
      } catch (erro) {
        registrarErro(erro);
      }
    },
    [aberto, recarregarProjeto, registrar, registrarErro],
  );

  const arquivosAlterados = useMemo(
    () =>
      new Set(
        Object.entries(arquivos)
          .filter(([, a]) => a.texto !== a.textoSalvo)
          .map(([caminho]) => caminho),
      ),
    [arquivos],
  );

  return {
    projetos,
    aberto,
    painel,
    setPainel,
    abas,
    abaAtiva,
    setAbaAtiva,
    arquivos,
    arquivosAlterados,
    salvando,
    logs,
    limparLogs: () => setLogs([]),
    fps,
    setFps,
    versaoPlaytest,
    snapshots,
    logDoPlaytest,
    registrarErro,
    registrarInfo,
    abrirProjeto,
    criarProjeto,
    recarregarProjeto,
    abrirArquivo,
    fecharAba,
    editarArquivo,
    salvarArquivo,
    restaurarSnapshot,
  };
}

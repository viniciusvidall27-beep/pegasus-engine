/**
 * Ponte entre o editor e o jogo dentro do iframe do playtest.
 *
 * O iframe roda com sandbox (sem acesso ao editor nem ao servidor). Toda a conversa
 * acontece por postMessage: o editor manda os dados do projeto e o playtest devolve
 * FPS, avisos e erros.
 */
import {
  ehMensagemParaPlaytest,
  type MensagemDoPlaytest,
  type MensagemParaPlaytest,
  type NivelLog,
} from '@pegasus/schemas';
import { carregarDados, descreverErro } from './carregar.js';
import { iniciarJogo, type ControleJogo } from './jogo.js';

const INTERVALO_FPS_MS = 500;

let jogoAtual: ControleJogo | null = null;
let ultimaCarga: Extract<MensagemParaPlaytest, { tipo: 'carregar' }> | null = null;

function enviar(mensagem: MensagemDoPlaytest): void {
  // O iframe não tem origem própria (sandbox), então o alvo precisa ser '*'.
  // Nada sensível é enviado: só FPS e textos de log.
  window.parent.postMessage(mensagem, '*');
}

function log(nivel: NivelLog, texto: string): void {
  enviar({ tipo: 'log', nivel, texto });
}

function container(): HTMLElement {
  const el = document.getElementById('jogo');
  if (!el) throw new Error('Elemento #jogo não encontrado na página do playtest');
  return el;
}

function pararJogo(): void {
  jogoAtual?.destruir();
  jogoAtual = null;
  container().replaceChildren();
}

function rodar(carga: Extract<MensagemParaPlaytest, { tipo: 'carregar' }>): void {
  pararJogo();
  const resultado = carregarDados(carga.projeto, carga.mapas);
  if (!resultado.ok) {
    log('erro', `O jogo não foi iniciado: ${resultado.erros.length} problema(s) nos dados.`);
    for (const erro of resultado.erros) log('erro', descreverErro(erro));
    return;
  }

  try {
    jogoAtual = iniciarJogo({
      pai: container(),
      projeto: resultado.projeto,
      mapas: resultado.mapas,
    });
    log('info', `Jogo iniciado no mapa "${resultado.projeto.mapaInicial}".`);
  } catch (erro) {
    log('erro', erro instanceof Error ? erro.message : String(erro));
  }
}

function aoReceberMensagem(evento: MessageEvent): void {
  // Só aceita mensagens da janela do editor que contém este iframe.
  if (evento.source !== window.parent) return;
  if (!ehMensagemParaPlaytest(evento.data)) return;

  if (evento.data.tipo === 'carregar') {
    ultimaCarga = evento.data;
    rodar(evento.data);
  } else if (evento.data.tipo === 'reiniciar') {
    if (ultimaCarga) {
      log('info', 'Reiniciando o jogo...');
      rodar(ultimaCarga);
    } else {
      log('aviso', 'Nada para reiniciar: nenhum projeto foi carregado ainda.');
    }
  }
}

/** Repassa avisos e erros do console (inclusive os do Phaser) para o console do editor. */
function espelharConsole(): void {
  const avisoOriginal = console.warn.bind(console);
  const erroOriginal = console.error.bind(console);
  console.warn = (...args: unknown[]) => {
    avisoOriginal(...args);
    log('aviso', args.map(String).join(' '));
  };
  console.error = (...args: unknown[]) => {
    erroOriginal(...args);
    log('erro', args.map(String).join(' '));
  };
}

function iniciarPonte(): void {
  espelharConsole();

  window.addEventListener('message', aoReceberMensagem);
  window.addEventListener('error', (evento) => {
    log('erro', `${evento.message} (${evento.filename}:${evento.lineno})`);
  });
  window.addEventListener('unhandledrejection', (evento) => {
    log('erro', `Promessa rejeitada: ${String(evento.reason)}`);
  });

  window.setInterval(() => {
    if (jogoAtual) enviar({ tipo: 'fps', valor: Math.round(jogoAtual.fps()) });
  }, INTERVALO_FPS_MS);

  enviar({ tipo: 'pronto' });
}

iniciarPonte();

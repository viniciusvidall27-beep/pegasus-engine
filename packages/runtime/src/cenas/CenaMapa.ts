import Phaser from 'phaser';
import type { Mapa } from '@pegasus/schemas';
import { TILES_PROVISORIOS } from '@pegasus/schemas';
import { calcularDirecao, calcularVelocidade, centroDoTile, type Direcao } from '../movimento.js';
import {
  CHAVE_JOGADOR_PROVISORIO,
  CHAVE_TILESET_PROVISORIO,
  criarJogadorProvisorio,
  criarTilesetProvisorio,
} from '../texturas.js';

export const CHAVE_CENA_MAPA = 'cena-mapa';

/** Velocidade do jogador em pixels por segundo. */
const VELOCIDADE_JOGADOR = 80;
const TAMANHO_TILE = 16;

export interface DadosCenaMapa {
  mapa: Mapa;
}

interface Teclas {
  cima: Phaser.Input.Keyboard.Key[];
  baixo: Phaser.Input.Keyboard.Key[];
  esquerda: Phaser.Input.Keyboard.Key[];
  direita: Phaser.Input.Keyboard.Key[];
}

/**
 * Cena que mostra um mapa e deixa o jogador andar por ele, colidindo com os tiles marcados.
 */
export class CenaMapa extends Phaser.Scene {
  private mapa!: Mapa;
  private jogador!: Phaser.Physics.Arcade.Sprite;
  private teclas!: Teclas;
  private direcao: Direcao = 'baixo';

  constructor() {
    super(CHAVE_CENA_MAPA);
  }

  init(dados: DadosCenaMapa): void {
    this.mapa = dados.mapa;
    this.direcao = 'baixo';
  }

  create(): void {
    criarTilesetProvisorio(this);
    criarJogadorProvisorio(this);

    const camada = this.criarCamadaDoMapa();
    this.criarJogador();
    this.physics.add.collider(this.jogador, camada);
    this.configurarCamera();
    this.configurarTeclado();
  }

  override update(): void {
    const entrada = {
      cima: this.teclas.cima.some((t) => t.isDown),
      baixo: this.teclas.baixo.some((t) => t.isDown),
      esquerda: this.teclas.esquerda.some((t) => t.isDown),
      direita: this.teclas.direita.some((t) => t.isDown),
    };
    const vel = calcularVelocidade(entrada, VELOCIDADE_JOGADOR);
    this.jogador.setVelocity(vel.vx, vel.vy);

    const novaDirecao = calcularDirecao(vel, this.direcao);
    if (novaDirecao !== this.direcao) {
      this.direcao = novaDirecao;
      this.jogador.setFrame(novaDirecao);
    }
  }

  private criarCamadaDoMapa(): Phaser.Tilemaps.TilemapLayer {
    const { largura, altura, camadas } = this.mapa;

    // Converte a lista linear (y * largura + x) para linhas, que é o formato que o Phaser espera.
    const linhas: number[][] = [];
    for (let y = 0; y < altura; y++) {
      linhas.push(camadas.chao.slice(y * largura, (y + 1) * largura));
    }

    const tilemap = this.make.tilemap({
      data: linhas,
      tileWidth: TAMANHO_TILE,
      tileHeight: TAMANHO_TILE,
    });
    const tileset = tilemap.addTilesetImage(
      'provisorio',
      CHAVE_TILESET_PROVISORIO,
      TAMANHO_TILE,
      TAMANHO_TILE,
      0,
      0,
    );
    if (!tileset) throw new Error('Não foi possível carregar o tileset provisório');

    const camada = tilemap.createLayer(0, tileset, 0, 0);
    if (!(camada instanceof Phaser.Tilemaps.TilemapLayer)) {
      throw new Error('Não foi possível criar a camada do mapa');
    }

    this.avisarTilesDesconhecidos();

    // A colisão vem da camada "colisao" do JSON, não do tipo de tile.
    for (let y = 0; y < altura; y++) {
      for (let x = 0; x < largura; x++) {
        if (camadas.colisao[y * largura + x] === 1) {
          camada.getTileAt(x, y)?.setCollision(true, true, true, true, false);
        }
      }
    }
    camada.calculateFacesWithin(0, 0, largura, altura);

    this.physics.world.setBounds(0, 0, largura * TAMANHO_TILE, altura * TAMANHO_TILE);
    return camada;
  }

  private avisarTilesDesconhecidos(): void {
    const maiorIndice = TILES_PROVISORIOS.length - 1;
    const desconhecidos = new Set(this.mapa.camadas.chao.filter((t) => t > maiorIndice));
    if (desconhecidos.size > 0) {
      console.warn(
        `O mapa "${this.mapa.id}" usa tiles que não existem no tileset provisório: ${[...desconhecidos].join(', ')}`,
      );
    }
  }

  private criarJogador(): void {
    const x = centroDoTile(this.mapa.jogadorInicio.x, TAMANHO_TILE);
    const y = centroDoTile(this.mapa.jogadorInicio.y, TAMANHO_TILE);
    this.jogador = this.physics.add.sprite(x, y, CHAVE_JOGADOR_PROVISORIO, 'baixo');
    this.jogador.setCollideWorldBounds(true);

    // Caixa de colisão menor que o sprite, só na altura dos pés, como em RPGs top-down.
    const corpo = this.jogador.body as Phaser.Physics.Arcade.Body;
    corpo.setSize(10, 6);
    corpo.setOffset(3, 10);
  }

  private configurarCamera(): void {
    const camera = this.cameras.main;
    camera.setBounds(0, 0, this.mapa.largura * TAMANHO_TILE, this.mapa.altura * TAMANHO_TILE);
    camera.startFollow(this.jogador, true);
    camera.setRoundPixels(true);
  }

  private configurarTeclado(): void {
    const teclado = this.input.keyboard;
    if (!teclado) throw new Error('Teclado não disponível');
    const K = Phaser.Input.Keyboard.KeyCodes;
    const tecla = (codigo: number) => teclado.addKey(codigo);
    this.teclas = {
      cima: [tecla(K.UP), tecla(K.W)],
      baixo: [tecla(K.DOWN), tecla(K.S)],
      esquerda: [tecla(K.LEFT), tecla(K.A)],
      direita: [tecla(K.RIGHT), tecla(K.D)],
    };
  }
}

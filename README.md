<p align="center">
  <img src="docs/imagens/logo.png" alt="Logo da Pegasus Engine" width="180" />
</p>

<h1 align="center">Pegasus Engine</h1>

<p align="center">
  Engine 2D orientada a dados para criar jogos em pixel art 16x16, com foco em RPGs top-down.<br />
  Roda no seu computador, sem internet e sem custo de API.
</p>

---

## Sumário

- [O que é](#o-que-é)
- [Estado atual](#estado-atual)
- [Como usar (usuário)](#como-usar-usuário)
- [Como a engine funciona](#como-a-engine-funciona)
- [Formato dos arquivos de um jogo](#formato-dos-arquivos-de-um-jogo)
- [Para desenvolvedores](#para-desenvolvedores)
- [Padrões do projeto](#padrões-do-projeto)
- [Licença](#licença)

---

## O que é

A Pegasus Engine é um editor de jogos no estilo do VS Code. Você monta o jogo em editores visuais
(pixel art, mapas, entidades, eventos, diálogos e sons) e um **runtime** feito em
[Phaser](https://phaser.io) lê esses dados e roda o jogo.

- **Orientada a dados:** o jogo é um conjunto de arquivos JSON. Você não precisa programar.
- **Pixel art 16x16** com paleta fixa por projeto (padrão: Endesga 32).
- **Primeiro gênero:** RPG top-down, inspirado na jogabilidade dos RPGs 16-bit.
- **Tudo local:** o editor abre no navegador, mas tudo fica no seu computador.
- **Seguro:** o jogo de teste roda isolado. Ele não acessa o editor nem os seus arquivos.

## Estado atual

O projeto é construído em etapas. Este README descreve a engine **completa**; a tabela mostra o que já
funciona.

| Etapa                        | O que entrega                                   | Estado           |
| ---------------------------- | ----------------------------------------------- | ---------------- |
| 1. Base                      | Monorepo TypeScript, schemas, testes, lint      | ✅ Pronto        |
| 2. Runtime mínimo            | Jogador andando num mapa com colisão            | ✅ Pronto        |
| 3. Playtest                  | Jogo isolado no editor, FPS, reiniciar, console | ✅ Pronto        |
| 4. Armazenamento             | Criar, abrir e salvar projetos, snapshots       | ✅ Pronto        |
| 5. Editor de pixel + paletas | Desenhar sprites e animações 16x16              | ⏳ Próxima       |
| 6. Conversor de imagem       | Imagem qualquer → pixel art na paleta           | ⏳               |
| 7. Editor de mapa            | Pintar tiles, colisão, entidades, saídas        | ⏳               |
| 8. Entidades e componentes   | Vida, ataque, inimigos, baús, portas, conversa  | ⏳               |
| 9. Diálogos e eventos        | Caixa de diálogo, lore, eventos com flags       | ⏳               |
| 10. Sons                     | Gerador estilo sfxr e importação                | ⏳               |
| 11. Exportar                 | Jogo em ZIP que roda fora da engine             | ⏳               |
| 12. Executável               | Abrir a engine com dois cliques                 | ✅ Já disponível |

Enquanto os editores visuais não existem, os arquivos do projeto são editados como JSON dentro da
própria engine, com validação a cada salvamento.

## Como usar (usuário)

### 1. Abrir a engine

**Pelo executável (Windows):** dê dois cliques em `PegasusEngine.exe`. Uma janela preta (o servidor
local) abre e o navegador abre sozinho em `http://localhost:4317`.

- Não feche a janela preta enquanto estiver usando a engine. Para sair, feche essa janela.
- Na primeira vez, o Windows pode mostrar "O Windows protegeu o computador". Clique em
  **Mais informações → Executar assim mesmo**. Isso acontece porque o executável ainda não tem
  assinatura digital.

Os projetos ficam salvos em `C:\Users\<seu usuário>\PegasusEngine\Projetos`.

### 2. Criar um projeto

No painel **Explorador** (ícone de pasta, à esquerda), digite um nome e clique em **Criar**. Todo
projeto novo já vem com a **Vila Inicial**, um mapa pronto para testar.

### 3. Jogar (playtest)

A aba **▶ Playtest** roda o jogo. Clique dentro do jogo e use:

| Tecla            | Ação                              |
| ---------------- | --------------------------------- |
| Setas ou W A S D | Andar                             |
| Espaço / Z       | Atacar _(etapa 8)_                |
| Enter / X        | Conversar e interagir _(etapa 8)_ |

Botões do playtest:

- **Rodar:** carrega a versão salva mais recente dos arquivos.
- **Reiniciar:** começa o jogo do zero.
- **FPS:** quadros por segundo (o normal é 60).

### 4. Editar o jogo

| Ferramenta                      | Para que serve                                                      |
| ------------------------------- | ------------------------------------------------------------------- |
| Explorador                      | Projetos e arquivos do projeto aberto                               |
| Editor de pixel _(etapa 5)_     | Desenhar sprites e animações usando só as cores da paleta           |
| Conversor de imagem _(etapa 6)_ | Transformar qualquer imagem em pixel art 16x16                      |
| Editor de mapa _(etapa 7)_      | Pintar tiles em camadas, marcar colisão, colocar entidades e saídas |
| Entidades _(etapa 8)_           | Criar modelos (inimigo, NPC, baú) ligando componentes prontos       |
| Eventos _(etapa 9)_             | Montar "gatilho → ações" sem código                                 |
| Diálogos e lore _(etapa 9)_     | Escrever personagens, lugares e falas                               |
| Sons _(etapa 10)_               | Gerar efeitos 8-bit com um clique ou importar .wav/.ogg/.mp3        |

Hoje, para mudar algo, abra o arquivo no Explorador, edite o JSON e aperte **Ctrl+S**. Se houver erro,
o **Console** mostra o arquivo, o campo e o motivo, e nada é salvo. Se estiver tudo certo, o
playtest recarrega sozinho.

### 5. Desfazer com snapshots

Antes de cada salvamento, a versão anterior do arquivo é guardada automaticamente. No painel
**Snapshots** (ícone de relógio) você vê as versões e pode **Restaurar** qualquer uma. Restaurar
também gera um snapshot, então dá para voltar atrás. A engine guarda os 50 mais recentes.

### 6. Exportar o jogo _(etapa 11)_

O jogo será exportado como um ZIP com uma página `index.html`, o runtime e os dados. Ele roda em
qualquer navegador e pode ser publicado, por exemplo, no itch.io.

## Como a engine funciona

<p align="center">
  <img src="docs/imagens/arquitetura.svg" alt="Editor grava dados, servidor salva e valida, runtime lê os dados" width="720" />
</p>

- **Editor** (React + Tailwind): só cria e altera dados.
- **Servidor local** (Node + Fastify): salva no disco, valida cada arquivo com os schemas, guarda
  snapshots e serve o editor e o playtest. Só aceita conexões do próprio computador.
- **Runtime** (Phaser 4): só lê dados e roda o jogo. É o mesmo código no playtest e no jogo
  exportado.

### Entidades e componentes

Tudo no jogo é uma **entidade** com **componentes**. O runtime olha os componentes e sabe o que
fazer. Exemplo de componentes do pacote RPG top-down: `sprite`, `controle`, `colisor`, `vida`,
`ataque`, `ia_simples`, `conversa`, `bau`, `porta`, `som`.

### Pacotes de gênero

O gênero de um jogo é só o conjunto de componentes que ele usa. O `project.json` lista os pacotes
(`"pacotes": ["rpg-topdown"]`). O pacote **shooter top-down** (armas, projéteis, mira, ondas de
inimigos) está planejado para a Fase 2.

### Segurança

- O servidor escuta apenas em `127.0.0.1`.
- Requisições com `Host` diferente de `localhost` são recusadas (proteção contra _DNS rebinding_).
- Toda alteração exige o cabeçalho `x-pegasus: 1`, que outros sites não conseguem enviar.
- Ids de projeto e de mapa são validados, então ninguém acessa arquivos fora da pasta de projetos.
- O playtest roda num `iframe` com `sandbox="allow-scripts"`: sem acesso ao editor, à API ou ao disco.
- Os arquivos são gravados de forma atômica (arquivo temporário + renomear) para não corromper.

## Formato dos arquivos de um jogo

```text
Projetos/vila-inicial/
  project.json          configurações do jogo
  mapas/
    vila.json           um arquivo por mapa
  snapshots/            versões anteriores, guardadas automaticamente
```

### `project.json`

```json
{
  "id": "vila-inicial",
  "nome": "Vila Inicial",
  "versaoSchema": 1,
  "pacotes": ["rpg-topdown"],
  "tamanhoTile": 16,
  "paleta": "endesga32",
  "resolucao": { "largura": 256, "altura": 224, "escala": 3 },
  "mapaInicial": "vila"
}
```

| Campo         | Significado                                                              |
| ------------- | ------------------------------------------------------------------------ |
| `id`          | Nome da pasta. Só letras minúsculas, números, `-` e `_`. Não pode mudar. |
| `paleta`      | `endesga32`, `pico8` ou `gameboy`                                        |
| `resolucao`   | Tamanho da tela do jogo em pixels. `escala` é o zoom máximo.             |
| `mapaInicial` | Id do mapa onde o jogo começa                                            |

### `mapas/<id>.json`

As camadas são listas com um valor por tile, linha por linha (índice = `y * largura + x`). No
arquivo, cada linha da lista corresponde a uma linha do mapa, então dá para "ver" o mapa no texto.

| Campo               | Significado                                       |
| ------------------- | ------------------------------------------------- |
| `largura`, `altura` | Tamanho em tiles (máximo 256)                     |
| `camadas.chao`      | Índice do tile em cada posição                    |
| `camadas.colisao`   | `1` bloqueia a passagem, `0` é livre              |
| `jogadorInicio`     | Tile onde o jogador começa (não pode ter colisão) |

Tiles do tileset provisório (usado até existir o editor de pixel):

| Índice | Tile         | Índice | Tile            |
| ------ | ------------ | ------ | --------------- |
| 0      | Grama        | 4      | Pedra           |
| 1      | Grama escura | 5      | Piso de madeira |
| 2      | Terra        | 6      | Árvore          |
| 3      | Água         |        |                 |

## Para desenvolvedores

### Requisitos

- [Node.js](https://nodejs.org) 20 ou mais novo (recomendado: 22 LTS)
- Windows, macOS ou Linux

### Comandos

Rode na pasta raiz do projeto:

| Comando             | O que faz                                                                                 |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `npm install`       | Instala as dependências (uma vez)                                                         |
| `npm run dev`       | Modo desenvolvimento: servidor + editor com recarga automática em `http://localhost:5173` |
| `npm run iniciar`   | Gera o build e abre a versão de produção em `http://localhost:4317`                       |
| `npm test`          | Roda os testes (Vitest)                                                                   |
| `npm run verificar` | Tipos + lint + formatação + testes. Rode antes de cada commit.                            |
| `npm run format`    | Formata o código com Prettier                                                             |
| `npm run gerar:exe` | Gera `saida/PegasusEngine.exe` (Windows, com Node embutido)                               |

### Variáveis de ambiente (opcionais)

| Variável                  | Padrão                     | Para que serve                               |
| ------------------------- | -------------------------- | -------------------------------------------- |
| `PEGASUS_PORTA`           | `4317`                     | Porta do servidor local                      |
| `PEGASUS_PROJETOS`        | `~/PegasusEngine/Projetos` | Pasta onde os projetos são salvos            |
| `PEGASUS_ABRIR_NAVEGADOR` | `1`                        | `0` impede o executável de abrir o navegador |

### Estrutura do código

```text
pegasus-engine/
  apps/
    editor/        interface React (estilo VS Code)
    servidor/      servidor local Fastify: API, armazenamento, snapshots
  packages/
    schemas/       tipos e schemas Zod compartilhados, paletas, modelos de projeto
    runtime/       runtime Phaser + ponte do playtest
  scripts/         geração do executável e cópia dos arquivos públicos
  docs/            imagens e documentação
```

### API do servidor local

| Método | Rota                                          | O que faz                                       |
| ------ | --------------------------------------------- | ----------------------------------------------- |
| GET    | `/api/projetos`                               | Lista os projetos                               |
| POST   | `/api/projetos`                               | Cria um projeto (`{ "nome": "..." }`)           |
| GET    | `/api/projetos/:id`                           | Abre o projeto com todos os mapas               |
| PUT    | `/api/projetos/:id`                           | Salva o `project.json` (`{ "projeto": {...} }`) |
| PUT    | `/api/projetos/:id/mapas/:mapa`               | Salva um mapa (`{ "mapa": {...} }`)             |
| GET    | `/api/projetos/:id/snapshots`                 | Lista os snapshots                              |
| POST   | `/api/projetos/:id/snapshots/:snap/restaurar` | Restaura um snapshot                            |

Erros de validação voltam com status `422` e a lista `erros: [{ campo, mensagem }]`.

## Padrões do projeto

- **TypeScript estrito** em todo o código (`strict`, `noUncheckedIndexedAccess`).
- **Código, nomes e comentários em português**, comentando só o que não é óbvio.
- **Uma fonte de verdade para os dados:** todo formato de arquivo tem um schema Zod em
  `packages/schemas`, usado pelo editor, pelo servidor e pelo runtime.
- **Lógica separada da tela:** regras (movimento, validação, armazenamento) ficam fora dos
  componentes e do Phaser, para poderem ser testadas.
- **Testes** para toda regra nova (`packages/*/test` e `apps/*/test`).
- **Nada de segredo no código** e nenhuma chamada para fora do computador.
- **Commits pequenos** com mensagens no formato `tipo: descrição`, por exemplo
  `feat: editor de pixel`, `fix: colisão na borda do mapa`, `docs: atualiza README`.
- Antes de cada commit: `npm run verificar`.

## Licença

Copyright © 2026 Vinicius Duda Vidal.

Distribuído sob a [PolyForm Noncommercial License 1.0.0](LICENSE.md). Você pode ver, estudar e usar o
código para fins não comerciais. **O uso comercial não é permitido sem autorização do autor.**
Os jogos criados com a Pegasus Engine pertencem a quem os criou.

A paleta Endesga 32 foi criada por ENDESGA. O Phaser, o React e o Fastify são distribuídos sob a
licença MIT.

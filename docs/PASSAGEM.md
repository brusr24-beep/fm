# Passagem de sessão: slot das pipocas

Lê isto primeiro. Resume tudo o que foi decidido e feito até 3 de dezembro de 2026,
e o que falta fazer. As regras de arte estão em `CLAUDE.md` (lidas automaticamente).

## O projeto

- Slot "pop" com tema de **pipocas / cinema de série B dos anos 50**, para submeter
  na **Stake Engine** (stake-engine.com).
- Mecânicas inspiradas no **Shippy D Pop** da AvatarUX (estudo completo em
  `docs/ESTUDO-SHIPPY-D-POP.md`). As mudanças por razões legais e de originalidade
  decidem-se mais tarde (o "PopWins" é marca da AvatarUX; ver o fim do estudo).
- A arte vai ser gerada pelo **Codex**, seguindo `docs/ESTILO-ARTE.md`, e passa sempre
  por `tools/acabamento.py` (serigrafia de 6 tintas, meio-tom, desalinhamento, papel).
- A **matemática fica para o fim**, feita com o SDK de matemática da Stake. Até lá o
  frontend usa books simulados.
- Os projetos antigos (protótipo Candy Riot e o plano da slot "Andre") foram
  abandonados. O repositório é **público**: nunca pôr lá fotos pessoais.

## Regras que o utilizador pediu (todas as slots)

Estão no `CLAUDE.md`. Em resumo:
- Nada com cara de IA ou de código: sem raios atrás dos ganhos, glows, lens flares,
  gradientes CSS, partículas de brilhinhos, bounces genéricos.
- Nenhum texto explicativo no ecrã de jogo ("carrega em girar", tutoriais). Regras só
  no menu ⓘ.
- Sem emojis, ícones de bibliotecas, fontes do sistema, UI plana vetorial.
- Arte toda pintada; efeitos (explosões, fumo) como sprite sheets pintadas frame a
  frame. O código só mexe câmara, escala, posição e timing.
- A Stake aceita arte de IA; o importante é não ter os traços típicos dos modelos.
  Retoque humano opcional.

## Mecânicas (como estão implementadas)

- 5 rolos. Altura 3 a 6 no jogo base, 6 a 9 nas rodadas grátis. A grelha cresce
  **para cima**.
- Vias = produto das alturas × 2 (paga nos dois sentidos; 5 iguais só paga uma vez).
- Cada símbolo vencedor rebenta; por cada um entram 2 símbolos novos **por cima** do
  rolo, até à altura máxima.
- **Letreiro**: 3 casas por cima dos rolos 2, 3 e 4. Recompensas: multiplicador
  (×2/×3 base; até ×10 no bónus), split (o símbolo conta 2/3/5/10 vezes), expand
  (o símbolo vencedor enche o rolo), sync (copia o rolo para o lado).
- **Bónus**: entra quando os 5 rolos chegam a 6. 6 rodadas, grelha a 9 linhas. Cada
  rodada começa na altura do rolo mais baixo da anterior. +2 rodadas quando os 5
  chegam a 9.
- Compras planeadas: BONUS 125x, WHEEL 125x (roleta da bilheteira), BONUS_MAX 500x
  (12 rodadas). Ganho máximo 50 000x. RTP alvo ~96%.
- Paytable (× aposta por via): altos 0,5/1/1,5; médios 0,3/0,6/1; baixos 0,2/0,3/0,6.
- Contrato completo de eventos: `docs/BOOK-EVENTS.md`.

## Código

Monorepo do **web-sdk oficial da Stake** (Svelte 5, PixiJS 8, pnpm, turbo).
A app do jogo é `apps/popcorn` (nasceu da app de exemplo `cluster`).

| Ficheiro | O que é |
|---|---|
| `apps/popcorn/src/game/pop.ts` | Regras puras: tipos, vias, avaliação de ganhos, paytable |
| `apps/popcorn/src/game/mock/simulate.ts` | Gerador de books de teste (pesos inventados) |
| `apps/popcorn/src/game/mock/mockRgs.ts` | Servidor falso no browser, só na build de demo |
| `apps/popcorn/src/game/typesBookEvent.ts` | Tipos dos eventos do book |
| `apps/popcorn/src/game/bookEventHandlerMap.ts` | Liga cada evento às animações |
| `apps/popcorn/src/game/stateGame.svelte.ts` | Estado da grelha (células, alturas, escala) |
| `apps/popcorn/src/game/constants.ts` | Tamanhos, tintas, timings e `SYMBOL_ART` (mapa símbolo → imagem) |
| `apps/popcorn/src/components/PopBoard.svelte` | A grelha e as animações (girar, ganhar, rebentar, expand, sync) |
| `apps/popcorn/src/components/Marquee.svelte` | O letreiro |
| `apps/popcorn/src/components/WaysCounter.svelte` | Contador de vias |
| `apps/popcorn/src/stories/ModeBook.stories.svelte` | Stories `BOOKS/mock` (11 cenários) |

**Arte provisória**: a do exemplo da Stake (tema de mina), fora do git. Os
retângulos marcados `placeholder` no código dão lugar à arte pintada. Para trocar os
símbolos muda-se só `SYMBOL_ART` em `constants.ts`.

## Como correr (no PC precisas de Node 22 e pnpm)

```bash
pnpm install
./tools/sample-assets.sh          # copia a arte de exemplo (precisa de git e bash)
cd apps/popcorn
pnpm storybook                    # http://localhost:6001 → BOOKS/mock
VITE_DEMO=1 pnpm build            # build de demo jogável sem a Stake (pasta build/)
```

No Windows, o `sample-assets.sh` precisa de Git Bash ou WSL. Em alternativa: clonar
`https://github.com/StakeEngine/web-sdk` (commit `1843d60`) e copiar
`apps/cluster/static/assets` para `apps/popcorn/static/assets`.

Notas:
- O `vite build` acaba mas o processo às vezes fica pendurado; se `build/` já
  existir, pode-se parar.
- Não há `svelte-check` no repo; `npx svelte-check@4 --workspace apps/popcorn`
  funciona (os erros em `static/assets`, `stories` e `messagesMap` vêm do SDK).
- Demo publicada (privada): https://claude.ai/artifact/3sqw2wqomv6AfSCLzVKc5e

## Git

- Repositório `brusr24-beep/fm`, branch `claude/eager-brahmagupta-72m0o4`.
- Uma pasta descarregada em ZIP não está ligada ao git. Para continuar a enviar para
  o GitHub: instalar o git (`winget install --id Git.Git -e`) e fazer `git clone`.

## Problemas conhecidos

- O ecrã de entrada no bónus e o de fim são do exemplo da Stake: têm raios de luz e
  "PRESS ANYWHERE TO CONTINUE", proibidos pelas nossas regras. Substituir.
- O menu "Buy Bonus" ainda é o do SDK (modos e preços de exemplo); não foi testado.
- O letreiro fica estreito nas rodadas grátis (grelha a 9 linhas é desenhada mais
  pequena); com ícones pintados lê-se melhor.
- O simulador dá ganhos irrealistas (bónus ~1 em 70, médias altas). É só para
  animações.
- A fonte dos botões do SDK vem do Typekit; tem de ser trocada por uma fonte com
  licença comercial, tratada no estilo do jogo.

## Próximos passos (por ordem)

1. **Menu de compra** próprio: BONUS 125x, WHEEL 125x, BONUS_MAX 500x.
2. **Roleta da bilheteira** (gamble 6 → 9 → 12, casa dourada 12/18). Por agora só
   como modo de compra `WHEEL`; ver "Por decidir" em `docs/BOOK-EVENTS.md`
   (escolha a meio da ronda precisa de RGS com estado).
3. **Escalões de ganho** e ecrãs de bónus nossos (entrada, contador, fim), sem raios
   nem texto explicativo; transições de filme antigo (riscos, contagem 3-2-1, cortina).
4. **Prompts do Codex** para os símbolos (4 altos, 3 médios, 6 baixos), fundos
   (base e bónus), letreiro, molduras, logótipo e sprite sheets de efeitos
   (pipoca a rebentar, fumo, faíscas), seguindo `docs/ESTILO-ARTE.md`.
5. Passar a arte pelo `tools/acabamento.py` e ligar ao jogo (`SYMBOL_ART`, `assets.ts`).
6. Sons (o utilizador disse que ia mandar alguns).
7. Matemática com o SDK da Stake: gerar os books reais com o formato de
   `docs/BOOK-EVENTS.md` e afinar para RTP ~96%.
8. Decidir a mudança à mecânica pop por causa da marca PopWins da AvatarUX.

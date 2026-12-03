# Contrato de eventos (book events): slot das pipocas

Cada jogada devolvida pelo servidor da Stake (RGS) é um **book**: uma lista de
eventos pela ordem em que o jogo os mostra. A matemática gera estes eventos e o
frontend (`apps/popcorn`) reprodu-los com animações.

## Grelha

- 5 rolos. Cada rolo tem a sua altura: 3 a 6 no jogo base, 6 a 9 nas rodadas grátis.
- `board[reel][row]`, com a linha 0 **em cima**. A grelha cresce para cima, por
  isso os símbolos novos entram no início de cada rolo.
- Vias = produto das alturas × 2 (paga nos dois sentidos).

```ts
type Symbol = {
  name: 'H1'|'H2'|'H3'|'H4'|'M1'|'M2'|'M3'|'L1'|'L2'|'L3'|'L4'|'L5'|'L6';
  split?: number;   // o símbolo conta como N iguais (recompensa do letreiro)
};
type Position = { reel: number; row: number };
```

## Letreiro (fila de recompensas por cima dos rolos 2, 3 e 4)

```ts
type MarqueeReward =
  | null
  | { kind: 'mult'; value: 2 | 3 | 5 | 10 }
  | { kind: 'split'; value: 2 | 3 | 5 | 10 }
  | { kind: 'expand' }
  | { kind: 'sync'; direction: 'left' | 'right' | 'both' };
```

## Eventos

| Evento | Dados | O que o jogo mostra |
|---|---|---|
| `reveal` | `board`, `marquee: MarqueeReward[3]`, `gameType: 'basegame'\|'freegame'` | Rolos a girar e parar; o letreiro acende as recompensas |
| `marqueeApply` | `board` (já com os rolos sincronizados), `syncedReels: number[]`, `splits: (Position & { value })[]` | Os rolos sincronizados mostram-se iguais e os símbolos divididos ganham o contador (×5) |
| `winInfo` | `wins: { symbol, direction: 'ltr'\|'rtl', length, ways, mult, win, positions }[]`, `totalWin` | Os símbolos vencedores destacam-se e aparece o valor do ganho |
| `expand` | `reel`, `symbol` | O símbolo vencedor por baixo do "expand" ocupa o rolo inteiro |
| `pop` | `positions: Position[]`, `newSymbols: Symbol[][]` (por rolo, os que entram em cima), `heights: number[]` | Cada grão vencedor estoura e vira pipocas; os rolos crescem; o contador de vias sobe |
| `reelMaxed` | `reel` | O rolo chegou ao máximo e o topo fica marcado |
| `updateTumbleWin` | `amount` | Contador do ganho da sequência |
| `freeSpinTrigger` | `totalFs` | Os 5 rolos estão no máximo: entrada no bónus |
| `freeSpinStart` | `heights: number[]` | Os rolos começam na altura indicada (6, ou a do rolo mais baixo da rodada anterior) |
| `updateFreeSpin` | `amount`, `total` | Contador de rodadas |
| `freeSpinRetrigger` | `extra`, `totalFs` | +2 rodadas quando os 5 rolos chegam a 9 |
| `freeSpinEnd` | `amount`, `winLevel` | Ecrã final do bónus |
| `setWin` | `amount`, `winLevel` | Apresentação do ganho por escalões |
| `setTotalWin` | `amount` | Total da ronda |
| `finalWin` | `amount` | Fim da ronda |

## Books de teste

Até haver matemática, `apps/popcorn/src/game/mock/simulate.ts` gera books que
seguem estas regras (com pesos inventados). As stories `BOOKS/mock` do Storybook
usam-nos.

## Sequência típica (jogo base com ganho)

```
reveal → marqueeApply → winInfo → pop → winInfo → pop → updateTumbleWin
       → (se os 5 rolos chegarem a 6) freeSpinTrigger → ...rodadas...
       → setWin → setTotalWin → finalWin
```

## Modos de aposta

| Modo | Custo | Conteúdo |
|---|---|---|
| `BASE` | 1x | Jogo normal |
| `BONUS` | 125x | 6 rodadas grátis |
| `WHEEL` | 125x | Roleta da bilheteira e depois as rodadas que saírem (0 a 18) |
| `BONUS_MAX` | 500x | 12 rodadas com o letreiro sempre cheio |

## Por decidir

- **Roleta depois de um bónus natural.** No Shippy D Pop o jogador escolhe se
  arrisca. Uma escolha a meio da ronda obriga a um segundo pedido ao servidor
  ("stateful"). É preciso confirmar se o RGS da Stake o permite para slots. Até
  lá, a roleta existe só como modo de compra (`WHEEL`), em que a escolha é feita
  antes da ronda.

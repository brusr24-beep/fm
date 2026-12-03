# Estilo de arte: slot das pipocas

## A escolha: cartaz de cinema de série B dos anos 50 e 60, pintado a guache e impresso em serigrafia

Porquê este estilo:

- **Encaixa no tema.** Cinemas antigos, filmes de monstros, de terror e de ficção
  científica de série B: os cartazes desses filmes são o mundo do jogo.
- **Esconde os sinais de IA.** O aspeto típico de IA é o brilho liso e plástico,
  os gradientes perfeitos, o excesso de detalhe e o "glow" por todo o lado. Um
  estilo de impressão antiga é o oposto: poucas tintas, manchas chapadas, grão,
  cores ligeiramente desalinhadas e papel gasto. Tudo isto fica intencional e
  feito à mão.
- **É consistente.** Com a paleta fechada e o mesmo acabamento em todas as
  imagens, os símbolos, fundos e UI parecem todos da mesma mão.
- **É raro nas slots.** Destaca-se no lobby da Stake.

## Regras visuais

**Pintura**
- Guache e tinta: pinceladas visíveis, manchas chapadas, sombras duras em 2 ou 3
  tons, sem esbatidos suaves.
- Traço de contorno a pincel, irregular, mais grosso por baixo das formas.
- Pouco detalhe, formas grandes e legíveis. Nada de microdetalhe.

**Impressão**
- **Paleta fechada de 6 tintas**, iguais em todo o jogo:

| Tinta | Hex | Uso |
|---|---|---|
| Vermelho cinema | `#c8322b` | Cortinas, letreiro, perigo |
| Amarelo pipoca | `#f2c14e` | Pipocas, luzes, ganhos |
| Creme papel | `#efe3c8` | Fundo de papel, brancos |
| Azul meia-noite | `#1f3a5f` | Noite, sombras, bónus |
| Verde ácido | `#7fb069` | Monstros, ficção científica |
| Preto tinta | `#1c1714` | Contornos, sombras |

- Textura de papel e grão por cima de tudo.
- Pontos de meio-tom (halftone) nas sombras e nos degradês.
- Desalinhamento ligeiro das cores (1 a 3 px), como numa impressão barata.

**Luz:** sem lens flares, sem raios, sem glow. A luz é pintada: um holofote é um
cone de cor chapada, não um brilho.

**Texto:** nunca gerado pela IA. O logótipo e os títulos são feitos com fontes
reais de cartaz retro (licença comercial) e depois tratados com a mesma textura.

## Prompt base para o Codex

Juntar sempre ao início de cada prompt de imagem:

```
Vintage 1950s B-movie cinema poster illustration, hand-painted in gouache and
printed as a cheap screen print. Flat areas of colour with visible brush strokes,
hard 2-3 tone shading, thick uneven brush outlines. Limited palette ONLY:
cinema red #c8322b, popcorn yellow #f2c14e, paper cream #efe3c8, midnight blue
#1f3a5f, acid green #7fb069, ink black #1c1714. Halftone dots in the shadows,
slight colour misregistration, worn paper grain.
Bold simple shapes that read at small size, minimal fine detail.
NO glossy 3D, NO smooth airbrush gradients, NO glow, NO lens flare, NO light
rays, NO text or letters, NO watermark, NO signature.
```

## Acabamento obrigatório (depois do Codex)

Todas as imagens passam por um script de acabamento antes de entrar no jogo:

1. Reduzir as cores à paleta das 6 tintas.
2. Aplicar o mesmo grão de papel e meio-tom.
3. Desalinhar ligeiramente as tintas.
4. Exportar nos tamanhos finais.

Assim, mesmo que o Codex gere imagens um pouco diferentes entre si, o resultado
final fica uniforme e com aspeto impresso. O script vai para `tools/acabamento.py`.

## Verificação antes de aceitar

- Mãos com 5 dedos e bem desenhadas.
- Olhos alinhados e expressão clara.
- Sem letras ou números falsos escondidos na imagem.
- Bordas limpas, sem partes "derretidas".
- Sem detalhe confuso no fundo.
- Legível a 100 px.
- Respeita a paleta (depois do acabamento).

## Efeitos

- Pipocas a estourar, fumo, faíscas de projetor e confetes: **sprite sheets
  pintadas frame a frame** (8 a 12 frames), no mesmo estilo.
- O código só controla câmara (zoom, tremor), posições e timing.
- Transições de ecrã como num filme antigo: riscos de película, salto de
  fotograma, contagem decrescente de bobina (3, 2, 1), cortina a abrir.

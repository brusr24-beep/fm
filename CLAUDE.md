# Regras do projeto (todas as slots)

Os jogos são para submeter à Stake. Têm de parecer feitos por um estúdio, com arte
pintada. A Stake aceita arte feita com IA; o que não pode haver são os traços
típicos dos modelos de imagem (o "look" ChatGPT, Midjourney, Leonardo...). Os
revisores da Stake e os jogadores não podem olhar para o jogo e pensar "isto foi
feito por IA" ou "isto é código".

## Proibido no jogo

- **Efeitos com cara de código ou de IA:** raios de luz atrás dos ganhos
  (sunburst), brilhos genéricos, lens flares, gradientes CSS, partículas
  procedurais de brilhinhos, sombras e glows por defeito, bounces de tween
  genéricos.
- **Texto explicativo no ecrã de jogo:** nada de "carrega em girar", "como
  funciona", legendas a explicar o que aconteceu, tutoriais. As regras vivem só
  no menu ⓘ.
- **Emojis, ícones de bibliotecas, fontes por defeito do sistema, UI plana
  vetorial.**
- **Texto gerado por IA dentro de imagens.** Todo o lettering é feito com fontes
  reais (com licença para uso comercial) e tratado à mão.

## Obrigatório

- **Toda a arte é pintada**: símbolos, fundos, UI, botões e efeitos. As artes são
  geradas pelo Codex seguindo `docs/ESTILO-ARTE.md` e passam sempre pelo
  acabamento (paleta fechada, grão, textura de papel) antes de entrarem no jogo.
- **Efeitos (FX) desenhados frame a frame** como sprite sheets pintadas (explosões,
  fumo, estalos), não gerados por código. O código só mexe câmara, escala, posição
  e timing.
- **Antes de aceitar uma arte**, verificar: mãos e dedos, olhos, simetria estranha,
  texto deformado, bordas derretidas, detalhe "papa" no fundo, brilho plástico.
  Se tiver algum destes sinais, refaz-se.
- **Retoque humano é opcional.** Se um asset principal (logótipo, símbolos altos,
  ecrãs de bónus) continuar com cara de IA depois do acabamento e de várias
  tentativas, vale a pena um retoque por um ilustrador.

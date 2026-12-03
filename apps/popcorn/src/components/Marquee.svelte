<script lang="ts" module>
	import type { MarqueeReward } from '../game/pop';

	export type EmitterEventMarquee =
		| { type: 'marqueeShow'; rewards: MarqueeReward[] }
		| { type: 'marqueeClear' };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';

	import { Container, Rectangle } from 'pixi-svelte';
	import { ResponsiveBitmapText } from 'components-pixi';

	import { getContext } from '../game/context';
	import { BOARD_SIZES, INK, SYMBOL_SIZE } from '../game/constants';
	import { MARQUEE_REELS, REELS } from '../game/pop';

	const context = getContext();
	const { stateGame, stateGameDerived } = context;
	const S = SYMBOL_SIZE;

	// one tween per cell, so rewards light up one after the other
	const lit = MARQUEE_REELS.map(() => new Tween(0));

	const label = (reward: MarqueeReward) => {
		if (!reward) return '';
		switch (reward.kind) {
			case 'mult':
				return `×${reward.value}`;
			case 'split':
				return `SPLIT ×${reward.value}`;
			case 'expand':
				return 'EXPAND';
			case 'sync':
				return { left: 'SYNC L', right: 'SYNC R', both: 'SYNC LR' }[reward.direction];
		}
	};

	context.eventEmitter.subscribeOnMount({
		marqueeShow: async ({ rewards }) => {
			stateGame.marquee = rewards;
			const speed = stateGameDerived.speed();
			await Promise.all(
				lit.map((tween, cell) =>
					tween.set(rewards[cell] ? 1 : 0, {
						delay: (cell * 120) / speed,
						duration: 160 / speed,
						easing: cubicOut,
					}),
				),
			);
		},
		marqueeClear: () => {
			stateGame.marquee = [null, null, null];
			lit.forEach((tween) => tween.set(0, { duration: 0 }));
		},
	});

	const layout = $derived(stateGameDerived.boardLayout());
	const scale = $derived(stateGame.boardScale.current);
	const cellX = (reel: number) => layout.x + (reel + 0.5 - REELS / 2) * S * scale;
	const y = $derived(layout.y - BOARD_SIZES.height / 2 - S * 0.62);
</script>

{#each MARQUEE_REELS as reel, cell (cell)}
	{@const reward = stateGame.marquee[cell]}
	<Container x={cellX(reel)} {y}>
		<!-- placeholder: painted cinema marquee box with bulbs -->
		<Rectangle
			anchor={0.5}
			width={S * scale * 0.96}
			height={S * 0.7}
			backgroundColor={INK.black}
			borderColor={INK.yellow}
			borderWidth={3}
		/>
		{#if reward}
			<Container alpha={lit[cell].current}>
				<Rectangle
					anchor={0.5}
					width={S * scale * 0.86}
					height={S * 0.58}
					backgroundColor={INK.red}
				/>
				<ResponsiveBitmapText
					anchor={0.5}
					text={label(reward)}
					maxWidth={S * scale * 0.8}
					style={{ fontFamily: 'gold', fontSize: S * 0.32 }}
				/>
			</Container>
		{/if}
	</Container>
{/each}

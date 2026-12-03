<script lang="ts">
	import { Container, Sprite } from 'pixi-svelte';
	import { ResponsiveBitmapText } from 'components-pixi';

	import type { Cell } from '../game/stateGame.svelte';
	import { reelX } from '../game/stateGame.svelte';
	import { SYMBOL_ART, SYMBOL_SIZE } from '../game/constants';

	type Props = { reel: number; cell: Cell; dimmed: boolean };

	const props: Props = $props();
	const art = $derived(SYMBOL_ART[props.cell.symbol.name]);
	const size = $derived(SYMBOL_SIZE * 0.92 * art.size);
</script>

<Container
	x={reelX(props.reel)}
	y={props.cell.y.current}
	scale={props.cell.scale.current}
	alpha={props.cell.alpha.current * (props.dimmed ? 0.35 : 1)}
>
	<Sprite key={art.key} anchor={0.5} width={size} height={size} />

	{#if props.cell.symbol.split}
		<!-- placeholder: the split counter will be a painted ticket stub -->
		<ResponsiveBitmapText
			x={SYMBOL_SIZE * 0.28}
			y={SYMBOL_SIZE * 0.3}
			anchor={0.5}
			text={`×${props.cell.symbol.split}`}
			maxWidth={SYMBOL_SIZE * 0.6}
			style={{ fontFamily: 'gold', fontSize: SYMBOL_SIZE * 0.34 }}
		/>
	{/if}
</Container>

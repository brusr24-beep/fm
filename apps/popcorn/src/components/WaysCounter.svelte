<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';

	import { Container, Rectangle } from 'pixi-svelte';
	import { ResponsiveBitmapText } from 'components-pixi';

	import { getContext } from '../game/context';
	import { BOARD_SIZES, INK, SYMBOL_SIZE } from '../game/constants';

	const context = getContext();
	const { stateGameDerived } = context;
	const S = SYMBOL_SIZE;

	// counts up (or down) to the ways on screen whenever the reels change height
	const shown = new Tween(stateGameDerived.ways(), { duration: 400, easing: cubicOut });
	$effect(() => {
		shown.set(stateGameDerived.ways());
	});

	const layout = $derived(stateGameDerived.boardLayout());
	const portrait = $derived(context.stateLayoutDerived.layoutType() === 'portrait');
	const position = $derived(
		portrait
			? { x: layout.x, y: layout.y - BOARD_SIZES.height / 2 - S * 1.6 }
			: { x: layout.x - BOARD_SIZES.width / 2 - S * 1.5, y: layout.y - S * 0.5 },
	);
</script>

<Container {...position}>
	<!-- placeholder: painted ticket / film-reel badge -->
	<Rectangle
		anchor={0.5}
		width={S * 2.3}
		height={S * 1.1}
		backgroundColor={INK.black}
		borderColor={INK.yellow}
		borderWidth={3}
	/>
	<ResponsiveBitmapText
		anchor={0.5}
		text={Math.round(shown.current).toLocaleString('en-US')}
		maxWidth={S * 2}
		style={{ fontFamily: 'gold', fontSize: S * 0.6 }}
	/>
</Container>

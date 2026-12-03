<script lang="ts">
	import type { Snippet } from 'svelte';

	import { Sprite, type Sizes } from 'pixi-svelte';

	import { SYMBOL_SIZE } from '../game/constants';

	type Props = {
		children: Snippet<[{ frameSizes: Sizes }]>;
	};

	const props: Props = $props();
	const PANEL_KEY = 'Frame_Tumble.png';
	const PANEL_RATIO = 1442 / 374;
	const PANEL_HEIGHT = SYMBOL_SIZE * 0.6;
	const PANEL_SIZES = {
		width: PANEL_HEIGHT * PANEL_RATIO,
		height: PANEL_HEIGHT,
	};
</script>

<Sprite anchor={0.5} key={PANEL_KEY} {...PANEL_SIZES} />

{@render props.children({ frameSizes: PANEL_SIZES })}

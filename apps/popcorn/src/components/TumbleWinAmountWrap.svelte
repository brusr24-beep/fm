<script lang="ts">
	import type { Snippet } from 'svelte';

	import { Container } from 'pixi-svelte';
	import { FadeContainer } from 'components-pixi';

	import { getContext } from '../game/context';
	import { SYMBOL_SIZE } from '../game/constants';
	import BoardContainer from './BoardContainer.svelte';

	type Props = {
		show: boolean;
		children: Snippet;
	};

	const props: Props = $props();
	const context = getContext();

	// right of the board, mirroring the ways counter; under the board in portrait
	const desktopPosition = $derived({
		x: context.stateGameDerived.boardLayout().width + SYMBOL_SIZE * 1.95,
		y: context.stateGameDerived.boardLayout().height * 0.5 - SYMBOL_SIZE * 0.5,
	});

	const portraitPosition = $derived({
		x: context.stateGameDerived.boardLayout().width * 0.5,
		y: context.stateGameDerived.boardLayout().height + SYMBOL_SIZE * 0.8,
	});

	const position = $derived(
		context.stateLayoutDerived.isStacked() ? portraitPosition : desktopPosition,
	);

	const scale = $derived(context.stateLayoutDerived.isStacked() ? 1.28 : 1);
</script>

<FadeContainer show={props.show}>
	<BoardContainer>
		<Container {...position} {scale}>
			{@render props.children()}
		</Container>
	</BoardContainer>
</FadeContainer>

<script lang="ts" module>
	import type { PopSymbol, Position } from '../game/pop';

	export type EmitterEventPopBoard =
		| { type: 'popBoardSpin'; board: PopSymbol[][] }
		| { type: 'popBoardReplaceReels'; board: PopSymbol[][]; reels: number[] }
		| { type: 'popBoardSplits'; splits: (Position & { value: number })[] }
		| { type: 'popBoardWin'; positions: Position[] }
		| { type: 'popBoardWinClear' }
		| { type: 'popBoardExpand'; reel: number; symbol: PopSymbol }
		| { type: 'popBoardPop'; positions: Position[]; newSymbols: PopSymbol[][] }
		| { type: 'popBoardReset'; heights: number[] };
</script>

<script lang="ts">
	import { cubicOut, quadIn } from 'svelte/easing';

	import { Container, Rectangle } from 'pixi-svelte';
	import { waitForTimeout } from 'utils-shared/wait';

	import PopCell from './PopCell.svelte';
	import { getContext } from '../game/context';
	import { createCell, rowY, type Cell } from '../game/stateGame.svelte';
	import { INK, SYMBOL_SIZE, TIMING } from '../game/constants';
	import { REELS } from '../game/pop';

	const context = getContext();
	const { stateGame, stateGameDerived } = context;

	let winActive = $state(false);

	const S = SYMBOL_SIZE;
	const maxHeight = $derived(stateGameDerived.maxHeight());
	const layout = $derived(stateGameDerived.boardLayout());
	const t = (ms: number) => ms / stateGameDerived.speed();

	const targetY = (row: number, height: number) => rowY({ row, height, maxHeight });

	/** Swaps a cell's symbol behind a quick fade (placeholder for a painted flip sheet). */
	const swapSymbol = async (cell: Cell, symbol: PopSymbol) => {
		await cell.alpha.set(0, { duration: t(TIMING.expand / 2), easing: quadIn });
		cell.symbol = { ...symbol };
		await cell.alpha.set(1, { duration: t(TIMING.expand / 2), easing: cubicOut });
	};

	context.eventEmitter.subscribeOnMount({
		popBoardSpin: async ({ board }) => {
			winActive = false;
			const drop = maxHeight * S + S;

			// the old board falls out, reel by reel
			await Promise.all(
				stateGame.reels.flatMap((reel, r) =>
					reel.map((cell) =>
						cell.y.set(cell.y.current + drop, {
							delay: t(r * TIMING.reelDropOutStagger),
							duration: t(TIMING.symbolDropOut),
							easing: quadIn,
						}),
					),
				),
			);

			// the new one drops in from above, bottom symbols first
			stateGame.reels = board.map((reel) =>
				reel.map((symbol, row) => createCell({ symbol, y: targetY(row, reel.length) - drop })),
			);
			await Promise.all(
				stateGame.reels.flatMap((reel, r) =>
					reel.map((cell, row) =>
						cell.y.set(targetY(row, reel.length), {
							delay: t(r * TIMING.reelDropInStagger + (reel.length - 1 - row) * 30),
							duration: t(TIMING.symbolDropIn),
							easing: cubicOut,
						}),
					),
				),
			);
		},

		popBoardReplaceReels: async ({ board, reels }) => {
			await Promise.all(
				reels.flatMap((r) =>
					stateGame.reels[r].map((cell, row) => swapSymbol(cell, board[r][row] ?? cell.symbol)),
				),
			);
		},

		popBoardSplits: ({ splits }) => {
			splits.forEach(({ reel, row, value }) => {
				const cell = stateGame.reels[reel][row];
				if (cell) cell.symbol = { ...cell.symbol, split: value };
			});
		},

		popBoardWin: async ({ positions }) => {
			stateGame.reels.forEach((reel) => reel.forEach((cell) => (cell.win = false)));
			positions.forEach(({ reel, row }) => {
				const cell = stateGame.reels[reel][row];
				if (cell) cell.win = true;
			});
			winActive = true;
			await waitForTimeout(t(TIMING.winHold));
		},

		popBoardWinClear: () => {
			winActive = false;
			stateGame.reels.forEach((reel) => reel.forEach((cell) => (cell.win = false)));
		},

		popBoardExpand: async ({ reel, symbol }) => {
			await Promise.all(stateGame.reels[reel].map((cell) => swapSymbol(cell, symbol)));
		},

		popBoardPop: async ({ positions, newSymbols }) => {
			// winners burst (placeholder: shrink; the painted popcorn burst sheet replaces this)
			const popped = positions.map(({ reel, row }) => stateGame.reels[reel][row]).filter(Boolean);
			await Promise.all(
				popped.map((cell) => cell.scale.set(0, { duration: t(TIMING.pop), easing: quadIn })),
			);
			winActive = false;

			// survivors settle down, the new symbols come in at the top
			stateGame.reels = stateGame.reels.map((reel, r) => {
				const survivors = reel.filter((cell) => !popped.includes(cell));
				const incoming = (newSymbols[r] ?? []).map((symbol) => createCell({ symbol, y: 0 }));
				const height = incoming.length + survivors.length;
				incoming.forEach((cell, i) =>
					cell.y.set(targetY(i, height) - (incoming.length + 1) * S, { duration: 0 }),
				);
				return [...incoming, ...survivors];
			});
			stateGame.reels.forEach((reel) => reel.forEach((cell) => (cell.win = false)));

			await Promise.all(
				stateGame.reels.flatMap((reel) =>
					reel.map((cell, row) => {
						const y = targetY(row, reel.length);
						if (cell.y.current === y) return Promise.resolve();
						return cell.y.set(y, { duration: t(TIMING.slide), easing: cubicOut });
					}),
				),
			);
		},

		popBoardReset: ({ heights }) => {
			winActive = false;
			const board = stateGameDerived.boardRaw();
			stateGame.reels = heights.map((height, r) =>
				Array.from({ length: height }, (_, row) => {
					const symbol = board[r][board[r].length - height + row] ?? board[r][0];
					return createCell({ symbol, y: targetY(row, height) });
				}),
			);
		},
	});
</script>

<Container
	x={layout.x}
	y={layout.y}
	pivot={{ x: (REELS * S) / 2, y: (maxHeight * S) / 2 }}
	scale={stateGame.boardScale.current}
>
	<!-- placeholder: the painted cinema screen frame goes behind the reels -->
	<Rectangle
		width={REELS * S}
		height={maxHeight * S}
		backgroundColor={INK.blue}
		backgroundAlpha={0.85}
	/>

	<Container>
		<Rectangle isMask width={REELS * S} height={maxHeight * S} />
		{#each stateGame.reels as reel, r (r)}
			{#each reel as cell (cell.id)}
				<PopCell reel={r} {cell} dimmed={winActive && !cell.win} />
			{/each}
		{/each}
	</Container>

	<!-- rows that are still locked, and the mark on a reel at its max height (placeholders) -->
	{#each stateGame.reels as reel, r (r)}
		{@const locked = maxHeight - reel.length}
		{#if locked > 0}
			<Rectangle
				x={r * S + 2}
				y={2}
				width={S - 4}
				height={locked * S - 4}
				backgroundColor={INK.black}
				backgroundAlpha={0.9}
			/>
		{:else}
			<Rectangle
				x={r * S + 4}
				y={-S * 0.14}
				width={S - 8}
				height={S * 0.1}
				backgroundColor={INK.red}
			/>
		{/if}
	{/each}
</Container>

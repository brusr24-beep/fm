import { Tween } from 'svelte/motion';

import { stateBet } from 'state-shared';
import { createGetWinLevelDataByWinLevelAlias } from 'utils-shared/winLevel';

import { stateLayoutDerived } from './stateLayout';
import { winLevelMap } from './winLevelMap';
import { BOARD_SIZES, SYMBOL_SIZE, VISIBLE_ROWS } from './constants';
import {
	HEIGHTS,
	REELS,
	countWays,
	type GameType,
	type MarqueeReward,
	type PopSymbol,
} from './pop';

/** One symbol on the board. Its position is tweened by the board, never by the symbol. */
export type Cell = {
	id: number;
	symbol: PopSymbol;
	y: Tween<number>;
	scale: Tween<number>;
	alpha: Tween<number>;
	win: boolean;
};

let nextCellId = 1;

/** y of a row's centre inside the board, rows grow upwards from the bottom. */
export const rowY = ({
	row,
	height,
	maxHeight,
}: {
	row: number;
	height: number;
	maxHeight: number;
}) => (maxHeight - height + row + 0.5) * SYMBOL_SIZE;

export const reelX = (reel: number) => (reel + 0.5) * SYMBOL_SIZE;

export const createCell = ({ symbol, y }: { symbol: PopSymbol; y: number }): Cell => ({
	id: nextCellId++,
	symbol: { ...symbol },
	y: new Tween(y),
	scale: new Tween(1),
	alpha: new Tween(1),
	win: false,
});

const INITIAL_BOARD: PopSymbol[][] = [
	[{ name: 'L2' }, { name: 'H1' }, { name: 'L5' }],
	[{ name: 'M2' }, { name: 'L3' }, { name: 'L1' }],
	[{ name: 'H3' }, { name: 'M1' }, { name: 'L4' }],
	[{ name: 'L6' }, { name: 'H2' }, { name: 'M3' }],
	[{ name: 'L1' }, { name: 'H4' }, { name: 'L2' }],
];

const createReels = (board: PopSymbol[][], maxHeight: number) =>
	board.map((reel) =>
		reel.map((symbol, row) =>
			createCell({ symbol, y: rowY({ row, height: reel.length, maxHeight }) }),
		),
	);

export const stateGame = $state({
	gameType: 'basegame' as GameType,
	reels: createReels(INITIAL_BOARD, HEIGHTS.basegame.max) as Cell[][],
	marquee: [null, null, null] as MarqueeReward[],
	/** Board scale, tweened when free spins open up to 9 rows. */
	boardScale: new Tween(1),
});

const maxHeight = () => HEIGHTS[stateGame.gameType].max;
const heights = () => stateGame.reels.map((reel) => reel.length);
const ways = () => countWays(heights());
const boardRaw = () => stateGame.reels.map((reel) => reel.map((cell) => cell.symbol));
const speed = () => (stateBet.isTurbo ? 2.5 : 1);

/** Where the board sits on the main layout (centre), and its size on screen. */
const boardLayout = () => ({
	x: stateLayoutDerived.mainLayout().width * 0.5,
	y: stateLayoutDerived.mainLayout().height * 0.5 - SYMBOL_SIZE * 0.45,
	anchor: { x: 0.5, y: 0.5 },
	pivot: { x: BOARD_SIZES.width / 2, y: BOARD_SIZES.height / 2 },
	...BOARD_SIZES,
});

/** Scale that fits `rows` rows in the space of the visible board. */
const scaleForRows = (rows: number) => VISIBLE_ROWS / rows;

export const { getWinLevelDataByWinLevelAlias } = createGetWinLevelDataByWinLevelAlias({
	winLevelMap,
});

export const stateGameDerived = {
	boardLayout,
	boardRaw,
	maxHeight,
	heights,
	ways,
	speed,
	scaleForRows,
	createReels,
	getWinLevelDataByWinLevelAlias,
};

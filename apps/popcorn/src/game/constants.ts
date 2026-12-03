import { HEIGHTS, REELS, type SymbolName } from './pop';

/** Size of one cell in board units. The board is scaled so the open area always fits. */
export const SYMBOL_SIZE = 80;

/** The board always takes the space of 6 rows on screen; 9-row free spins are drawn smaller. */
export const VISIBLE_ROWS = HEIGHTS.basegame.max;

export const BOARD_DIMENSIONS = { x: REELS, y: VISIBLE_ROWS };

export const BOARD_SIZES = {
	width: SYMBOL_SIZE * BOARD_DIMENSIONS.x,
	height: SYMBOL_SIZE * BOARD_DIMENSIONS.y,
};

export const zIndexes = {
	background: {
		backdrop: -3,
		normal: -2,
		feature: -1,
	},
};

/** Painted ink palette from docs/ESTILO-ARTE.md, for the few things the code draws. */
export const INK = {
	red: 0xc8322b,
	yellow: 0xf2c14e,
	cream: 0xefe3c8,
	blue: 0x1f3a5f,
	green: 0x7fb069,
	black: 0x1c1714,
} as const;

/**
 * Art of each symbol. These keys point at the Stake sample sprites until the painted
 * symbols exist (tools/sample-assets.sh); then only this map changes.
 */
export const SYMBOL_ART: Record<SymbolName, { key: string; size: number }> = {
	H1: { key: 'h1.webp', size: 1 },
	H2: { key: 'h2.webp', size: 1 },
	H3: { key: 'h3.webp', size: 1 },
	H4: { key: 'h4.webp', size: 1 },
	M1: { key: 'h5.webp', size: 1 },
	M2: { key: 'w.png', size: 1.05 },
	M3: { key: 's.png', size: 1.1 },
	L1: { key: 'l1.webp', size: 1 },
	L2: { key: 'l2.webp', size: 1 },
	L3: { key: 'l3.webp', size: 1 },
	L4: { key: 'l4.webp', size: 1 },
	L5: { key: 'm2_5x.png', size: 0.95 },
	L6: { key: 'm3_10x.png', size: 0.95 },
};

/** Timings in ms. Turbo divides them. */
export const TIMING = {
	reelDropOutStagger: 40,
	reelDropInStagger: 90,
	symbolDropIn: 260,
	symbolDropOut: 180,
	winHold: 650,
	pop: 220,
	slide: 240,
	expand: 300,
};

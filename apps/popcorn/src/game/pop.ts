// Rules of the pop slot that the frontend needs to know (see docs/BOOK-EVENTS.md).
// The real maths lives on the server; this only covers what is drawn.

export const REELS = 5;
export const MARQUEE_REELS = [1, 2, 3] as const; // the marquee sits above reels 2, 3 and 4

export const HEIGHTS = {
	basegame: { min: 3, max: 6 },
	freegame: { min: 6, max: 9 },
} as const;

export const SYMBOL_NAMES = [
	'H1',
	'H2',
	'H3',
	'H4',
	'M1',
	'M2',
	'M3',
	'L1',
	'L2',
	'L3',
	'L4',
	'L5',
	'L6',
] as const;

export type SymbolName = (typeof SYMBOL_NAMES)[number];
export type PopSymbol = { name: SymbolName; split?: number };
export type Position = { reel: number; row: number };
export type GameType = keyof typeof HEIGHTS;

export type MarqueeReward =
	| null
	| { kind: 'mult'; value: 2 | 3 | 5 | 10 }
	| { kind: 'split'; value: 2 | 3 | 5 | 10 }
	| { kind: 'expand' }
	| { kind: 'sync'; direction: 'left' | 'right' | 'both' };

export type Win = {
	symbol: SymbolName;
	direction: 'ltr' | 'rtl';
	length: number;
	ways: number;
	mult: number;
	win: number;
	positions: Position[];
};

// Pays per way, as a multiple of the bet.
export const PAYTABLE: Record<SymbolName, { 3: number; 4: number; 5: number }> = {
	H1: { 3: 0.5, 4: 1, 5: 1.5 },
	H2: { 3: 0.5, 4: 1, 5: 1.5 },
	H3: { 3: 0.5, 4: 1, 5: 1.5 },
	H4: { 3: 0.5, 4: 1, 5: 1.5 },
	M1: { 3: 0.3, 4: 0.6, 5: 1 },
	M2: { 3: 0.3, 4: 0.6, 5: 1 },
	M3: { 3: 0.3, 4: 0.6, 5: 1 },
	L1: { 3: 0.2, 4: 0.3, 5: 0.6 },
	L2: { 3: 0.2, 4: 0.3, 5: 0.6 },
	L3: { 3: 0.2, 4: 0.3, 5: 0.6 },
	L4: { 3: 0.2, 4: 0.3, 5: 0.6 },
	L5: { 3: 0.2, 4: 0.3, 5: 0.6 },
	L6: { 3: 0.2, 4: 0.3, 5: 0.6 },
};

/** Ways on screen: every reel height multiplied, times 2 because it pays both ways. */
export const countWays = (heights: number[]) => heights.reduce((a, h) => a * h, 1) * 2;

/** Which reel a marquee cell rewards. */
export const marqueeReel = (cell: number) => MARQUEE_REELS[cell];

/** Multiplier on a reel from the marquee (1 when there is none). */
export const reelMultipliers = (marquee: MarqueeReward[]) => {
	const mults = Array(REELS).fill(1);
	marquee.forEach((reward, cell) => {
		if (reward?.kind === 'mult') mults[marqueeReel(cell)] *= reward.value;
	});
	return mults;
};

/**
 * Ways wins in both directions, from 3 reels in a row. Five of a kind pays once (left to right).
 * Split symbols count as several symbols of the same kind.
 */
export const evaluateWins = (board: PopSymbol[][], marquee: MarqueeReward[], bet = 1): Win[] => {
	const mults = reelMultipliers(marquee);
	const wins: Win[] = [];

	for (const direction of ['ltr', 'rtl'] as const) {
		const order = direction === 'ltr' ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
		const names = new Set(board[order[0]].map((s) => s.name));

		for (const name of names) {
			let ways = 1;
			let mult = 1;
			const positions: Position[] = [];
			let length = 0;

			for (const reel of order) {
				let count = 0;
				board[reel].forEach((symbol, row) => {
					if (symbol.name === name) {
						count += symbol.split ?? 1;
						positions.push({ reel, row });
					}
				});
				if (count === 0) break;
				ways *= count;
				mult *= mults[reel];
				length++;
			}

			if (length < 3) continue;
			if (length === 5 && direction === 'rtl') continue;

			const pay = PAYTABLE[name][length as 3 | 4 | 5];
			wins.push({
				symbol: name,
				direction,
				length,
				ways,
				mult,
				win: round(pay * ways * mult * bet),
				positions,
			});
		}
	}

	return wins;
};

/** Unique positions that take part in any win. */
export const winningPositions = (wins: Win[]) => {
	const seen = new Map<string, Position>();
	wins.forEach((win) => win.positions.forEach((p) => seen.set(`${p.reel}:${p.row}`, p)));
	return [...seen.values()];
};

export const round = (value: number) => Math.round(value * 100) / 100;

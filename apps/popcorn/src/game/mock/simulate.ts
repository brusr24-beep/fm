// Mock book generator for Storybook and local play.
// It follows the rules in docs/BOOK-EVENTS.md but the weights are made up: the real
// maths comes later from the Stake math SDK and replaces this.

import {
	HEIGHTS,
	MARQUEE_REELS,
	REELS,
	SYMBOL_NAMES,
	evaluateWins,
	winningPositions,
	type GameType,
	type MarqueeReward,
	type PopSymbol,
	type Position,
	type SymbolName,
} from '../pop';
import type { BookEvent } from '../typesBookEvent';

const BET = 100; // book amounts: 100 = 1x
const MAX_WIN = 50_000 * BET;
const MAX_FREE_SPINS = 30;
// Made-up scale so the mock books look plausible (paytable values are per 20 ways of bet).
const PAY_UNIT = BET / 20;

export type MockMode = 'BASE' | 'BONUS' | 'BONUS_MAX';

type Rng = () => number;
type NewEvent = BookEvent extends infer E ? (E extends BookEvent ? Omit<E, 'index'> : never) : never;

const mulberry32 = (seed: number): Rng => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

const SYMBOL_WEIGHTS: Record<SymbolName, number> = {
	H1: 4,
	H2: 4,
	H3: 5,
	H4: 5,
	M1: 6,
	M2: 7,
	M3: 7,
	L1: 9,
	L2: 9,
	L3: 10,
	L4: 10,
	L5: 11,
	L6: 11,
};

const pickWeighted = <T>(rng: Rng, items: [T, number][]): T => {
	const total = items.reduce((s, [, w]) => s + w, 0);
	let r = rng() * total;
	for (const [item, w] of items) {
		r -= w;
		if (r < 0) return item;
	}
	return items[items.length - 1][0];
};

const randomSymbol = (rng: Rng): PopSymbol => ({
	name: pickWeighted(
		rng,
		SYMBOL_NAMES.map((n) => [n, SYMBOL_WEIGHTS[n]]),
	),
});

const randomReel = (rng: Rng, height: number) =>
	Array.from({ length: height }, () => randomSymbol(rng));

const BASE_REWARDS: [MarqueeReward, number][] = [
	[null, 64],
	[{ kind: 'mult', value: 2 }, 7],
	[{ kind: 'mult', value: 3 }, 8],
	[{ kind: 'split', value: 2 }, 5],
	[{ kind: 'split', value: 3 }, 5],
	[{ kind: 'split', value: 5 }, 5],
	[{ kind: 'sync', direction: 'left' }, 3],
	[{ kind: 'sync', direction: 'right' }, 2],
	[{ kind: 'expand' }, 1],
];

const FREE_REWARDS: [MarqueeReward, number][] = [
	[{ kind: 'mult', value: 2 }, 14],
	[{ kind: 'mult', value: 3 }, 12],
	[{ kind: 'mult', value: 5 }, 6],
	[{ kind: 'mult', value: 10 }, 2],
	[{ kind: 'split', value: 2 }, 10],
	[{ kind: 'split', value: 3 }, 9],
	[{ kind: 'split', value: 5 }, 6],
	[{ kind: 'split', value: 10 }, 2],
	[{ kind: 'sync', direction: 'left' }, 5],
	[{ kind: 'sync', direction: 'right' }, 5],
	[{ kind: 'expand' }, 4],
];

const MAX_REWARDS: [MarqueeReward, number][] = [
	...FREE_REWARDS,
	[{ kind: 'sync', direction: 'both' }, 4],
];

const rollMarquee = (rng: Rng, gameType: GameType, mode: MockMode): MarqueeReward[] => {
	const table =
		gameType === 'basegame' ? BASE_REWARDS : mode === 'BONUS_MAX' ? MAX_REWARDS : FREE_REWARDS;
	return MARQUEE_REELS.map(() => pickWeighted(rng, table));
};

const clone = (board: PopSymbol[][]) => board.map((reel) => reel.map((s) => ({ ...s })));

const winLevel = (amount: number) => {
	const x = amount / BET;
	if (x <= 0) return 1;
	if (x < 1) return 2;
	if (x < 5) return 3;
	if (x < 10) return 4;
	if (x < 15) return 5;
	if (x < 30) return 6;
	if (x < 50) return 7;
	if (x < 100) return 8;
	if (x < 50_000) return 9;
	return 10;
};

/** Copies the reel that sits under a sync cell onto its neighbours (keeping their heights). */
const applySync = (board: PopSymbol[][], marquee: MarqueeReward[]) => {
	const synced = new Set<number>();
	marquee.forEach((reward, cell) => {
		if (reward?.kind !== 'sync') return;
		const source = MARQUEE_REELS[cell];
		const targets =
			reward.direction === 'left'
				? [source - 1]
				: reward.direction === 'right'
					? [source + 1]
					: [source - 1, source + 1];
		for (const target of targets) {
			if (target < 0 || target >= REELS) continue;
			const from = board[source];
			// align from the bottom, the grid grows upwards
			board[target] = board[target].map((_, row) => {
				const fromRow = from.length - board[target].length + row;
				return { ...(from[fromRow] ?? from[0]) };
			});
			synced.add(source);
			synced.add(target);
		}
	});
	return [...synced].sort();
};

const applySplits = (board: PopSymbol[][], marquee: MarqueeReward[]) => {
	const splits: (Position & { value: number })[] = [];
	marquee.forEach((reward, cell) => {
		if (reward?.kind !== 'split') return;
		const reel = MARQUEE_REELS[cell];
		board[reel][0] = { ...board[reel][0], split: reward.value };
		splits.push({ reel, row: 0, value: reward.value });
	});
	return splits;
};

type SpinResult = { events: NewEvent[]; win: number; heights: number[] };

/** One reveal and its whole chain of pops. */
const playSpin = (
	rng: Rng,
	gameType: GameType,
	mode: MockMode,
	startHeights: number[],
	winSoFar: number,
): SpinResult => {
	const { max } = HEIGHTS[gameType];
	const events: NewEvent[] = [];
	let board = startHeights.map((h) => randomReel(rng, h));
	const marquee = rollMarquee(rng, gameType, mode);
	events.push({ type: 'reveal', board: clone(board), marquee, gameType });

	if (marquee.some((m) => m?.kind === 'sync' || m?.kind === 'split')) {
		const syncedReels = applySync(board, marquee);
		const splits = applySplits(board, marquee);
		events.push({ type: 'marqueeApply', board: clone(board), syncedReels, splits });
	}

	let spinWin = 0;
	const maxed = new Set(board.flatMap((reel, i) => (reel.length >= max ? [i] : [])));

	for (let step = 0; step < 40; step++) {
		let wins = evaluateWins(board, marquee, PAY_UNIT);
		if (wins.length === 0) break;

		// Expand: when the symbol under an expand cell wins, it fills its reel.
		const expandCell = marquee.findIndex((m) => m?.kind === 'expand');
		if (expandCell >= 0) {
			const reel = MARQUEE_REELS[expandCell];
			const top = board[reel][0];
			const wonOnTop = winningPositions(wins).some((p) => p.reel === reel && p.row === 0);
			const alreadyFull = board[reel].every((s) => s.name === top.name);
			if (wonOnTop && !alreadyFull) {
				board[reel] = board[reel].map(() => ({ name: top.name }));
				events.push({ type: 'expand', reel, symbol: { name: top.name } });
				wins = evaluateWins(board, marquee, PAY_UNIT);
			}
		}

		for (const w of wins) w.win = Math.round(w.win);
		const stepWin = wins.reduce((s, w) => s + w.win, 0);
		const capped = Math.min(stepWin, MAX_WIN - winSoFar - spinWin);
		events.push({ type: 'winInfo', wins, totalWin: capped });
		spinWin += capped;
		events.push({ type: 'updateTumbleWin', amount: spinWin });
		if (winSoFar + spinWin >= MAX_WIN) break;

		// Pop: winners go, each one brings 2 new symbols in at the top, up to the max height.
		const positions = winningPositions(wins);
		const newSymbols: PopSymbol[][] = [];
		board = board.map((reel, r) => {
			const popped = new Set(positions.filter((p) => p.reel === r).map((p) => p.row));
			const survivors = reel.filter((_, row) => !popped.has(row)).map((s) => ({ ...s }));
			const room = max - survivors.length;
			const incoming = randomReel(rng, Math.min(room, popped.size * 2));
			newSymbols.push(incoming);
			return [...incoming, ...survivors];
		});
		const heights = board.map((reel) => reel.length);
		events.push({ type: 'pop', positions, newSymbols, heights });

		heights.forEach((h, reel) => {
			if (h >= max && !maxed.has(reel)) {
				maxed.add(reel);
				events.push({ type: 'reelMaxed', reel });
			}
		});
	}

	return { events, win: spinWin, heights: board.map((reel) => reel.length) };
};

/** A full round (one bet), as the RGS would send it. */
export const simulateBook = (seed: number, mode: MockMode = 'BASE') => {
	const rng = mulberry32(seed);
	const events: NewEvent[] = [];
	let total = 0;
	let triggered = mode !== 'BASE';

	if (mode === 'BASE') {
		const base = playSpin(rng, 'basegame', mode, Array(REELS).fill(HEIGHTS.basegame.min), 0);
		events.push(...base.events);
		total += base.win;
		triggered = base.heights.every((h) => h >= HEIGHTS.basegame.max);
	}

	if (triggered && total < MAX_WIN) {
		let totalFs = mode === 'BONUS_MAX' ? 12 : 6;
		events.push({ type: 'freeSpinTrigger', totalFs });
		let heights = Array(REELS).fill(HEIGHTS.freegame.min);
		events.push({ type: 'freeSpinStart', heights: [...heights] });
		let bonusWin = 0;

		for (let spin = 1; spin <= totalFs && total + bonusWin < MAX_WIN; spin++) {
			events.push({ type: 'updateFreeSpin', amount: spin, total: totalFs });
			const result = playSpin(rng, 'freegame', mode, heights, total + bonusWin);
			events.push(...result.events);
			bonusWin += result.win;
			if (result.win > 0)
				events.push({ type: 'setWin', amount: result.win, winLevel: winLevel(result.win) });
			events.push({ type: 'setTotalWin', amount: total + bonusWin });

			if (result.heights.every((h) => h >= HEIGHTS.freegame.max) && totalFs < MAX_FREE_SPINS) {
				const extra = Math.min(2, MAX_FREE_SPINS - totalFs);
				totalFs += extra;
				events.push({ type: 'freeSpinRetrigger', extra, totalFs });
			}
			// the grid only goes down to the shortest reel
			const lowest = Math.min(...result.heights);
			heights = Array(REELS).fill(lowest);
		}

		total += bonusWin;
		events.push({ type: 'freeSpinEnd', amount: total, winLevel: winLevel(total) });
	} else if (total > 0) {
		events.push({ type: 'setWin', amount: total, winLevel: winLevel(total) });
	}

	events.push({ type: 'setTotalWin', amount: total });
	events.push({ type: 'finalWin', amount: total });

	const state = events.map((e, index) => ({ ...e, index })) as BookEvent[];
	const cost = { BASE: 1, BONUS: 125, BONUS_MAX: 500 }[mode];
	return { id: seed, payoutMultiplier: total / BET, costMultiplier: cost, state };
};

/** Finds a seed whose book matches a condition (used to pick showcase books for stories). */
export const findBook = (
	mode: MockMode,
	test: (book: ReturnType<typeof simulateBook>) => boolean,
	from = 1,
	tries = 20_000,
) => {
	for (let seed = from; seed < from + tries; seed++) {
		const book = simulateBook(seed, mode);
		if (test(book)) return book;
	}
	return simulateBook(from, mode);
};

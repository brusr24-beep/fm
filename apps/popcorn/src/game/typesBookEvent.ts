import type { BetType } from 'rgs-requests';

import type { GameType, MarqueeReward, PopSymbol, Position, Win } from './pop';

// Amounts follow the Stake convention: 100 = 1x the bet.

type BookEventReveal = {
	index: number;
	type: 'reveal';
	board: PopSymbol[][];
	marquee: MarqueeReward[];
	gameType: GameType;
};

type BookEventMarqueeApply = {
	index: number;
	type: 'marqueeApply';
	/** Board after the synced reels were copied. */
	board: PopSymbol[][];
	syncedReels: number[];
	splits: (Position & { value: number })[];
};

type BookEventWinInfo = {
	index: number;
	type: 'winInfo';
	totalWin: number;
	wins: Win[];
};

type BookEventExpand = {
	index: number;
	type: 'expand';
	reel: number;
	symbol: PopSymbol;
};

type BookEventPop = {
	index: number;
	type: 'pop';
	positions: Position[];
	/** Per reel, the symbols that come in at the top, top first. */
	newSymbols: PopSymbol[][];
	heights: number[];
};

type BookEventReelMaxed = {
	index: number;
	type: 'reelMaxed';
	reel: number;
};

type BookEventUpdateTumbleWin = {
	index: number;
	type: 'updateTumbleWin';
	amount: number;
};

type BookEventFreeSpinTrigger = {
	index: number;
	type: 'freeSpinTrigger';
	totalFs: number;
};

type BookEventFreeSpinStart = {
	index: number;
	type: 'freeSpinStart';
	heights: number[];
};

type BookEventUpdateFreeSpin = {
	index: number;
	type: 'updateFreeSpin';
	amount: number;
	total: number;
};

type BookEventFreeSpinRetrigger = {
	index: number;
	type: 'freeSpinRetrigger';
	extra: number;
	totalFs: number;
};

type BookEventFreeSpinEnd = {
	index: number;
	type: 'freeSpinEnd';
	amount: number;
	winLevel: number;
};

type BookEventSetWin = {
	index: number;
	type: 'setWin';
	amount: number;
	winLevel: number;
};

type BookEventSetTotalWin = {
	index: number;
	type: 'setTotalWin';
	amount: number;
};

type BookEventFinalWin = {
	index: number;
	type: 'finalWin';
	amount: number;
};

// Used to resume an unfinished bonus.
type BookEventCreateBonusSnapshot = {
	index: number;
	type: 'createBonusSnapshot';
	bookEvents: BookEvent[];
};

export type BookEvent =
	| BookEventReveal
	| BookEventMarqueeApply
	| BookEventWinInfo
	| BookEventExpand
	| BookEventPop
	| BookEventReelMaxed
	| BookEventUpdateTumbleWin
	| BookEventFreeSpinTrigger
	| BookEventFreeSpinStart
	| BookEventUpdateFreeSpin
	| BookEventFreeSpinRetrigger
	| BookEventFreeSpinEnd
	| BookEventSetWin
	| BookEventSetTotalWin
	| BookEventFinalWin
	| BookEventCreateBonusSnapshot;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };

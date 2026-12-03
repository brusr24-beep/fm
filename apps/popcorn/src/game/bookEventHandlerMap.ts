import _ from 'lodash';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet } from 'state-shared';

import { eventEmitter } from './eventEmitter';
import { playBookEvent } from './utils';
import { winLevelMap, type WinLevel, type WinLevelData } from './winLevelMap';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { HEIGHTS, REELS, winningPositions } from './pop';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';

const winLevelSoundsPlay = ({ winLevelData }: { winLevelData: WinLevelData }) => {
	if (winLevelData?.alias === 'max') eventEmitter.broadcastAsync({ type: 'uiHide' });
	if (winLevelData?.sound?.sfx) {
		eventEmitter.broadcast({ type: 'soundOnce', name: winLevelData.sound.sfx });
	}
	if (winLevelData?.sound?.bgm) {
		eventEmitter.broadcast({ type: 'soundMusic', name: winLevelData.sound.bgm });
	}
	if (winLevelData?.type === 'big') {
		eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_bigwin_coinloop' });
	}
};

const winLevelSoundsStop = () => {
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_bigwin_coinloop' });
	const music = stateGame.gameType === 'freegame' ? 'bgm_freespin' : 'bgm_main';
	eventEmitter.broadcast({ type: 'soundMusic', name: music });
	eventEmitter.broadcastAsync({ type: 'uiShow' });
};

/** Puts the board in free spins (9 rows, drawn smaller) or back in the base game. */
const setGameType = (gameType: 'basegame' | 'freegame') => {
	stateGame.gameType = gameType;
	stateGame.boardScale.set(stateGameDerived.scaleForRows(HEIGHTS[gameType].max), { duration: 0 });
	eventEmitter.broadcast({ type: 'marqueeClear' });
	eventEmitter.broadcast({
		type: 'popBoardReset',
		heights: Array(REELS).fill(HEIGHTS[gameType].min),
	});
};

const showFreeSpinIntro = async (totalFs: number) => {
	eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_superfreespin' });
	await eventEmitter.broadcastAsync({ type: 'uiHide' });
	await eventEmitter.broadcastAsync({ type: 'transition' });
	setGameType('freegame');
	eventEmitter.broadcast({ type: 'freeSpinIntroShow' });
	eventEmitter.broadcast({ type: 'soundOnce', name: 'jng_intro_fs' });
	eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
	await eventEmitter.broadcastAsync({ type: 'freeSpinIntroUpdate', totalFreeSpins: totalFs });
	eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
	eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
	eventEmitter.broadcast({ type: 'freeSpinCounterUpdate', current: undefined, total: totalFs });
	await eventEmitter.broadcastAsync({ type: 'uiShow' });
	await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
	eventEmitter.broadcast({ type: 'drawerFold' });
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		eventEmitter.broadcast({ type: 'tumbleWinAmountReset' });
		eventEmitter.broadcast({ type: 'marqueeClear' });
		if (checkIsMultipleRevealEvents({ bookEvents })) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		if (stateGame.gameType !== bookEvent.gameType) setGameType(bookEvent.gameType);
		await eventEmitter.broadcastAsync({ type: 'popBoardSpin', board: bookEvent.board });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_reel_stop_1' });
		if (bookEvent.marquee.some(Boolean)) {
			eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_multiplier_landing' });
		}
		await eventEmitter.broadcastAsync({ type: 'marqueeShow', rewards: bookEvent.marquee });
	},
	marqueeApply: async (bookEvent: BookEventOfType<'marqueeApply'>) => {
		if (bookEvent.syncedReels.length > 0) {
			await eventEmitter.broadcastAsync({
				type: 'popBoardReplaceReels',
				board: bookEvent.board,
				reels: bookEvent.syncedReels,
			});
		}
		eventEmitter.broadcast({ type: 'popBoardSplits', splits: bookEvent.splits });
	},
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_winlevel_small' });
		await eventEmitter.broadcastAsync({
			type: 'popBoardWin',
			positions: winningPositions(bookEvent.wins),
		});
	},
	expand: async (bookEvent: BookEventOfType<'expand'>) => {
		await eventEmitter.broadcastAsync({
			type: 'popBoardExpand',
			reel: bookEvent.reel,
			symbol: bookEvent.symbol,
		});
	},
	pop: async (bookEvent: BookEventOfType<'pop'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_multiplier_explosion_b' });
		await eventEmitter.broadcastAsync({
			type: 'popBoardPop',
			positions: bookEvent.positions,
			newSymbols: bookEvent.newSymbols,
		});
	},
	reelMaxed: async () => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_stop_3' });
	},
	updateTumbleWin: async (bookEvent: BookEventOfType<'updateTumbleWin'>) => {
		if (bookEvent.amount > 0) {
			eventEmitter.broadcast({ type: 'tumbleWinAmountShow' });
			eventEmitter.broadcast({
				type: 'tumbleWinAmountUpdate',
				amount: bookEvent.amount,
				animate: false,
			});
		}
	},
	freeSpinTrigger: async (bookEvent: BookEventOfType<'freeSpinTrigger'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		await showFreeSpinIntro(bookEvent.totalFs);
	},
	freeSpinStart: async (bookEvent: BookEventOfType<'freeSpinStart'>) => {
		eventEmitter.broadcast({ type: 'popBoardReset', heights: bookEvent.heights });
	},
	updateFreeSpin: async (bookEvent: BookEventOfType<'updateFreeSpin'>) => {
		eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
		eventEmitter.broadcast({
			type: 'freeSpinCounterUpdate',
			current: bookEvent.amount,
			total: bookEvent.total,
		});
	},
	freeSpinRetrigger: async (bookEvent: BookEventOfType<'freeSpinRetrigger'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		eventEmitter.broadcast({
			type: 'freeSpinCounterUpdate',
			current: undefined,
			total: bookEvent.totalFs,
		});
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];

		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_youwon_panel' });
		winLevelSoundsPlay({ winLevelData });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinOutroCountUp',
			amount: bookEvent.amount,
			winLevelData,
		});
		setGameType('basegame');
		winLevelSoundsStop();
		eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		eventEmitter.broadcast({ type: 'freeSpinCounterHide' });
		eventEmitter.broadcast({ type: 'tumbleWinAmountHide' });
		await eventEmitter.broadcastAsync({ type: 'transition' });
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerUnfold' });
		eventEmitter.broadcast({ type: 'drawerButtonHide' });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];

		eventEmitter.broadcast({ type: 'winShow' });
		winLevelSoundsPlay({ winLevelData });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			winLevelData,
		});
		winLevelSoundsStop();
		eventEmitter.broadcast({ type: 'winHide' });
	},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	finalWin: async () => {
		eventEmitter.broadcast({ type: 'popBoardWinClear' });
		eventEmitter.broadcast({ type: 'tumbleWinAmountHide' });
	},
	// resume an unfinished bonus
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		const { bookEvents } = bookEvent;

		function findLastBookEvent<T>(type: T) {
			return _.findLast(bookEvents, (bookEvent) => bookEvent.type === type) as
				| BookEventOfType<T>
				| undefined;
		}

		const lastFreeSpinTrigger = findLastBookEvent('freeSpinTrigger' as const);
		const lastUpdateFreeSpin = findLastBookEvent('updateFreeSpin' as const);
		const lastSetTotalWin = findLastBookEvent('setTotalWin' as const);

		if (lastFreeSpinTrigger) await playBookEvent(lastFreeSpinTrigger, { bookEvents });
		if (lastUpdateFreeSpin) playBookEvent(lastUpdateFreeSpin, { bookEvents });
		if (lastSetTotalWin) playBookEvent(lastSetTotalWin, { bookEvents });
	},
};

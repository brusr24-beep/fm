// Demo build only (VITE_DEMO=1): answers the RGS requests in the browser with the
// mock simulator, so the game can be played without a Stake session.

import { simulateBook, type MockMode } from './simulate';

const API = 1_000_000; // API amounts: 1_000_000 = $1
const BET_LEVELS = [0.2, 0.4, 0.6, 1, 2, 4, 5, 10, 20, 50, 100].map((v) => v * API);
const COST: Record<string, number> = { BASE: 1, BONUS: 125, WHEEL: 125, BONUS_MAX: 500 };

let balance = 1000 * API;
let pendingPayout = 0;

const json = (data: unknown) =>
	new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });

const balanceObject = () => ({ amount: balance, currency: 'USD' });

const handle = (path: string, body: Record<string, unknown>) => {
	if (path.endsWith('/wallet/authenticate')) {
		return {
			balance: balanceObject(),
			config: {
				betLevels: BET_LEVELS,
				defaultBetLevel: API,
				betModes: Object.fromEntries(
					Object.entries(COST).map(([mode, costMultiplier]) => [
						mode,
						{ mode, costMultiplier, feature: mode !== 'BASE' },
					]),
				),
				jurisdiction: {
					socialCasino: false,
					disabledFullscreen: false,
					disabledTurbo: false,
					disabledSuperTurbo: false,
					disabledAutoplay: false,
					disabledSlamstop: false,
					disabledSpacebar: false,
					disabledBuyFeature: false,
					displayNetPosition: false,
					displayRTP: false,
					displaySessionTimer: false,
					minimumRoundDuration: 0,
				},
			},
		};
	}

	if (path.endsWith('/wallet/play')) {
		const mode = String(body.mode || 'BASE').toUpperCase();
		const amount = Number(body.amount) || API;
		const cost = amount * (COST[mode] ?? 1);
		if (cost > balance) return { error: 'ERR_IPB', message: 'Insufficient balance' };
		balance -= cost;
		// The wheel is not built yet: it plays as a normal bonus buy for now.
		const simMode: MockMode = mode === 'BONUS_MAX' ? 'BONUS_MAX' : mode === 'BASE' ? 'BASE' : 'BONUS';
		const book = simulateBook(Math.floor(Math.random() * 2 ** 31), simMode);
		pendingPayout = Math.round(book.payoutMultiplier * amount);
		return {
			balance: balanceObject(),
			round: {
				roundID: book.id,
				amount,
				payout: pendingPayout,
				payoutMultiplier: book.payoutMultiplier,
				active: true,
				mode,
				event: null,
				state: book.state,
			},
		};
	}

	if (path.endsWith('/wallet/end-round')) {
		balance += pendingPayout;
		pendingPayout = 0;
		return { balance: balanceObject() };
	}

	if (path.endsWith('/wallet/balance')) return { balance: balanceObject() };
	if (path.endsWith('/bet/event')) return { event: body.event };
	return null;
};

export const installMockRgs = () => {
	const realFetch = window.fetch.bind(window);
	window.fetch = async (input, init) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		const match = url.match(/(\/wallet\/[a-z-]+|\/bet\/event)$/);
		if (!match) return realFetch(input, init);
		const body = init?.body ? JSON.parse(String(init.body)) : {};
		const data = handle(match[1], body);
		console.info('[demo rgs]', match[1], body);
		await new Promise((r) => setTimeout(r, 120));
		return data ? json(data) : new Response('not found', { status: 404 });
	};
};

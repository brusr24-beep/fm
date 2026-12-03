// Game configuration as the Stake math SDK will export it. Values are placeholders until
// the maths is done; the paytable lives in game/pop.ts.
export default {
	providerName: 'popcorn',
	gameName: 'popcorn',
	gameID: '0_0_popcorn',
	rtp: 0.96,
	numReels: 5,
	numRows: [3, 3, 3, 3, 3],
	betModes: {
		BASE: { cost: 1, feature: true, buyBonus: false, rtp: 0.96, max_win: 50000 },
		BONUS: { cost: 125, feature: true, buyBonus: true, rtp: 0.96, max_win: 50000 },
		WHEEL: { cost: 125, feature: true, buyBonus: true, rtp: 0.96, max_win: 50000 },
		BONUS_MAX: { cost: 500, feature: true, buyBonus: true, rtp: 0.96, max_win: 50000 },
	},
};

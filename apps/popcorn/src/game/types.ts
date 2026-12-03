import type config from './config';

export type { SymbolName, PopSymbol, Position, GameType, MarqueeReward, Win } from './pop';
export type BetMode = keyof typeof config.betModes;

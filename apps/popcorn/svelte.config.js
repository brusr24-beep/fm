// @ts-ignore
import config from 'config-svelte';

const base = config();

// Demo build (VITE_DEMO=1) is published as a page; folders starting with "_" are not allowed there.
if (process.env.VITE_DEMO === '1') {
	base.kit = { ...base.kit, appDir: 'app' };
}

export default base;

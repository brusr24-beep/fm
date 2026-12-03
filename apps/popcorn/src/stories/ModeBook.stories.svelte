<script lang="ts" module>
	import { defineMeta } from '@storybook/addon-svelte-csf';

	const { Story } = defineMeta({
		title: 'BOOKS/mock',
	});
</script>

<script lang="ts">
	import {
		StoryGameTemplate,
		StoryLocale,
		type TemplateArgs,
		templateArgs,
	} from 'components-storybook';

	import Game from '../components/Game.svelte';
	import { setContext } from '../game/context';
	import { playBet } from '../game/utils';
	import { randomBook, showcase } from './data/books';

	setContext();

	const play = async (book: ReturnType<typeof randomBook>) => {
		console.log('Playing mock book', book.id, book.payoutMultiplier + 'x');
		await playBet({ ...book, state: book.state } as any);
	};
</script>

{#snippet template(args: TemplateArgs<any>)}
	<StoryGameTemplate
		skipLoadingScreen={args.skipLoadingScreen}
		action={async () => {
			await args.action?.(args.data);
		}}
	>
		<StoryLocale lang="en">
			<Game />
		</StoryLocale>
	</StoryGameTemplate>
{/snippet}

<Story
	name="random base"
	args={templateArgs({ skipLoadingScreen: true, data: {}, action: () => play(randomBook('BASE')) })}
	{template}
/>
<Story
	name="random bonus"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: () => play(randomBook('BONUS')),
	})}
	{template}
/>
<Story
	name="no win"
	args={templateArgs({ skipLoadingScreen: true, data: {}, action: () => play(showcase.noWin()) })}
	{template}
/>
<Story
	name="small win"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: () => play(showcase.smallWin()),
	})}
	{template}
/>
<Story
	name="long chain"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: () => play(showcase.longChain()),
	})}
	{template}
/>
<Story
	name="sync"
	args={templateArgs({ skipLoadingScreen: true, data: {}, action: () => play(showcase.sync()) })}
	{template}
/>
<Story
	name="expand"
	args={templateArgs({ skipLoadingScreen: true, data: {}, action: () => play(showcase.expand()) })}
	{template}
/>
<Story
	name="base trigger"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: () => play(showcase.baseTrigger()),
	})}
	{template}
/>
<Story
	name="bonus"
	args={templateArgs({ skipLoadingScreen: true, data: {}, action: () => play(showcase.bonus()) })}
	{template}
/>
<Story
	name="bonus retrigger"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: () => play(showcase.bonusRetrigger()),
	})}
	{template}
/>
<Story
	name="bonus max"
	args={templateArgs({
		skipLoadingScreen: true,
		data: {},
		action: () => play(showcase.bonusMax()),
	})}
	{template}
/>

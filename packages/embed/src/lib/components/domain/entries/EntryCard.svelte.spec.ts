import '../../../../routes/layout.css';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import EntryCard from './EntryCard.svelte';
import { storyFarmProperties, storyInitiativeProperties } from './story-fixtures';

describe('EntryCard', () => {
	it('keeps uniform row height across farms and initiatives and prefixes initiative goals', async () => {
		const richFarm = render(EntryCard, {
			props: { entry: { ...storyFarmProperties, acceptsNewMembers: 'yes' } }
		});
		const bareFarm = render(EntryCard, {
			props: {
				entry: {
					...storyFarmProperties,
					id: 'farm-bare',
					acceptsNewMembers: undefined,
					products: []
				}
			}
		});
		const richInitiative = render(EntryCard, {
			props: { entry: storyInitiativeProperties }
		});
		const bareInitiative = render(EntryCard, {
			props: {
				entry: {
					...storyInitiativeProperties,
					id: 'initiative-bare',
					goals: []
				}
			}
		});

		const richHeight = richFarm.container.firstElementChild!.getBoundingClientRect().height;
		const bareHeight = bareFarm.container.firstElementChild!.getBoundingClientRect().height;
		const richInitHeight =
			richInitiative.container.firstElementChild!.getBoundingClientRect().height;
		const bareInitHeight =
			bareInitiative.container.firstElementChild!.getBoundingClientRect().height;

		expect(bareHeight).toBe(richHeight);
		expect(richInitHeight).toBe(richHeight);
		expect(bareInitHeight).toBe(richHeight);
		await expect
			.element(richInitiative.getByText(/^(Wir suchen|Nous recherchons): /))
			.toBeVisible();
	});
});

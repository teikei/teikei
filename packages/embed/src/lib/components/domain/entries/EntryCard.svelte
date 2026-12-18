<script lang="ts">
	import * as m from '$lib/paraglide/messages.js';
	import type { EntryProperties } from '$lib/types/entries';
	import { getPlaceIcon } from '$lib/utils/marker-icons';
	import { translateCategory, translateGoal, translateType } from '$lib/utils/translations';
	import { cn } from '$lib/utils/tailwind';
	import MembershipStatus from './MembershipStatus.svelte';

	interface EntryCardProps {
		entry: EntryProperties;
		iconSize?: string;
		isHighlighted?: boolean;
	}

	let { entry, iconSize = 'size-9', isHighlighted = false }: EntryCardProps = $props();

	const icon = $derived(getPlaceIcon(entry.type));
	const typeLabel = $derived(translateType(entry.type));

	function formatAddress(props: EntryProperties): string {
		const parts = [props.postalcode, props.city].filter(Boolean);
		return parts.join(' ');
	}

	const address = $derived(formatAddress(entry));

	// Membership status is a farm-only concept.
	const acceptsNewMembers = $derived(entry.type === 'Farm' ? entry.acceptsNewMembers : undefined);

	// Compact third-line summary: product categories for farms, prefixed goals for initiatives.
	const secondarySummary = $derived.by(() => {
		if (entry.type === 'Farm') {
			const categories: string[] = [];
			for (const product of entry.products ?? []) {
				const category = translateCategory(product.category);
				if (!categories.includes(category)) categories.push(category);
			}
			return categories.join(', ');
		}

		if (entry.type === 'Initiative') {
			const goals = (entry.goals ?? []).map((goal) => translateGoal(goal.name)).join(', ');
			return goals ? `${m.editor_section_goals()}: ${goals}` : '';
		}

		return '';
	});
</script>

<div
	class={cn(
		'flex w-full min-w-0 items-center gap-3 rounded-md transition-colors',
		entry.type !== 'Depot' && 'min-h-20'
	)}
>
	<div class="relative isolate flex shrink-0 items-center justify-center">
		<span
			class={cn(
				'absolute -inset-3 z-0 rounded-full bg-white transition-opacity duration-300',
				isHighlighted ? 'opacity-100' : 'opacity-0'
			)}
			aria-hidden="true"
		></span>
		<img class={cn(iconSize, 'relative z-10 object-contain')} src={icon} alt={typeLabel} />
	</div>
	<div class="ml-2 flex min-w-0 flex-col">
		<span class="truncate text-sm font-medium text-foreground">{entry.name}</span>
		{#if address}
			<span class="truncate text-sm text-muted-foreground">{address}</span>
		{/if}
		{#if secondarySummary}
			<span class="truncate text-xs text-muted-foreground">{secondarySummary}</span>
		{/if}
		{#if acceptsNewMembers}
			<div class="mt-1 flex flex-wrap items-center gap-1">
				<MembershipStatus {acceptsNewMembers} />
			</div>
		{/if}
	</div>
</div>

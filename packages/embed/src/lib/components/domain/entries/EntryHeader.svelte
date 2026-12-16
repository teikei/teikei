<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import { IconButton } from '$lib/components/actions';

	interface EntryHeaderProps {
		/** Entry type marker icon, shown next to the title. */
		icon?: string;
		title?: string;
		backLabel: string;
		backTestId: string;
		/** Omitted where the view has its own exit (e.g. the editor save bar's Cancel). */
		onBack?: () => void;
		/** Lines under the title (address, website, …). */
		meta?: Snippet;
		actions?: Snippet;
	}

	let { icon, title, backLabel, backTestId, onBack, meta, actions }: EntryHeaderProps = $props();
</script>

<Sidebar.Header class="border-b border-separator p-2">
	<div class="flex items-start gap-2">
		{#if onBack}
			<IconButton
				class="shrink-0 max-md:size-11"
				data-testid={backTestId}
				label={backLabel}
				onclick={onBack}
			>
				<ArrowLeftIcon />
			</IconButton>
		{/if}
		{#if title}
			<div class="flex min-w-0 flex-1 items-start gap-3">
				{#if icon}
					<img class="size-9 shrink-0 object-contain" src={icon} alt="" />
				{/if}
				<div class="mt-1 flex min-w-0 flex-1 flex-col gap-1">
					<h2 class="text-lg leading-tight font-semibold text-foreground">{title}</h2>
					{@render meta?.()}
				</div>
			</div>
		{/if}
		{#if actions}
			<div class="ml-auto flex shrink-0 items-center gap-1">
				{@render actions()}
			</div>
		{/if}
	</div>
</Sidebar.Header>

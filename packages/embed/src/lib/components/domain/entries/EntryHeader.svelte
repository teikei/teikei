<script lang="ts">
	import type { Snippet } from 'svelte';
	import XIcon from '@lucide/svelte/icons/x';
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
		{#if title}
			<div class="flex min-w-0 flex-1 items-start gap-3">
				{#if icon}
					<div
						class="relative isolate mt-4 mr-4 mb-4 ml-5 flex shrink-0 items-center justify-center"
					>
						<span class="absolute -inset-3 z-0 rounded-full bg-background" aria-hidden="true"
						></span>
						<img class="relative z-10 size-10 object-contain" src={icon} alt="" />
					</div>
				{/if}
				<div class="mt-1 flex min-w-0 flex-1 flex-col gap-0.5">
					<h2 class="text-lg leading-tight font-semibold text-foreground">{title}</h2>
					{@render meta?.()}
				</div>
			</div>
		{/if}
		{#if actions || onBack}
			<div class="ml-auto flex shrink-0 items-center gap-1">
				{#if actions}
					{@render actions()}
				{/if}
				{#if onBack}
					<IconButton
						class="shrink-0 max-md:size-11"
						data-testid={backTestId}
						label={backLabel}
						onclick={onBack}
					>
						<XIcon />
					</IconButton>
				{/if}
			</div>
		{/if}
	</div>
</Sidebar.Header>

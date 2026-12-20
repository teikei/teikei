<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import LinkIcon from '@lucide/svelte/icons/link';
	import { AppButton, IconButton } from '$lib/components/actions';
	import { SidebarShell } from '$lib/components/layout';
	import { Paragraph } from '$lib/components/typography';
	import { getPlaceIcon } from '$lib/utils/marker-icons';
	import EntryHeader from './EntryHeader.svelte';

	const { Story } = defineMeta({
		title: 'App/Entry Profile/EntryHeader',
		component: EntryHeader,
		tags: ['autodocs'],
		parameters: {
			layout: 'fullscreen',
			docs: {
				description: {
					component:
						'Shared header of the entry profile and the contact view: close control, entry icon and title, optional meta lines and actions.'
				}
			}
		}
	});

	const noop = () => {};
</script>

<Story name="With back and actions" asChild>
	<div class="relative h-64 bg-muted">
		<SidebarShell mode="detail">
			<EntryHeader
				icon={getPlaceIcon('Farm')}
				title="Hof Sonnenschein"
				backLabel="Zurück"
				backTestId="entry-detail-back"
				onBack={noop}
			>
				{#snippet meta()}
					<Paragraph size="small" muted>Hauptstraße 1, 10115 Berlin</Paragraph>
				{/snippet}
				{#snippet actions()}
					<AppButton variant="outline" onclick={noop}>Bearbeiten</AppButton>
					<IconButton label="Link kopieren" onclick={noop}>
						<LinkIcon />
					</IconButton>
				{/snippet}
			</EntryHeader>
		</SidebarShell>
	</div>
</Story>

<Story name="Without back" asChild>
	<div class="relative h-64 bg-muted">
		<SidebarShell mode="editor">
			<EntryHeader
				icon={getPlaceIcon('Initiative')}
				title="Solawi Initiative Leipzig"
				backLabel="Zurück"
				backTestId="entry-detail-back"
			/>
		</SidebarShell>
	</div>
</Story>

<Story name="Contact" asChild>
	<div class="relative h-64 bg-muted">
		<SidebarShell mode="task">
			<EntryHeader
				icon={getPlaceIcon('Farm')}
				title="Hof Sonnenschein"
				backLabel="Zurück zum Eintrag"
				backTestId="entry-contact-back"
				onBack={noop}
			/>
		</SidebarShell>
	</div>
</Story>

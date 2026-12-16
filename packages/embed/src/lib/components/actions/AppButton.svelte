<script lang="ts" module>
	import type { ButtonProps as PrimitiveButtonProps } from '$lib/components/ui/button';

	export type AppButtonVariant = 'default' | 'outline' | 'destructive' | 'ghost';
	export type AppButtonShape = 'default' | 'pill';

	export type AppButtonProps = Omit<PrimitiveButtonProps, 'variant' | 'size'> & {
		variant?: AppButtonVariant;
		/** Use 'pill' for map-floating chrome and buttons nested flush in rounded sidebar corners. */
		shape?: AppButtonShape;
	};
</script>

<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { cn } from '$lib/utils/tailwind';

	let {
		variant = 'default',
		shape = 'default',
		class: className,
		children,
		...restProps
	}: AppButtonProps = $props();
</script>

<Button
	{variant}
	size="default"
	class={cn(
		shape === 'pill' ? 'rounded-full' : 'rounded-lg',
		variant === 'outline' && 'border-input dark:hover:bg-muted',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</Button>

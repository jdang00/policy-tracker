<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { FileText, Home, Map } from '@lucide/svelte';

	const navigation = [
		{ href: '/', label: 'Home', icon: Home },
		{ href: '/map', label: 'Map', icon: Map },
		{ href: '/feed', label: 'Feed', icon: FileText }
	] as const;

	const isActive = (href: string) =>
		page.url.pathname === href ||
		(href === '/map' && page.url.pathname.startsWith('/states/')) ||
		(href !== '/' && page.url.pathname.startsWith(href));
</script>

<header
	class="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60"
>
	<div class="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
		<a href={resolve('/')} class="group flex min-w-0 items-center gap-3">
			<span
				aria-hidden="true"
				class="flex size-2 shrink-0 rounded-full bg-primary shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_18%,transparent)] transition-transform group-hover:scale-110"
			></span>
			<span class="truncate font-serif text-[1.05rem] font-medium tracking-tight">
				Optometric Policy Tracker
			</span>
		</a>

		<nav aria-label="Primary navigation" class="flex items-center gap-1">
			{#each navigation as item (item.href)}
				{@const active = isActive(item.href)}
				<a
					href={resolve(item.href)}
					aria-current={active ? 'page' : undefined}
					class={[
						'relative inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm transition-colors',
						active
							? 'text-foreground'
							: 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
					]}
				>
					<item.icon class="size-4" aria-hidden="true" />
					<span class="hidden sm:inline">{item.label}</span>
					{#if active}
						<span
							aria-hidden="true"
							class="absolute inset-x-3 -bottom-[9px] h-px bg-foreground sm:inset-x-3"
						></span>
					{/if}
				</a>
			{/each}
		</nav>
	</div>
</header>

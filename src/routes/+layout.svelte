<script lang="ts">
	import { PUBLIC_CONVEX_URL } from '$env/static/public';
	import { onNavigate } from '$app/navigation';
	import SiteHeader from '$lib/components/site-header.svelte';
	import SiteFooter from '$lib/components/site-footer.svelte';
	import { setupConvex } from 'convex-svelte';
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';

	setupConvex(PUBLIC_CONVEX_URL);

	onNavigate((navigation) => {
		if (!document.startViewTransition) {
			return;
		}

		if (
			sessionStorage.getItem('policy-tracker:state-transition') ||
			sessionStorage.getItem('policy-tracker:state-return-transition')
		) {
			return;
		}

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve(undefined);
				await navigation.complete;
			});
		});
	});

	let { children } = $props();
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
<div class="flex min-h-dvh flex-col">
	<SiteHeader />
	<main class="flex-1">
		{@render children()}
	</main>
	<SiteFooter />
</div>

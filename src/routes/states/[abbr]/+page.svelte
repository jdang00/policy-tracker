<script lang="ts">
	import { beforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { ArrowLeft, CalendarDays, MapPin } from '@lucide/svelte';
	import { onMount, tick } from 'svelte';
	import { useQuery } from 'convex-svelte';
	import { api } from '../../../../convex/_generated/api.js';
	import { getStateMetaByAbbr } from '$lib/state-catalog';
	import { animateOverlayToRect, waitForSettledLayout } from '$lib/state-transition';
	import { getStateFeature, getStatePath, getStateViewBox } from '$lib/us-atlas';

	const abbr = $derived(page.params.abbr ?? '');
	const stateQuery = useQuery(api.states.getByAbbr, () => (abbr ? { abbr } : 'skip'));
	const stateMeta = $derived(abbr ? getStateMetaByAbbr(abbr) : null);
	const stateFeature = $derived(stateMeta ? getStateFeature(stateMeta.fips) : null);
	const statePath = $derived(stateFeature ? getStatePath(stateFeature) : null);
	const stateViewBox = $derived(stateFeature ? getStateViewBox(stateFeature) : '0 0 975 610');
	const displayState = $derived(stateQuery.data ?? stateMeta);

	const statusLabels = {
		unknown: 'Needs review',
		limited: 'Limited scope',
		moderate: 'Moderate scope',
		broad: 'Broad scope'
	};

	let heroShape: HTMLDivElement | undefined = $state();
	let heroShapeVisible = $state(false);
	let returnTransitionCaptured = false;

	onMount(() => {
		void animateStateIntoHeader();
	});

	beforeNavigate((navigation) => {
		if (navigation.to?.url.pathname === '/map') {
			captureReturnTransition();
		}
	});

	const captureReturnTransition = () => {
		if (returnTransitionCaptured || !heroShape || !statePath) {
			return;
		}

		const path = heroShape.querySelector('path');

		if (!path) {
			return;
		}

		const d = path.getAttribute('d');
		const rect = path.getBoundingClientRect();
		const svgBounds = path.getBBox();

		if (!d || rect.width === 0 || rect.height === 0) {
			return;
		}

		returnTransitionCaptured = true;
		document.getElementById('policy-state-transition-overlay')?.remove();

		const overlay = document.createElement('div');
		overlay.id = 'policy-state-transition-overlay';
		overlay.style.position = 'fixed';
		overlay.style.left = `${rect.left}px`;
		overlay.style.top = `${rect.top}px`;
		overlay.style.width = `${rect.width}px`;
		overlay.style.height = `${rect.height}px`;
		overlay.style.zIndex = '100';
		overlay.style.pointerEvents = 'none';
		overlay.style.transformOrigin = 'top left';
		overlay.innerHTML = `
			<svg viewBox="${svgBounds.x} ${svgBounds.y} ${svgBounds.width} ${svgBounds.height}" aria-hidden="true" style="width: 100%; height: 100%; overflow: visible;">
				<path d="${d}" style="fill: color-mix(in oklch, var(--primary) 25%, transparent); stroke: var(--primary); stroke-width: 1.5; vector-effect: non-scaling-stroke;"></path>
			</svg>
		`;
		document.body.append(overlay);

		sessionStorage.setItem(
			'policy-tracker:state-return-transition',
			JSON.stringify({
				abbr: abbr.toLowerCase(),
				rect: {
					left: rect.left,
					top: rect.top,
					width: rect.width,
					height: rect.height
				},
				at: Date.now()
			})
		);
	};

	const animateStateIntoHeader = async () => {
		if (!heroShape) {
			return;
		}

		const overlay = document.getElementById('policy-state-transition-overlay');
		const rawTransition = sessionStorage.getItem('policy-tracker:state-transition');

		if (!rawTransition) {
			heroShapeVisible = true;
			overlay?.remove();
			return;
		}

		sessionStorage.removeItem('policy-tracker:state-transition');

		let transition: {
			abbr: string;
			rect: { left: number; top: number; width: number; height: number };
			at: number;
		};

		try {
			transition = JSON.parse(rawTransition);
		} catch {
			heroShapeVisible = true;
			overlay?.remove();
			return;
		}

		if (transition.abbr !== abbr.toLowerCase() || Date.now() - transition.at > 5000) {
			heroShapeVisible = true;
			overlay?.remove();
			return;
		}

		await tick();
		await waitForSettledLayout();

		const finalPath = heroShape.querySelector('path');

		if (!finalPath) {
			heroShapeVisible = true;
			overlay?.remove();
			return;
		}

		const finalRect = finalPath.getBoundingClientRect();

		if (finalRect.width === 0 || finalRect.height === 0) {
			heroShapeVisible = true;
			overlay?.remove();
			return;
		}

		if (overlay) {
			animateOverlayToRect(overlay, transition.rect, finalRect, {
				duration: 860,
				onSettle: () => {
					heroShapeVisible = true;
				}
			});

			return;
		}

		heroShapeVisible = true;

		const translateX = transition.rect.left - finalRect.left;
		const translateY = transition.rect.top - finalRect.top;
		const scaleX = transition.rect.width / finalRect.width;
		const scaleY = transition.rect.height / finalRect.height;

		heroShape.animate(
			[
				{
					transform: `translate(${translateX}px, ${translateY}px) scale(${scaleX}, ${scaleY})`,
					filter: 'drop-shadow(0 8px 18px rgb(0 0 0 / 0.16))'
				},
				{
					transform: 'translate(0, 0) scale(1, 1)',
					filter: 'drop-shadow(0 0 0 rgb(0 0 0 / 0))'
				}
			],
			{
				duration: 760,
				easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
			}
		);
	};
</script>

<svelte:head>
	<title>{abbr.toUpperCase()} | Policy Tracker</title>
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-5 pt-12 pb-24 sm:px-8 sm:pt-16">
	<a
		href={resolve('/map')}
		onclick={captureReturnTransition}
		class="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
	>
		<ArrowLeft class="size-4" aria-hidden="true" />
		Back to map
	</a>

	{#if !displayState}
		<div class="mt-10 border-t border-border pt-10">
			<p class="eyebrow">Not in catalog</p>
			<h1 class="mt-4 font-serif text-4xl tracking-[-0.02em]">State not found.</h1>
			<p class="mt-3 text-base text-muted-foreground">This state is not in the catalog yet.</p>
		</div>
	{:else}
		{@const state = displayState}
		<div class="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem] lg:items-end">
			<div>
				<div class="flex items-center gap-3">
					<span aria-hidden="true" class="hairline w-10"></span>
					<span class="eyebrow">State Profile &nbsp;/&nbsp; {state.region}</span>
				</div>
				<h1
					class="mt-6 font-serif text-5xl leading-[1.02] tracking-[-0.025em] text-balance text-foreground sm:text-6xl md:text-7xl"
				>
					{state.name}
				</h1>
				<p class="mt-6 max-w-prose text-lg leading-[1.65] text-muted-foreground">
					{'summary' in state ? state.summary : 'Loading live policy details from Convex…'}
				</p>
				<div class="mt-6 flex flex-wrap gap-2">
					{#if 'scopeStatus' in state}
						<span
							class="eyebrow inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1"
						>
							<span aria-hidden="true" class="size-1.5 rounded-full bg-primary"></span>
							{statusLabels[state.scopeStatus]}
						</span>
					{/if}
				</div>
			</div>

			<div
				bind:this={heroShape}
				class="relative min-h-56 origin-top-left overflow-hidden lg:min-h-64"
			>
				{#if statePath}
					<svg
						viewBox={stateViewBox}
						role="img"
						aria-label={`${state.name} map silhouette`}
						class={[
							'absolute inset-0 h-full w-full transition-opacity duration-300',
							heroShapeVisible ? 'opacity-100' : 'opacity-0'
						]}
					>
						<path
							d={statePath}
							class="fill-primary/15 stroke-primary stroke-[1.25]"
							vector-effect="non-scaling-stroke"
						/>
					</svg>
				{/if}
			</div>
		</div>

		{#if stateQuery.isLoading}
			<div class="mt-16 border-t border-border pt-10 text-sm text-muted-foreground">
				Loading state profile…
			</div>
		{:else if stateQuery.error}
			<div
				class="mt-16 border-t border-destructive/40 pt-10 text-sm text-destructive"
			>
				Unable to load this state profile from Convex.
			</div>
		{:else if stateQuery.data}
			{@const liveState = stateQuery.data}
			<div class="mt-16 grid gap-12 border-t border-border pt-12 lg:grid-cols-[1fr_20rem]">
				<div class="space-y-12">
					<dl class="grid grid-cols-1 gap-0 divide-y divide-border border-y border-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
						<div class="py-5 sm:px-6 sm:first:pl-0">
							<dt class="eyebrow flex items-center gap-2">
								<MapPin class="size-3.5" aria-hidden="true" />
								Region
							</dt>
							<dd class="mt-2 font-serif text-xl text-foreground">{liveState.region}</dd>
						</div>
						<div class="py-5 sm:px-6">
							<dt class="eyebrow flex items-center gap-2">
								<CalendarDays class="size-3.5" aria-hidden="true" />
								Last reviewed
							</dt>
							<dd class="mt-2 font-serif text-xl text-foreground">
								{liveState.lastReviewed ?? 'Not reviewed yet'}
							</dd>
						</div>
					</dl>

					<div>
						<p class="eyebrow">Scope summary</p>
						<p class="mt-4 max-w-prose text-lg leading-[1.7] text-foreground/90">
							{liveState.summary}
						</p>
					</div>
				</div>

				<aside class="lg:border-l lg:border-border lg:pl-8">
					<p class="eyebrow">Catalog</p>
					<dl class="mt-4 divide-y divide-border text-sm">
						<div class="flex justify-between gap-4 py-3">
							<dt class="text-muted-foreground">Abbreviation</dt>
							<dd class="font-mono text-foreground">{liveState.abbr}</dd>
						</div>
						<div class="flex justify-between gap-4 py-3">
							<dt class="text-muted-foreground">FIPS</dt>
							<dd class="font-mono text-foreground">{liveState.fips}</dd>
						</div>
						<div class="flex justify-between gap-4 py-3">
							<dt class="text-muted-foreground">Slug</dt>
							<dd class="font-mono text-foreground">{liveState.slug}</dd>
						</div>
					</dl>
				</aside>
			</div>
		{/if}
	{/if}
</section>

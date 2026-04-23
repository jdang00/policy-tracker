<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { animateOverlayToRect, waitForSettledLayout } from '$lib/state-transition';
	import { getStateCentroid, getStatePath, stateFeatures } from '$lib/us-atlas';
	import { onMount, tick } from 'svelte';
	import { useQuery } from 'convex-svelte';
	import { api } from '../../../convex/_generated/api.js';

	type ScopeStatus = 'unknown' | 'limited' | 'moderate' | 'broad';

	type StateRecord = {
		fips: string;
		abbr: string;
		name: string;
		scopeStatus: ScopeStatus;
		region: string;
		lastReviewed: string | null;
		trackedSources?: number;
		activeBills?: number;
		recentUpdates?: number;
	};

	const statesQuery = useQuery(api.states.list, {});

	const statusLabels: Record<ScopeStatus, string> = {
		unknown: 'Needs review',
		limited: 'Limited scope',
		moderate: 'Moderate scope',
		broad: 'Broad scope'
	};

	const statusClasses: Record<ScopeStatus, string> = {
		unknown: 'fill-muted stroke-background hover:fill-muted-foreground/25',
		limited: 'fill-amber-200 stroke-background hover:fill-amber-300',
		moderate: 'fill-sky-200 stroke-background hover:fill-sky-300',
		broad: 'fill-emerald-200 stroke-background hover:fill-emerald-300'
	};

	const statusSwatchClasses: Record<ScopeStatus, string> = {
		unknown: 'bg-muted',
		limited: 'bg-amber-200',
		moderate: 'bg-sky-200',
		broad: 'bg-emerald-200'
	};

	const labelPositionOverrides: Record<string, [number, number]> = {
		AK: [103, 526],
		CA: [93, 285],
		DE: [854, 252],
		FL: [760, 489],
		HI: [281, 566],
		ID: [198, 141],
		LA: [577, 464],
		MA: [898, 166],
		MD: [824, 258],
		MI: [669, 160],
		NH: [891, 135],
		NJ: [861, 224],
		RI: [907, 180],
		VT: [873, 130]
	};

	let mapShell: HTMLDivElement | undefined = $state();
	let hoveredState: StateRecord | null = $state(null);
	let hoverPosition = $state({ x: 16, y: 16 });
	let departingAbbr: string | null = $state(null);
	let returningAbbr: string | null = $state(null);
	let returnAnimationHandled = $state(false);

	const statesByFips = $derived.by(() => {
		const records: Record<string, StateRecord> = {};

		for (const state of statesQuery.data ?? []) {
			records[state.fips] = state;
		}

		return records;
	});

	const showStateCard = (state: StateRecord, event?: PointerEvent | FocusEvent) => {
		hoveredState = state;

		if (event instanceof PointerEvent && mapShell) {
			const bounds = mapShell.getBoundingClientRect();
			hoverPosition = {
				x: Math.min(Math.max(event.clientX - bounds.left + 16, 16), bounds.width - 272),
				y: Math.min(Math.max(event.clientY - bounds.top + 16, 16), bounds.height - 176)
			};
		}
	};

	const hideStateCard = () => {
		hoveredState = null;
	};

	onMount(() => {
		void animateStateBackToMap();
	});

	$effect(() => {
		if (statesQuery.data?.length && !returnAnimationHandled) {
			void animateStateBackToMap();
		}
	});

	const animateStateBackToMap = async () => {
		if (returnAnimationHandled || !statesQuery.data?.length) {
			return;
		}

		const rawTransition = sessionStorage.getItem('policy-tracker:state-return-transition');
		const overlay = document.getElementById('policy-state-transition-overlay');

		if (!rawTransition) {
			returnAnimationHandled = true;
			overlay?.remove();
			return;
		}

		let transition: {
			abbr: string;
			rect: { left: number; top: number; width: number; height: number };
			at: number;
		};

		try {
			transition = JSON.parse(rawTransition);
		} catch {
			returnAnimationHandled = true;
			sessionStorage.removeItem('policy-tracker:state-return-transition');
			overlay?.remove();
			return;
		}

		if (Date.now() - transition.at > 5000 || !overlay) {
			returnAnimationHandled = true;
			sessionStorage.removeItem('policy-tracker:state-return-transition');
			overlay?.remove();
			return;
		}

		await tick();
		await waitForSettledLayout();

		const targetPath = mapShell?.querySelector<SVGPathElement>(
			`path[data-state-abbr="${transition.abbr}"]`
		);

		if (!targetPath) {
			return;
		}

		const targetRect = targetPath.getBoundingClientRect();
		returningAbbr = transition.abbr;
		returnAnimationHandled = true;
		sessionStorage.removeItem('policy-tracker:state-return-transition');

		animateOverlayToRect(overlay, transition.rect, targetRect, {
			duration: 820,
			onSettle: () => {
				returningAbbr = null;
			}
		});
	};

	const isTransitioningState = (abbr: string) =>
		departingAbbr === abbr.toLowerCase() || returningAbbr === abbr.toLowerCase();

	const getLabelPosition = (state: StateRecord, centroid: [number, number]) =>
		labelPositionOverrides[state.abbr] ?? centroid;

	const captureStateTransition = async (state: StateRecord, event: MouseEvent) => {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}

		event.preventDefault();

		const link = event.currentTarget;

		if (!(link instanceof Element)) {
			return;
		}

		const path = link.querySelector('path');

		if (!path) {
			return;
		}

		const d = path.getAttribute('d');
		const rect = path.getBoundingClientRect();
		const svgBounds = path.getBBox();

		if (!d) {
			return;
		}

		departingAbbr = state.abbr.toLowerCase();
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
			'policy-tracker:state-transition',
			JSON.stringify({
				abbr: state.abbr.toLowerCase(),
				rect: {
					left: rect.left,
					top: rect.top,
					width: rect.width,
					height: rect.height
				},
				at: Date.now()
			})
		);

		await waitForSettledLayout(1);
		void goto(resolve(`/states/${state.abbr.toLowerCase()}`));
	};
</script>

<div bind:this={mapShell} class="relative rounded-xl border bg-card p-3 shadow-sm sm:p-4">
	<div class="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-base font-semibold">National map</h2>
			<p class="text-sm text-muted-foreground">Select a state to open its policy profile.</p>
		</div>

		<div class="flex flex-wrap gap-2 text-xs text-muted-foreground">
			{#each Object.entries(statusLabels) as [status, label] (status)}
				<span class="inline-flex items-center gap-1.5">
					<span class={['size-2.5 rounded-full border', statusSwatchClasses[status as ScopeStatus]]}
					></span>
					{label}
				</span>
			{/each}
		</div>
	</div>

	{#if statesQuery.isLoading}
		<div
			class="flex aspect-[975/610] items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground"
		>
			Loading state catalog...
		</div>
	{:else if statesQuery.error}
		<div
			class="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
		>
			Unable to load the state catalog from Convex.
		</div>
	{:else if !statesQuery.data?.length}
		<div class="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
			The Convex state catalog is empty. Run the seed mutation before using the map.
		</div>
	{:else}
		<svg
			viewBox="0 0 975 610"
			role="img"
			aria-label="Interactive map of the United States"
			class="h-auto w-full"
		>
			<g>
				{#each stateFeatures.features as stateFeature (stateFeature.id)}
					{@const state = statesByFips[String(stateFeature.id)]}
					{@const d = getStatePath(stateFeature)}
					{#if state && d}
						<a
							href={resolve(`/states/${state.abbr.toLowerCase()}`)}
							aria-label={`Open ${state.name} profile`}
							onfocus={(event) => showStateCard(state, event)}
							onblur={hideStateCard}
							onpointerenter={(event) => showStateCard(state, event)}
							onpointermove={(event) => showStateCard(state, event)}
							onpointerleave={hideStateCard}
							onclick={(event) => captureStateTransition(state, event)}
						>
							<path
								{d}
								data-state-abbr={state.abbr.toLowerCase()}
								class={[
									'cursor-pointer stroke-[1.25] transition-colors focus:outline-none',
									returningAbbr === state.abbr.toLowerCase() ? 'opacity-0' : 'opacity-100',
									statusClasses[state.scopeStatus]
								]}
							>
								<title>{state.name}: {statusLabels[state.scopeStatus]}</title>
							</path>
						</a>
					{:else if d}
						<path {d} class="fill-muted stroke-background stroke-[1.25]" aria-hidden="true" />
					{/if}
				{/each}
			</g>
			<g aria-hidden="true" class="pointer-events-none select-none">
				{#each stateFeatures.features as stateFeature (stateFeature.id)}
					{@const state = statesByFips[String(stateFeature.id)]}
					{@const centroid = getStateCentroid(stateFeature)}
					{#if state}
						{@const labelPosition = getLabelPosition(state, centroid)}
						<text
							x={labelPosition[0]}
							y={labelPosition[1]}
							dominant-baseline="middle"
							text-anchor="middle"
							class={[
								'fill-muted-foreground/55 text-[10px] font-semibold tracking-normal transition-opacity duration-150 ease-out',
								isTransitioningState(state.abbr) ? 'opacity-0' : 'opacity-100'
							]}
						>
							{state.abbr}
						</text>
					{/if}
				{/each}
			</g>
		</svg>
	{/if}

	{#if hoveredState}
		<div
			class="pointer-events-none absolute z-20 w-64 rounded-lg border bg-popover p-3 text-popover-foreground shadow-lg"
			style={`left: ${hoverPosition.x}px; top: ${hoverPosition.y}px;`}
		>
			<div class="flex items-start justify-between gap-3">
				<div>
					<p class="text-sm font-semibold">{hoveredState.name}</p>
					<p class="text-xs text-muted-foreground">{hoveredState.region}</p>
				</div>
				<span class="rounded-full border px-2 py-0.5 text-xs">
					{hoveredState.abbr}
				</span>
			</div>

			<div class="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
				<div class="rounded-md bg-muted p-2">
					<p class="font-semibold">{hoveredState.trackedSources ?? 0}</p>
					<p class="mt-0.5 text-muted-foreground">Sources</p>
				</div>
				<div class="rounded-md bg-muted p-2">
					<p class="font-semibold">{hoveredState.activeBills ?? 0}</p>
					<p class="mt-0.5 text-muted-foreground">Bills</p>
				</div>
				<div class="rounded-md bg-muted p-2">
					<p class="font-semibold">{hoveredState.recentUpdates ?? 0}</p>
					<p class="mt-0.5 text-muted-foreground">Updates</p>
				</div>
			</div>

			<div class="mt-3 flex items-center justify-between gap-3 text-xs">
				<span class="text-muted-foreground">Status</span>
				<span class="font-medium">{statusLabels[hoveredState.scopeStatus]}</span>
			</div>
			<div class="mt-1 flex items-center justify-between gap-3 text-xs">
				<span class="text-muted-foreground">Reviewed</span>
				<span class="font-medium">{hoveredState.lastReviewed ?? 'Pending'}</span>
			</div>
		</div>
	{/if}
</div>

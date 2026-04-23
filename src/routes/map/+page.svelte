<script lang="ts">
	import UsStateMap from '$lib/components/us-state-map.svelte';
</script>

<svelte:head>
	<title>Map &mdash; Optometric Policy Tracker</title>
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-5 pt-16 pb-24 sm:px-8 sm:pt-24">
	<div class="rise">
		<UsStateMap />
	</div>
</section>

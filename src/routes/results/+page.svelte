<script lang="ts">
	import { dateTime } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lengths = ['6', '5', '4', '3', '2', '1'] as const;
</script>

<h1 class="mb-4 text-xl font-bold">ຜົນອອກເລກ</h1>

{#if data.error}
	<p class="rounded-lg bg-red-50 p-3 text-sm text-red-800">{data.error.message}</p>
{/if}

<div class="space-y-3">
	{#each data.draws as d (d.drawId)}
		<section class="rounded-2xl border border-slate-200 bg-white p-4">
			<div class="flex items-center justify-between">
				<p class="font-bold">ງວດ {d.drawNumber ?? d.drawId}</p>
				<p class="text-xs text-slate-500">{dateTime(d.drawDate ?? d.closeTime)}</p>
			</div>
			{#if d.resultsPublished}
				<p class="mt-2 font-mono text-4xl font-bold tracking-[0.3em] text-red-600">
					{d.results['6'] ?? '------'}
				</p>
				<div class="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
					{#each lengths.slice(1) as n (n)}
						<span>{n} ໂຕ: <b class="font-mono">{d.results[n] ?? '-'}</b></span>
					{/each}
				</div>
			{:else}
				<p class="mt-2 text-sm text-slate-500">ຍັງບໍ່ອອກເລກ ({d.drawStatus ?? '-'})</p>
			{/if}
		</section>
	{/each}
</div>

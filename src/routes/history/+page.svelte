<script lang="ts">
	import StatusBadge from '#lib/StatusBadge.svelte';
	import { dateTime, kip } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lastPage = $derived(
		data.orders ? Math.max(0, Math.ceil(data.orders.total / data.orders.size) - 1) : 0
	);
</script>

<h1 class="mb-4 text-xl font-bold">ປະຫວັດການຊື້</h1>

<form method="GET" class="mb-4 flex gap-2">
	<input
		name="phone"
		value={data.phone}
		inputmode="numeric"
		placeholder="ເບີໂທ"
		class="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono"
	/>
	<button class="rounded-lg bg-slate-900 px-4 py-2 text-white">ຄົ້ນຫາ</button>
</form>

{#if data.error}
	<p class="rounded-lg bg-red-50 p-3 text-sm text-red-800">{data.error.message}</p>
{:else if data.orders}
	{#if data.orders.items.length === 0}
		<p class="text-sm text-slate-500">ຍັງບໍ່ມີອໍເດີສຳລັບເບີນີ້.</p>
	{:else}
		<ul class="space-y-2">
			{#each data.orders.items as o (o.orderId)}
				<li>
					<a
						href="/orders/{o.orderId}"
						class="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-red-300"
					>
						<div>
							<p class="font-mono text-sm">
								{o.lotlink.items?.map((i) => i.digit).join(', ') ||
									o.lotlink.billNumber ||
									o.orderId.slice(0, 8)}
							</p>
							<p class="text-xs text-slate-500">
								ງວດ {o.lotlink.drawNumber ?? '-'} · {dateTime(o.createdAt)}
							</p>
						</div>
						<div class="text-right">
							<p class="font-bold">{kip(o.amount)}</p>
							<StatusBadge status={o.status} />
						</div>
					</a>
				</li>
			{/each}
		</ul>
		<div class="mt-4 flex justify-between text-sm">
			{#if data.page > 0}<a class="text-red-600" href="?phone={data.phone}&page={data.page - 1}">
					← ໃໝ່ກວ່າ
				</a>{:else}<span></span>{/if}
			<span class="text-slate-400">ທັງໝົດ {data.orders.total}</span>
			{#if data.page < lastPage}<a
					class="text-red-600"
					href="?phone={data.phone}&page={data.page + 1}"
				>
					ເກົ່າກວ່າ →
				</a>{:else}<span></span>{/if}
		</div>
	{/if}
{/if}

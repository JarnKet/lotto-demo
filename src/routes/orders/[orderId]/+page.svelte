<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import StatusBadge from '#lib/StatusBadge.svelte';
	import { dateTime, kip, TERMINAL } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const order = $derived(data.order);
	const done = $derived(TERMINAL.includes(order.status));
	const payable = $derived(
		(order.status === 'RESERVED' || order.status === 'PAYMENT_INITIATED') &&
			new Date(order.expiresAt).getTime() > Date.now()
	);

	// While the order is still moving, read it back every 4 s. The page is the demo's "webhook".
	$effect(() => {
		if (done) return;
		const t = setInterval(() => invalidateAll(), 4_000);
		return () => clearInterval(t);
	});

	const WIN: Record<string, string> = {
		NOT_APPLICABLE: 'ບໍ່ມີປີ້ (ບໍ່ໄດ້ຈ່າຍ)',
		PENDING: 'ລໍຖ້າອອກເລກ',
		NO_WIN: 'ບໍ່ຖືກລາງວັນ',
		WON: '🎉 ຖືກລາງວັນ (ຍັງບໍ່ໄດ້ຈ່າຍລາງວັນ)',
		PAID: '🎉 ຖືກລາງວັນ ແລະ ຈ່າຍແລ້ວ'
	};
</script>

<div class="space-y-4">
	{#if data.fromCheckout && order.status === 'COMPLETED'}
		<div class="rounded-2xl bg-emerald-600 p-5 text-white">
			<p class="text-2xl font-bold">✅ ຊຳລະສຳເລັດ</p>
			<p class="mt-1 text-sm opacity-90">ປີ້ຫວຍຖືກຢືນຢັນທີ່ Lotlink ແລ້ວ.</p>
		</div>
	{/if}

	<section class="rounded-2xl border border-slate-200 bg-white p-5">
		<div class="flex flex-wrap items-start justify-between gap-2">
			<div>
				<p class="text-xs text-slate-500">ອໍເດີ</p>
				<p class="font-mono text-sm break-all">{order.orderId}</p>
			</div>
			<StatusBadge status={order.status} />
		</div>

		<dl class="mt-4 grid grid-cols-2 gap-3 text-sm">
			<div>
				<dt class="text-slate-500">ຍອດຈ່າຍ</dt>
				<dd class="text-lg font-bold">{kip(order.amount)}</dd>
			</div>
			<div>
				<dt class="text-slate-500">ຂໍຊື້</dt>
				<dd>
					{kip(order.requestedAmount)}{#if order.partial}<span class="ml-1 text-amber-700">
							(ໄດ້ບາງສ່ວນ)
						</span>{/if}
				</dd>
			</div>
			<div>
				<dt class="text-slate-500">ງວດ</dt>
				<dd>{order.lotlink.drawNumber ?? '-'}</dd>
			</div>
			<div>
				<dt class="text-slate-500">ເລກບິນ Lotlink</dt>
				<dd class="font-mono">{order.lotlink.billNumber ?? '-'}</dd>
			</div>
			<div>
				<dt class="text-slate-500">ທະນາຄານ</dt>
				<dd>{order.payment?.bankCode ?? order.bankCode ?? '-'}</dd>
			</div>
			<div>
				<dt class="text-slate-500">ໝົດເວລາຈ່າຍ</dt>
				<dd>{dateTime(order.expiresAt)}</dd>
			</div>
			<div>
				<dt class="text-slate-500">ຜົນລາງວັນ</dt>
				<dd>
					{WIN[order.winStatus] ?? order.winStatus}{#if order.win?.net}
						· {kip(order.win.net)}{/if}
				</dd>
			</div>
			<div>
				<dt class="text-slate-500">agentOrderRef</dt>
				<dd class="font-mono text-xs break-all">{order.agentOrderRef}</dd>
			</div>
		</dl>

		{#if order.lotlink.items?.length}
			<table class="mt-4 w-full text-sm">
				<thead class="text-left text-slate-500">
					<tr>
						<th class="py-1">ເລກ</th><th class="text-right">ຂໍ</th><th class="text-right">ໄດ້</th>
					</tr>
				</thead>
				<tbody>
					{#each order.lotlink.items as item, i (i)}
						<tr class="border-t border-slate-100">
							<td class="py-1.5 font-mono text-lg tracking-widest">{item.digit}</td>
							<td class="text-right">{kip(item.requested)}</td>
							<td class={['text-right', item.confirmed !== item.requested && 'text-amber-700']}>
								{kip(item.confirmed)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}

		<div class="mt-5 flex flex-wrap gap-2">
			{#if payable && order.checkoutUrl}
				<a
					href={order.checkoutUrl}
					class="rounded-xl bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-700"
				>
					ໄປຈ່າຍເງິນ →
				</a>
			{/if}
			<button
				onclick={() => invalidateAll()}
				class="rounded-xl border border-slate-300 px-4 py-2.5 hover:bg-slate-50"
			>
				ໂຫຼດສະຖານະໃໝ່
			</button>
			<a href="/" class="rounded-xl border border-slate-300 px-4 py-2.5 hover:bg-slate-50">ຊື້ໃໝ່</a>
		</div>
		{#if !done}<p class="mt-2 text-xs text-slate-400">ອັບເດດອັດຕະໂນມັດທຸກ 4 ວິນາທີ ຈົນກວ່າອໍເດີຈະຈົບ.</p>{/if}
	</section>

	<section class="rounded-2xl border border-slate-200 bg-white p-5">
		<h2 class="font-bold">ເສັ້ນທາງສະຖານະ</h2>
		<ol class="mt-3 space-y-2 text-sm">
			{#each order.events as ev (ev.id)}
				<li class="flex flex-wrap items-center gap-2">
					<span class="w-36 shrink-0 text-xs text-slate-500">{dateTime(ev.occurredAt)}</span>
					{#if ev.fromStatus}<span class="font-mono text-xs text-slate-400">
							{ev.fromStatus} →
						</span>{/if}
					<StatusBadge status={ev.toStatus} />
					{#if ev.reason}<span class="text-xs text-slate-500">{ev.reason}</span>{/if}
				</li>
			{/each}
		</ol>
	</section>

	{#if order.payments.length}
		<section class="rounded-2xl border border-slate-200 bg-white p-5">
			<h2 class="font-bold">ການຊຳລະ</h2>
			<ul class="mt-3 space-y-2 text-sm">
				{#each order.payments as p (p.paymentId)}
					<li class="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-2">
						<span>{p.bankCode} · <span class="font-mono text-xs">{p.bankTxnRef}</span></span>
						<span>
							{kip(p.amount)} · {p.status}{#if p.paidAt}
								· {dateTime(p.paidAt)}{/if}
						</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<details class="rounded-2xl border border-slate-200 bg-white p-5 text-xs">
		<summary class="cursor-pointer text-sm font-semibold">JSON ເຕັມ (ສຳລັບ debug)</summary>
		<pre class="mt-3 overflow-x-auto">{JSON.stringify(order, null, 2)}</pre>
	</details>
</div>

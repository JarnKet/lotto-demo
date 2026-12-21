<script lang="ts">
	import { untrack } from 'svelte';
	import { fromAction } from 'svelte/attachments';
	import { enhance } from '$app/forms';
	import { dateTime, kip } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Line = { digit: string; amount: string };
	const initialLines = (): Line[] =>
		form?.lines?.length ? form.lines.map((l) => ({ ...l })) : [{ digit: '', amount: '1000' }];

	// Seeded once from the server; after that the inputs own these values.
	let lines = $state<Line[]>(untrack(initialLines));
	let phone = $state(untrack(() => form?.phone ?? data.phone ?? ''));
	let lang = $state(untrack(() => form?.lang ?? 'lo'));
	let submitting = $state(false);

	const total = $derived(lines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0));
	const sellable = $derived(data.configured && (data.draw?.sellable ?? false));

	function randomDigit(i: number) {
		const len = 2 + Math.floor(Math.random() * 5); // 2–6 digits
		lines[i].digit = Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');
	}
</script>

<section class="mb-6 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 p-5 text-white shadow">
	<p class="text-sm opacity-80">ງວດປັດຈຸບັນ (ຫວຍພັດທະນາ · productType 1)</p>
	{#if data.draw}
		<div class="mt-1 flex flex-wrap items-end justify-between gap-2">
			<p class="text-3xl font-bold">ງວດ {data.draw.drawNumber}</p>
			<span
				class={[
					'rounded-full px-3 py-1 text-xs font-semibold',
					data.draw.sellable ? 'bg-white/20' : 'bg-black/30'
				]}
			>
				{data.draw.sellable ? 'ເປີດຂາຍ' : `ປິດຂາຍ (${data.draw.drawStatus})`}
			</span>
		</div>
		<p class="mt-2 text-sm opacity-90">ປິດຂາຍ: {dateTime(data.draw.closeTime)} (ເວລາລາວ)</p>
	{:else if data.drawError}
		<p class="mt-2 text-sm">ໂຫຼດງວດບໍ່ໄດ້: {data.drawError.message}</p>
	{:else}
		<p class="mt-2 text-sm opacity-80">—</p>
	{/if}
</section>

<form
	method="POST"
	action="?/buy"
	class="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
	{@attach fromAction(enhance, () => () => {
		submitting = true;
		return async ({ result, update }) => {
			// The checkout page lives on LotlinkPay's domain: leave the app for it.
			if (result.type === 'redirect' && /^https?:/.test(result.location)) {
				window.location.href = result.location;
				return;
			}
			await update({ reset: false });
			submitting = false;
		};
	})}
>
	<h1 class="text-xl font-bold">ຊື້ຫວຍ</h1>

	<label class="block">
		<span class="text-sm font-semibold">ເບີໂທຜູ້ຊື້</span>
		<input
			name="phone"
			bind:value={phone}
			inputmode="numeric"
			autocomplete="tel"
			placeholder="20xxxxxxxx"
			required
			class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-lg focus:border-red-500 focus:outline-none"
		/>
		<span class="text-xs text-slate-500">ສົ່ງເປັນ customerId. ຖ້າຖືກລາງວັນ, BCEL ໂອນເຂົ້າບັນຊີທີ່ຈ່າຍ.</span>
	</label>

	<div>
		<div class="flex items-center justify-between">
			<span class="text-sm font-semibold">ເລກ ແລະ ຈຳນວນເງິນ (ກີບ)</span>
			{#if lines.length < 5}
				<button
					type="button"
					class="text-sm text-red-600 hover:underline"
					onclick={() => lines.push({ digit: '', amount: '1000' })}
				>
					+ ເພີ່ມເລກ
				</button>
			{/if}
		</div>
		<div class="mt-2 space-y-2">
			{#each lines as line, i (i)}
				<div class="flex gap-2">
					<input
						name="digit"
						bind:value={line.digit}
						inputmode="numeric"
						maxlength="6"
						placeholder="123456"
						aria-label="ເລກທີ {i + 1}"
						class="w-0 flex-[3] rounded-lg border border-slate-300 px-3 py-2 font-mono text-xl tracking-widest focus:border-red-500 focus:outline-none"
					/>
					<input
						name="amount"
						bind:value={line.amount}
						inputmode="numeric"
						placeholder="1000"
						aria-label="ຈຳນວນເງິນເລກທີ {i + 1}"
						class="w-0 flex-[2] rounded-lg border border-slate-300 px-3 py-2 text-right font-mono focus:border-red-500 focus:outline-none"
					/>
					<button
						type="button"
						title="ສຸ່ມເລກ"
						class="rounded-lg border border-slate-300 px-3 hover:bg-slate-50"
						onclick={() => randomDigit(i)}
					>
						🎲
					</button>
					{#if lines.length > 1}
						<button
							type="button"
							title="ລຶບ"
							class="rounded-lg border border-slate-300 px-3 text-slate-500 hover:bg-slate-50"
							onclick={() => lines.splice(i, 1)}
						>
							✕
						</button>
					{/if}
				</div>
			{/each}
		</div>
	</div>

	<fieldset class="flex items-center gap-4 text-sm">
		<legend class="sr-only">ພາສາໜ້າຊຳລະ</legend>
		<span class="font-semibold">ພາສາໜ້າຊຳລະ:</span>
		<label class="flex items-center gap-1">
			<input type="radio" name="lang" value="lo" bind:group={lang} /> ລາວ
		</label>
		<label class="flex items-center gap-1">
			<input type="radio" name="lang" value="en" bind:group={lang} /> English
		</label>
	</fieldset>

	{#if form?.error}
		<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
			<p>{form.error}</p>
			{#if form.code}<p class="mt-1 font-mono text-xs opacity-70">code: {form.code}</p>{/if}
			{#if form.agentOrderRef}
				<p class="mt-1 font-mono text-xs opacity-70">agentOrderRef: {form.agentOrderRef}</p>
			{/if}
		</div>
	{/if}

	<div class="flex items-center justify-between border-t border-slate-100 pt-4">
		<div>
			<p class="text-xs text-slate-500">ລວມ</p>
			<p class="text-2xl font-bold">{kip(total)}</p>
		</div>
		<button
			disabled={!sellable || submitting}
			class="rounded-xl bg-red-600 px-6 py-3 font-bold text-white shadow hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300"
		>
			{submitting ? 'ກຳລັງຈອງ...' : 'ຈອງ ແລະ ໄປຈ່າຍເງິນ →'}
		</button>
	</div>
	<p class="text-xs text-slate-500">
		ກົດແລ້ວລະບົບຈະຈອງເລກທີ່ Lotlink ຜ່ານ LotlinkPay ແລ້ວພາໄປໜ້າຊຳລະຂອງ LotlinkPay. ຖ້າບໍ່ຈ່າຍພາຍໃນເວລາ,
		ອໍເດີຈະຖືກຍົກເລີກ ແລະ ບໍ່ມີການຕັດເງິນ.
	</p>
</form>

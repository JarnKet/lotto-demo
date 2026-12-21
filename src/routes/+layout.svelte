<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const links = [
		{ href: '/', label: 'ຊື້ຫວຍ' },
		{ href: '/history', label: 'ປະຫວັດ' },
		{ href: '/results', label: 'ຜົນອອກເລກ' }
	];
</script>

<svelte:head>
	<title>Lotto Demo · ທົດລອງຊຳລະ LotlinkPay</title>
	<meta name="robots" content="noindex, nofollow" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Noto+Sans+Lao+Looped:wght@400;600;700&display=swap"
		rel="stylesheet"
	/>
	<link
		rel="icon"
		href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🎟️</text></svg>"
	/>
</svelte:head>

{#if data.env.host && !data.env.isUat}
	<div class="bg-red-700 px-4 py-2 text-center text-sm font-semibold text-white">
		⚠️ ເວັບນີ້ຊີ້ໄປຫາ PRODUCTION ({data.env.host}). ອໍເດີຈະຈອງປີ້ຫວຍຈິງທີ່ Lotlink ແລະ ຕັດເງິນຈິງ.
	</div>
{:else if data.env.host}
	<div class="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900">
		ໂໝດທົດລອງ (UAT) · {data.env.host}
	</div>
{/if}

<header class="border-b border-slate-200 bg-white">
	<div class="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
		<a href="/" class="flex items-center gap-2 font-bold">
			<span class="text-2xl">🎟️</span>
			<span>Lotto Demo</span>
		</a>
		<nav class="flex gap-1 text-sm">
			{#each links as link (link.href)}
				<a
					href={link.href}
					class={[
						'rounded-lg px-3 py-1.5',
						page.url.pathname === link.href
							? 'bg-slate-900 text-white'
							: 'text-slate-600 hover:bg-slate-100'
					]}
				>
					{link.label}
				</a>
			{/each}
			{#if data.gateEnabled}
				<form method="POST" action="/logout">
					<button class="rounded-lg px-3 py-1.5 text-slate-400 hover:bg-slate-100">ອອກ</button>
				</form>
			{/if}
		</nav>
	</div>
</header>

<main class="mx-auto max-w-3xl px-4 py-6">
	{#if !data.configured}
		<div class="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
			<p class="font-semibold">ຍັງບໍ່ໄດ້ຕັ້ງຄ່າ</p>
			<p class="mt-1">
				ໃສ່ <code>LP_BASE_URL</code>, <code>LP_KEY_ID</code> ແລະ <code>LP_SECRET</code> ໃນ Environment
				Variables ຂອງ host ແລ້ວ redeploy.
			</p>
		</div>
	{/if}
	{@render children()}
</main>

<footer class="mx-auto max-w-3xl px-4 pb-10 text-xs text-slate-400">
	ເວັບທົດລອງສຳລັບທົດສອບການຊຳລະຜ່ານ LotlinkPay ເທົ່ານັ້ນ. ບໍ່ແມ່ນເວັບຂາຍຫວຍທາງການ.
</footer>

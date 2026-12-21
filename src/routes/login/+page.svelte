<script lang="ts">
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<form
	method="POST"
	class="mx-auto mt-10 max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
>
	<h1 class="text-xl font-bold">ເຂົ້າສູ່ລະບົບ</h1>
	<p class="text-sm text-slate-500">ເວັບທົດລອງນີ້ໃຊ້ key ຂອງ agent ຈິງ, ຈຶ່ງຕ້ອງມີລະຫັດຜ່ານ.</p>
	<input type="hidden" name="next" value={data.next} />
	<input
		name="password"
		type="password"
		required
		autocomplete="current-password"
		placeholder="ລະຫັດຜ່ານ"
		class="w-full rounded-lg border border-slate-300 px-3 py-2"
	/>
	{#if form?.error}<p class="text-sm text-red-700">{form.error}</p>{/if}
	<button class="w-full rounded-xl bg-red-600 py-2.5 font-bold text-white hover:bg-red-700">
		ເຂົ້າ
	</button>
</form>

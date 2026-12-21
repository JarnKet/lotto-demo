<script lang="ts">
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<div class="rounded-2xl border border-slate-200 bg-white p-5">
	<h1 class="text-xl font-bold">ກັບມາຈາກໜ້າຊຳລະ</h1>
	<p class="mt-2 text-sm text-slate-600">
		ບໍ່ມີ orderId ໃນລິ້ງກັບຄືນ. ເບິ່ງອໍເດີໄດ້ທີ່ <a class="text-red-600 underline" href="/history">ປະຫວັດ</a>.
	</p>
	<pre class="mt-3 overflow-x-auto rounded bg-slate-50 p-3 text-xs">{JSON.stringify(
			data.query,
			null,
			2
		)}</pre>
</div>

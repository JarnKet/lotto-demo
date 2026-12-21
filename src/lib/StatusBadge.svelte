<script lang="ts">
	import { statusInfo } from './format';

	let { status }: { status: string } = $props();
	const info = $derived(statusInfo(status));
</script>

<span class={['inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', info.tone]}>
	{info.label}
</span>

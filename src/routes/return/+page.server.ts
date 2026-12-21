import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/**
 * Where LotlinkPay's checkout sends the buyer back. It appends
 * ?agentOrderRef=…&orderId=…&status=…&action=done|back to the returnUrl we gave it.
 * The query is only a hint: the order page reads the real status back from LotlinkPay.
 */
export const load: PageServerLoad = ({ url }) => {
	const orderId = url.searchParams.get('orderId');
	if (orderId) {
		const action = url.searchParams.get('action') ?? '';
		redirect(
			303,
			`/orders/${encodeURIComponent(orderId)}?from=checkout&action=${encodeURIComponent(action)}`
		);
	}
	return { query: Object.fromEntries(url.searchParams) };
};

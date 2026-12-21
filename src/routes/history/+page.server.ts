import { isConfigured, describeError, lotlinkpay } from '#lib/server/lotlinkpay.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, cookies }) => {
	const phone = (url.searchParams.get('phone') ?? cookies.get('lotto_phone') ?? '').replace(
		/\D/g,
		''
	);
	const page = Math.max(0, Number(url.searchParams.get('page')) || 0);
	if (!phone || !isConfigured()) return { phone, page, orders: null, error: null };
	try {
		return { phone, page, orders: await lotlinkpay.customerOrders(phone, page), error: null };
	} catch (e) {
		return { phone, page, orders: null, error: describeError(e) };
	}
};

import { error } from '@sveltejs/kit';
import { describeError, lotlinkpay, LotlinkPayError } from '#lib/server/lotlinkpay.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	try {
		const order = await lotlinkpay.getOrder(params.orderId);
		return {
			order,
			fromCheckout: url.searchParams.get('from') === 'checkout',
			action: url.searchParams.get('action')
		};
	} catch (e) {
		if (e instanceof LotlinkPayError && e.code === 'ORDER_NOT_FOUND') error(404, 'ບໍ່ພົບອໍເດີນີ້');
		error(502, describeError(e).message);
	}
};

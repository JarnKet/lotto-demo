import { configured, describeError, lotlinkpay } from '#lib/server/lotlinkpay.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	if (!configured) return { draws: [], error: null };
	try {
		return { draws: (await lotlinkpay.drawResults(1, 10)).items, error: null };
	} catch (e) {
		return { draws: [], error: describeError(e) };
	}
};

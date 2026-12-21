import { isConfigured, environment } from '#lib/server/lotlinkpay.ts';
import { gateEnabled } from '#lib/server/auth.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => {
	// Only the hostname is sent to the browser; the key and the secret never are.
	return { configured: isConfigured(), env: environment(), gateEnabled: gateEnabled() };
};

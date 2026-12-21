import { bindings, defineConfig } from 'cf/config';

/**
 * Cloudflare Worker for lotto.jarnket.com.
 *
 * Only non-secret settings live here, because this repository is public. Set the secrets
 * LP_KEY_ID, LP_SECRET and DEMO_PASSWORD on the Worker in the Cloudflare dashboard
 * (Settings > Variables and Secrets, type "Secret"); deploys keep them.
 */
export default defineConfig({
	worker: {
		name: 'lotto-demo',
		compatibilityDate: '2026-12-16',
		domains: ['lotto.jarnket.com'],
		observability: { enabled: true },
		env: {
			// UAT. Changing this to https://pay.lotlink.la reserves REAL tickets and moves REAL money.
			LP_BASE_URL: bindings.text('https://uatlotlinkpay.lotlink.la')
		}
	}
});

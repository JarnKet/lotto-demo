import { bindings, defineConfig } from 'cf/config';

/**
 * Cloudflare Worker for lotto.jarnket.com.
 *
 * Deployed: only non-secret settings live here, because this repository is public. Set the
 * secrets LP_KEY_ID, LP_SECRET and DEMO_PASSWORD on the Worker in the Cloudflare dashboard
 * (Settings > Variables and Secrets, type "Secret"); deploys keep them.
 *
 * `npm run dev`: no bindings, so every setting, LP_BASE_URL included, comes from `.env`. That
 * lets the site point at a LotlinkPay running on this machine (http://localhost:8090).
 */
export default defineConfig((ctx) => ({
	worker: {
		name: 'lotto-demo',
		compatibilityDate: '2026-12-16',
		domains: ['lotto.jarnket.com'],
		observability: { enabled: true },
		env:
			ctx.mode === 'development'
				? {}
				: {
						// UAT. https://pay.lotlink.la would reserve REAL tickets and move REAL money.
						LP_BASE_URL: bindings.text('https://uatlotlinkpay.lotlink.la')
					}
	}
}));

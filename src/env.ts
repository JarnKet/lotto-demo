import { defineEnvVars } from '@sveltejs/kit/env';

/** Treat an unset or blank variable as "not configured" instead of failing the build. */
const optional = (value: string | undefined) => (value?.trim() ? value.trim() : undefined);

/**
 * Every variable here is server-only (`$app/env/private`). None of them ever reaches the browser,
 * and none of them belongs in git: set them in the host's environment settings.
 */
export const variables = defineEnvVars({
	LP_BASE_URL: {
		description:
			'LotlinkPay agent API, without /v1. UAT: https://uatlotlinkpay.lotlink.la. Production reserves REAL tickets.',
		schema: (value) => optional(value)?.replace(/\/+$/, '')
	},
	LP_KEY_ID: {
		description: 'Agent API key id (X-LP-Key-Id). Not secret, but keep it out of git anyway.',
		schema: optional
	},
	LP_SECRET: {
		description: 'Agent API secret that signs every request. Server only. Never commit it.',
		schema: optional
	},
	DEMO_PASSWORD: {
		description: 'Password that gates the whole site. Leave empty only for local development.',
		schema: optional
	}
});

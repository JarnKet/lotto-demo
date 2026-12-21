import { createHmac, timingSafeEqual } from 'node:crypto';
import { DEMO_PASSWORD } from '$app/env/private';

export const AUTH_COOKIE = 'lotto_auth';

/** The gate is on whenever DEMO_PASSWORD is set. */
export const gateEnabled = Boolean(DEMO_PASSWORD);

/** Cookie value derived from the password, so changing the password logs everyone out. */
export function authToken(): string {
	return createHmac('sha256', DEMO_PASSWORD ?? '')
		.update('lotto-demo-session-v1')
		.digest('hex');
}

export function passwordMatches(input: string): boolean {
	const a = createHmac('sha256', 'cmp').update(input).digest();
	const b = createHmac('sha256', 'cmp')
		.update(DEMO_PASSWORD ?? '')
		.digest();
	return timingSafeEqual(a, b);
}

export function tokenMatches(cookie: string | undefined): boolean {
	if (!cookie) return false;
	const a = Buffer.from(cookie);
	const b = Buffer.from(authToken());
	return a.length === b.length && timingSafeEqual(a, b);
}

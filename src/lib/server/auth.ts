import { DEMO_PASSWORD } from '$app/env/private';
import { constantTimeEqual, hmacSha256Hex } from './crypto.ts';

export const AUTH_COOKIE = 'lotto_auth';

/** The gate is on whenever DEMO_PASSWORD is set. */
export const gateEnabled = () => Boolean(DEMO_PASSWORD);

/** Cookie value derived from the password, so changing the password logs everyone out. */
export function authToken(): Promise<string> {
	return hmacSha256Hex(DEMO_PASSWORD ?? '', 'lotto-demo-session-v1');
}

export async function passwordMatches(input: string): Promise<boolean> {
	// Hash both sides first so the comparison never leaks the password's length.
	const [a, b] = await Promise.all([
		hmacSha256Hex('cmp', input),
		hmacSha256Hex('cmp', DEMO_PASSWORD ?? '')
	]);
	return constantTimeEqual(a, b);
}

export async function tokenMatches(cookie: string | undefined): Promise<boolean> {
	if (!cookie) return false;
	return constantTimeEqual(cookie, await authToken());
}

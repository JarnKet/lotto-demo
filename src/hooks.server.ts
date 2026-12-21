import type { Handle } from '@sveltejs/kit/hooks';
import { AUTH_COOKIE, gateEnabled, tokenMatches } from '#lib/server/auth.ts';

const OPEN_PATHS = ['/login'];

/** Password gate: the site can sell tickets with the agent's key, so it is never left open. */
export const handle: Handle = async ({ event, resolve }) => {
	const open = OPEN_PATHS.includes(event.url.pathname);
	if (gateEnabled() && !open && !(await tokenMatches(event.cookies.get(AUTH_COOKIE)))) {
		const next = event.url.pathname + event.url.search;
		return new Response(null, {
			status: 303,
			headers: { location: `/login?next=${encodeURIComponent(next)}` }
		});
	}
	const response = await resolve(event);
	response.headers.set('X-Robots-Tag', 'noindex, nofollow');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return response;
};

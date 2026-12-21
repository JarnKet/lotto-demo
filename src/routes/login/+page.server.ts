import { fail, redirect } from '@sveltejs/kit';
import { AUTH_COOKIE, authToken, gateEnabled, passwordMatches } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

/** Only same-site paths, so the login page cannot be used as an open redirect. */
const safeNext = (next: string | null) =>
	next && next.startsWith('/') && !next.startsWith('//') ? next : '/';

export const load: PageServerLoad = ({ url }) => {
	if (!gateEnabled()) redirect(303, '/');
	return { next: safeNext(url.searchParams.get('next')) };
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		if (!(await passwordMatches(String(form.get('password') ?? '')))) {
			return fail(401, { error: 'ລະຫັດຜ່ານບໍ່ຖືກ' });
		}
		cookies.set(AUTH_COOKIE, await authToken(), {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: 60 * 60 * 24 * 30
		});
		redirect(303, safeNext(String(form.get('next') ?? '/')));
	}
};

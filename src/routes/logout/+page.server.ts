import { redirect } from '@sveltejs/kit';
import { AUTH_COOKIE } from '#lib/server/auth.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: ({ cookies }) => {
		cookies.delete(AUTH_COOKIE, { path: '/' });
		redirect(303, '/login');
	}
};

import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { configured, describeError, lotlinkpay, type Order } from '#lib/server/lotlinkpay.ts';
import type { Actions, PageServerLoad } from './$types';

const PHONE_COOKIE = 'lotto_phone';
const MAX_LINES = 5;

export const load: PageServerLoad = async ({ cookies }) => {
	const phone = cookies.get(PHONE_COOKIE) ?? '';
	if (!configured) return { phone, draw: null, drawError: null };
	try {
		return { phone, draw: await lotlinkpay.latestDraw(1), drawError: null };
	} catch (e) {
		return { phone, draw: null, drawError: describeError(e) };
	}
};

export const actions: Actions = {
	buy: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const phone = String(form.get('phone') ?? '').replace(/\D/g, '');
		const lang = form.get('lang') === 'en' ? 'en' : 'lo';
		const digits = form.getAll('digit').map((v) => String(v).trim());
		const amounts = form.getAll('amount').map((v) => String(v).replace(/[,\s]/g, ''));

		const lines = digits.map((digit, i) => ({ digit, amount: amounts[i] ?? '' }));
		const values = {
			phone,
			lang,
			lines,
			code: null as string | null,
			agentOrderRef: null as string | null
		};

		if (!/^\d{8,10}$/.test(phone)) {
			return fail(400, { ...values, error: 'ເບີໂທຕ້ອງເປັນຕົວເລກ 8–10 ຫຼັກ (ເຊັ່ນ 20xxxxxxxx ຫຼື 92598866)' });
		}

		const items: Array<{ digit: string; amount: number }> = [];
		for (const line of lines) {
			if (!line.digit && !line.amount) continue;
			if (!/^\d{1,6}$/.test(line.digit)) {
				return fail(400, { ...values, error: `ເລກ "${line.digit}" ຕ້ອງເປັນຕົວເລກ 1–6 ຫຼັກ` });
			}
			const amount = Number(line.amount);
			if (!Number.isSafeInteger(amount) || amount <= 0) {
				return fail(400, {
					...values,
					error: `ຈຳນວນເງິນຂອງເລກ ${line.digit} ຕ້ອງເປັນກີບເຕັມ ແລະ ຫຼາຍກວ່າ 0`
				});
			}
			items.push({ digit: line.digit, amount });
		}
		if (items.length === 0) {
			return fail(400, { ...values, error: 'ໃສ່ຢ່າງໜ້ອຍ 1 ເລກ' });
		}
		if (items.length > MAX_LINES) {
			return fail(400, { ...values, error: `ສູງສຸດ ${MAX_LINES} ເລກຕໍ່ອໍເດີ` });
		}

		cookies.set(PHONE_COOKIE, phone, { path: '/', maxAge: 60 * 60 * 24 * 90, httpOnly: true });

		// Our own sale id, created BEFORE the call. It is LotlinkPay's idempotency key: the client
		// retries timeouts with this same value, so one click can never sell two tickets.
		const agentOrderRef = `DEMO-${randomUUID()}`;

		let order: Order;
		try {
			order = await lotlinkpay.createOrder({
				agentOrderRef,
				customerId: phone,
				productType: 1,
				items,
				// LotlinkPay appends ?agentOrderRef=&orderId=&status=&action= to this.
				returnUrl: `${url.origin}/return`,
				lang
			});
		} catch (e) {
			const err = describeError(e);
			return fail(502, { ...values, error: err.message, code: err.code, agentOrderRef });
		}

		// Hand the buyer to LotlinkPay's hosted checkout. We never draw the payment screen ourselves.
		// The checkout is on LotlinkPay's own domain, so this redirect is external by design.
		if (order.checkoutUrl && /^https?:\/\//.test(order.checkoutUrl)) {
			redirect(303, order.checkoutUrl, { external: true });
		}
		redirect(303, `/orders/${encodeURIComponent(order.orderId)}`);
	}
};

import { createHash, createHmac } from 'node:crypto';
import { LP_BASE_URL, LP_KEY_ID, LP_SECRET } from '$app/env/private';

/**
 * A small client for the LotlinkPay agent API.
 *
 * Every request is signed with HMAC-SHA256 over five newline-separated fields:
 *
 *   keyId \n timestampMillis \n METHOD \n pathWithQuery \n sha256hex(body)
 *
 * and sent with the headers X-LP-Key-Id, X-LP-Timestamp and X-LP-Signature. The body is
 * serialised once, and the same string is both hashed and sent.
 *
 * This file is server-only (`$lib/server`), so the secret can never be bundled for the browser.
 */

export type OrderStatus =
	| 'PENDING'
	| 'RESERVED'
	| 'PAYMENT_INITIATED'
	| 'PAID'
	| 'COMPLETED'
	| 'EXPIRING'
	| 'CANCELLED'
	| 'REFUNDING'
	| 'REFUNDED'
	| 'REFUND_REQUIRED'
	| 'FAILED';

export interface Draw {
	drawId: number;
	drawNumber: string;
	productType: number;
	closeTime: string;
	cancelTime: string;
	drawStatus: string;
	sellable: boolean;
}

export interface Bank {
	code: string;
	name: string;
	logoUrl: string | null;
}

export interface Order {
	orderId: string;
	status: OrderStatus;
	productType: number;
	requestedAmount: string;
	amount: string;
	partial: boolean;
	lotlink: {
		billNumber: string | null;
		drawId: number | null;
		drawNumber: string | null;
		clientrefno: string | null;
		items?: Array<{ digit: string; requested: string; confirmed: string; note?: string | null }>;
	};
	expiresAt: string;
	createdAt: string;
	bankCode: string | null;
	checkoutUrl?: string;
}

export interface Payment {
	paymentId: string;
	bankCode: string;
	bankTxnRef: string;
	amount: string;
	status: 'INITIATED' | 'PAID' | 'FAILED' | 'EXPIRED' | 'REVERSED';
	paidAt: string | null;
	createdAt: string;
}

export interface OrderDetail extends Order {
	agentOrderRef: string;
	currency: string;
	payment: Payment | null;
	payments: Payment[];
	winStatus: 'NOT_APPLICABLE' | 'PENDING' | 'NO_WIN' | 'WON' | 'PAID';
	win: { gross: string | null; net: string | null } | null;
	events: Array<{
		id: number;
		fromStatus: OrderStatus | null;
		toStatus: OrderStatus;
		reason: string | null;
		occurredAt: string;
	}>;
}

export interface DrawResult {
	drawId: number;
	drawNumber: string | null;
	productType: number;
	drawDate: string | null;
	closeTime: string | null;
	drawStatus: string | null;
	results: Record<'1' | '2' | '3' | '4' | '5' | '6', string | null>;
	resultsPublished: boolean;
}

export interface Page<T> {
	items: T[];
	page: number;
	size: number;
	total: number;
}

export interface CreateOrderRequest {
	agentOrderRef: string;
	customerId: string;
	productType: 1;
	items: Array<{ digit: string; amount: number }>;
	returnUrl?: string;
	lang?: 'lo' | 'en';
}

/** Every refusal arrives as {"error":{"code","message","details"}}. status 0 = no answer at all. */
export class LotlinkPayError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
		readonly details?: unknown
	) {
		super(message);
		this.name = 'LotlinkPayError';
	}

	/** Timeouts, network drops, 429 and 5xx may succeed on a retry with the SAME body. */
	get retryable(): boolean {
		return this.status === 0 || this.status === 429 || this.status >= 500;
	}
}

/** True when all three settings exist. The UI shows a setup notice otherwise. */
export const configured = Boolean(LP_BASE_URL && LP_KEY_ID && LP_SECRET);

/**
 * What the site is pointed at, for the banner. Anything that is not obviously UAT or local is
 * treated as production, because production reserves real tickets at Lotlink.
 */
export function environment(): { host: string | null; isUat: boolean } {
	if (!LP_BASE_URL) return { host: null, isUat: true };
	const host = new URL(LP_BASE_URL).host;
	const isUat = /(^|[.-])uat|localhost|127\.0\.0\.1|\.local(:|$)/i.test(host);
	return { host, isUat };
}

const sha256Hex = (s: string) => createHash('sha256').update(s).digest('hex');

function sign(method: string, path: string, body: string, timestamp: number): string {
	const payload = [LP_KEY_ID, String(timestamp), method.toUpperCase(), path, sha256Hex(body)].join(
		'\n'
	);
	return createHmac('sha256', LP_SECRET!).update(payload).digest('hex');
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function send<T>(method: string, path: string, body: string): Promise<T> {
	const timestamp = Date.now();
	const headers: Record<string, string> = {
		Accept: 'application/json',
		'X-LP-Key-Id': LP_KEY_ID!,
		'X-LP-Timestamp': String(timestamp),
		'X-LP-Signature': sign(method, path, body, timestamp)
	};
	if (body) headers['Content-Type'] = 'application/json';

	let res: Response;
	try {
		res = await fetch(`${LP_BASE_URL}${path}`, {
			method,
			headers,
			body: body || undefined,
			// A sale waits on Lotlink, so do not cut this short.
			signal: AbortSignal.timeout(15_000)
		});
	} catch (e) {
		const why = e instanceof Error && e.name === 'TimeoutError' ? 'timed out' : 'unreachable';
		throw new LotlinkPayError(0, 'NETWORK', `LotlinkPay ${method} ${path} ${why}`);
	}

	const text = await res.text();
	let json: unknown = null;
	try {
		json = text ? JSON.parse(text) : null;
	} catch {
		/* not JSON; handled below */
	}
	if (!res.ok) {
		const env = (json as { error?: { code?: unknown; message?: unknown; details?: unknown } })
			?.error;
		throw new LotlinkPayError(
			res.status,
			typeof env?.code === 'string' ? env.code : `HTTP_${res.status}`,
			typeof env?.message === 'string' ? env.message : res.statusText || 'Request failed',
			env?.details
		);
	}
	if (json === null && text) {
		throw new LotlinkPayError(502, 'BAD_RESPONSE', 'LotlinkPay returned a non-JSON body');
	}
	return json as T;
}

/** Signs and sends, retrying only retryable failures, always with the identical body. */
async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
	if (!configured) {
		throw new LotlinkPayError(
			0,
			'NOT_CONFIGURED',
			'LP_BASE_URL, LP_KEY_ID and LP_SECRET are not all set'
		);
	}
	const payload = body === undefined ? '' : JSON.stringify(body);
	let last: LotlinkPayError | undefined;
	for (let attempt = 0; attempt <= 2; attempt++) {
		if (attempt > 0) await sleep(1_000 * 2 ** (attempt - 1) * (0.5 + Math.random()));
		try {
			return await send<T>(method, path, payload);
		} catch (e) {
			if (!(e instanceof LotlinkPayError) || !e.retryable) throw e;
			last = e;
		}
	}
	throw last;
}

function qs(q: Record<string, string | number | undefined>): string {
	const p = new URLSearchParams();
	for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') p.set(k, String(v));
	const s = p.toString();
	return s ? `?${s}` : '';
}

export const lotlinkpay = {
	latestDraw: (productType = 1) => call<Draw>('GET', `/v1/draws/${productType}`),
	banks: async () => (await call<{ banks: Bank[] }>('GET', '/v1/banks')).banks,
	/** Idempotent on agentOrderRef: a retry with the same ref returns the first order. */
	createOrder: (req: CreateOrderRequest) => call<Order>('POST', '/v1/orders', req),
	getOrder: (orderId: string) =>
		call<OrderDetail>('GET', `/v1/orders/${encodeURIComponent(orderId)}`),
	customerOrders: (customerId: string, page = 0) =>
		call<Page<Order>>('GET', `/v1/orders${qs({ customerId, page, size: 20 })}`),
	drawResults: (productType = 1, limit = 10) =>
		call<{ productType: number; items: DrawResult[] }>(
			'GET',
			`/v1/draws/${productType}/results${qs({ limit })}`
		)
};

/** A short, human message for an error, in Lao, with the stable code kept for debugging. */
export function describeError(e: unknown): { code: string; message: string } {
	if (!(e instanceof LotlinkPayError)) {
		console.error(e);
		return { code: 'UNKNOWN', message: 'ເກີດຂໍ້ຜິດພາດທີ່ບໍ່ຄາດຄິດ' };
	}
	const lao: Record<string, string> = {
		NOT_CONFIGURED: 'ເວັບນີ້ຍັງບໍ່ໄດ້ຕັ້ງຄ່າ LP_BASE_URL, LP_KEY_ID, LP_SECRET',
		NETWORK: 'ຕິດຕໍ່ LotlinkPay ບໍ່ໄດ້ (timeout ຫຼື ເຄືອຂ່າຍ)',
		UNAUTHORIZED: 'ລາຍເຊັນບໍ່ຖືກ: ກວດ key id / secret ແລະ ໂມງຂອງເຊີບເວີ (±300 ວິນາທີ)',
		VALIDATION: 'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ',
		DRAW_CLOSED: 'ງວດນີ້ປິດຂາຍແລ້ວ',
		SOLD_OUT: 'ເລກທີ່ເລືອກຂາຍໝົດແລ້ວ, ບໍ່ມີອໍເດີຖືກສ້າງ',
		LOTLINK_REJECTED: 'Lotlink ປະຕິເສດການຂາຍ',
		LOTLINK_TIMEOUT: 'Lotlink ຕອບຊ້າເກີນໄປ',
		ORDER_NOT_FOUND: 'ບໍ່ພົບອໍເດີນີ້'
	};
	return { code: e.code, message: `${lao[e.code] ?? 'LotlinkPay ປະຕິເສດ'}: ${e.message}` };
}

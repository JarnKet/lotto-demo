/** Shared display helpers (safe for the browser: no secrets here). */

export const kip = (amount: string | number | null | undefined) =>
	amount === null || amount === undefined || amount === ''
		? '-'
		: `${Number(amount).toLocaleString('en-US')} ₭`;

export const dateTime = (iso: string | null | undefined) =>
	iso
		? new Date(iso).toLocaleString('en-GB', {
				timeZone: 'Asia/Vientiane',
				dateStyle: 'medium',
				timeStyle: 'short'
			})
		: '-';

const STATUS: Record<string, { label: string; tone: string }> = {
	PENDING: { label: 'ລໍຖ້າ', tone: 'bg-slate-100 text-slate-700' },
	RESERVED: { label: 'ຈອງແລ້ວ ລໍຖ້າຈ່າຍ', tone: 'bg-sky-100 text-sky-800' },
	PAYMENT_INITIATED: { label: 'ກຳລັງຈ່າຍ', tone: 'bg-indigo-100 text-indigo-800' },
	PAID: { label: 'ຈ່າຍແລ້ວ ກຳລັງຢືນຢັນ', tone: 'bg-teal-100 text-teal-800' },
	COMPLETED: { label: 'ສຳເລັດ', tone: 'bg-emerald-100 text-emerald-800' },
	EXPIRING: { label: 'ກຳລັງໝົດເວລາ', tone: 'bg-amber-100 text-amber-800' },
	CANCELLED: { label: 'ຍົກເລີກ (ບໍ່ຕັດເງິນ)', tone: 'bg-slate-200 text-slate-700' },
	REFUNDING: { label: 'ກຳລັງຄືນເງິນ', tone: 'bg-amber-100 text-amber-800' },
	REFUNDED: { label: 'ຄືນເງິນແລ້ວ', tone: 'bg-slate-200 text-slate-700' },
	REFUND_REQUIRED: { label: 'ຕ້ອງຄືນເງິນ (ແຈ້ງຜູ້ດູແລ)', tone: 'bg-red-100 text-red-800' },
	FAILED: { label: 'ລົ້ມເຫຼວ', tone: 'bg-red-100 text-red-800' }
};

export const statusInfo = (status: string) =>
	STATUS[status] ?? { label: status, tone: 'bg-slate-100 text-slate-700' };

export const TERMINAL = ['COMPLETED', 'CANCELLED', 'REFUNDED', 'REFUND_REQUIRED', 'FAILED'];

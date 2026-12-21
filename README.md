# Lotto Demo

A small lottery-selling site that acts as a **test agent** for
[LotlinkPay](https://uatlotlinkpay.lotlink.la): pick numbers, reserve them, pay on LotlinkPay's
hosted checkout, and watch the order reach `COMPLETED`.

It exists to test the payment flow end to end. It is not an official lottery site.

Live: https://lotto.jarnket.com (password protected)

## Flow

```
browser ──form──► this server ──signed POST /v1/orders──► LotlinkPay ──► Lotlink (reserve)
   ▲                  │                                       │
   │                  └── 303 to order.checkoutUrl ───────────┘
   │
   └── LotlinkPay checkout ──pay with bank──► returns to /return?orderId=…&status=…
                                                   └► /orders/{id}: reads the order back (GET /v1/orders/{id})
```

- `src/lib/server/lotlinkpay.ts` signs every request with HMAC-SHA256
  (`keyId \n timestamp \n METHOD \n path \n sha256(body)`), headers `X-LP-Key-Id`,
  `X-LP-Timestamp`, `X-LP-Signature`. It only runs on the server.
- Each sale gets a fresh `agentOrderRef` (`DEMO-<uuid>`) **before** the call. Retries on a
  timeout or 5xx reuse the same ref, so one click can never sell two tickets.
- The order page polls `GET /v1/orders/{id}` every 4 s until a terminal status. A real agent
  would use the notifier socket and a database instead; this demo keeps no database at all.
  History comes from `GET /v1/orders?customerId=…`.

## Pages

| Path | What |
|---|---|
| `/` | Current draw, buy form (up to 5 numbers) |
| `/orders/{orderId}` | Order status, items, payments, event trail, raw JSON |
| `/return` | Where the checkout sends the buyer back |
| `/history` | Orders by phone number |
| `/results` | Recent draw results |
| `/login` | Password gate (`DEMO_PASSWORD`) |

## Configuration

All settings are **server-only** environment variables (`src/env.ts`). None reaches the browser,
and none belongs in git. See `.env.example`.

| Variable | |
|---|---|
| `LP_BASE_URL` | `https://uatlotlinkpay.lotlink.la` for testing. A production URL reserves real tickets; the site shows a red banner when it is not pointed at UAT. |
| `LP_KEY_ID` | Agent API key id |
| `LP_SECRET` | Agent API secret |
| `DEMO_PASSWORD` | Password for the whole site. Always set it on a public deployment. |

## Develop

```sh
npm install
cp .env.example .env   # fill in
npm run dev
npm run check
```

Stack: SvelteKit 3, Svelte 5, Tailwind 4, `@sveltejs/adapter-vercel` (region `sin1`).

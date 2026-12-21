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
- Signing uses Web Crypto (`src/lib/server/crypto.ts`), so it runs on Cloudflare Workers
  without the `nodejs_compat` flag.
- The order page polls `GET /v1/orders/{id}` every 4 s until a terminal status. A real agent
  would use the notifier socket and a database instead; this demo keeps no database at all.
  History comes from `GET /v1/orders?customerId=…`.

## Pages

| Path                | What                                                 |
| ------------------- | ---------------------------------------------------- |
| `/`                 | Current draw, buy form (up to 5 numbers)             |
| `/orders/{orderId}` | Order status, items, payments, event trail, raw JSON |
| `/return`           | Where the checkout sends the buyer back              |
| `/history`          | Orders by phone number                               |
| `/results`          | Recent draw results                                  |
| `/login`            | Password gate (`DEMO_PASSWORD`)                      |

## Configuration

All settings are **server-only** (`src/env.ts`). None reaches the browser, and no secret belongs
in git: this repository is public.

| Variable        | Where                                 |                                                                                                                             |
| --------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `LP_BASE_URL`   | `cloudflare.config.ts` (text binding) | `https://uatlotlinkpay.lotlink.la`. A production URL reserves real tickets; the site shows a red banner when it is not UAT. |
| `LP_KEY_ID`     | Cloudflare dashboard, type **Secret** | Agent API key id                                                                                                            |
| `LP_SECRET`     | Cloudflare dashboard, type **Secret** | Agent API secret                                                                                                            |
| `DEMO_PASSWORD` | Cloudflare dashboard, type **Secret** | Password for the whole site. Always set it.                                                                                 |

Secrets are set on the Worker under **Settings > Variables and Secrets** and survive every deploy.

## Deploy (Cloudflare Workers)

The Worker is `lotto-demo`, served on the custom domain `lotto.jarnket.com` (declared in
`cloudflare.config.ts`, so the DNS record is created on deploy).

Workers Builds (Cloudflare dashboard, connected to this repo) builds every push to `main`:

- Build command: `npm run build`
- Deploy command: `npm run deploy` (`cf deploy --prebuilt --force`; `--force` lets CI deploy over settings changed in the dashboard)

By hand: `npm run build && npx cf login && npm run deploy`.

## Develop

```sh
npm install
cp .env.example .env   # fill in; .env is gitignored
npm run dev            # http://localhost:5173
npm run check
```

In dev mode `cloudflare.config.ts` declares no bindings, so every setting, `LP_BASE_URL`
included, comes from `.env`.

### Test the payment without a Lotlink draw

LotlinkPay can stand in for Lotlink with an always-open draw (`LOTLINK_MODE=mock`). Run it on the
same machine, then point this site at it:

```sh
# in the lotlinkpay repo
cd deploy && LOTLINK_MODE=mock docker compose up -d --build

# in this repo, .env:
LP_BASE_URL=http://localhost:8090
LP_KEY_ID=lp_test_la001        # DEV_SEED's agent LA001
LP_SECRET=dev-secret-la001
DEMO_PASSWORD=
```

The seeded agent has the FAKE bank (pays itself after a few seconds) and BCEL One on BCEL's
published test merchant. Tickets are fake; the bank payment is whatever the chosen bank does.

Stack: SvelteKit 3, Svelte 5, Tailwind 4, `@sveltejs/adapter-cloudflare` 10 (Workers + static
assets), `cf` CLI.

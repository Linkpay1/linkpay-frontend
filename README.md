# LinkPay Frontend

Next.js frontend for LinkPay.

## Local setup

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

Backend: run the Django project in `/home/moenga/linkpay/backend` (port 8000).
Make sure it is running at `http://127.0.0.1:8000` (or set `NEXT_PUBLIC_API_BASE_URL`).

## Environment variables

Create `.env.local`:

```bash
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

For production, set this to your deployed backend URL.

## Important

- The backend must be running and migrated before logging in.
- Create an account with Register, or use demo credentials if your backend has seed data.
- Protected pages redirect to `/login` when no token is found.

## Stellar Testnet demo (responsive)

- `/stellar` — public page showing real Stellar Testnet transactions (amount, asset, sender/recipient
  labels, status, date/time, transaction hash + explorer links), participants, and network status.
  Falls back to `public/stellar-demo.json` snapshot if the backend is unavailable.
- `/participants/{id}` — simple participant profile + transaction history.
- `/stellar/pay` — responsive Freighter wallet onboarding, participant or merchant recipient selection,
  XLM/Testnet review, signed payment submission, success/pending/error states, and Stellar Expert links.

To use the payment flow, install the Freighter browser extension, switch it to Stellar Testnet, and fund
the connected account with the Testnet Friendbot. Private keys remain in Freighter; the frontend builds and
submits the signed transaction through the public Testnet Horizon endpoint.

Backend seeds evidence with `python manage.py seed_stellar_demo`. Local dev API base is set in
`.env.development.local` (`NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`).

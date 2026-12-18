# slotbook-typescript

An appointment booking system in TypeScript (Node 20 or newer), as three npm workspaces.

| Package | Job |
| --- | --- |
| `packages/core` | Domain: providers, services, opening hours, free slots, bookings, cancellation policy |
| `packages/api` | Express API: signed tokens, input validation, rate limit |
| `packages/worker` | Reminders and an outbox with retries |

```bash
npm ci
npm run build
npm test
TOKEN_SECRET=local-only-secret-of-32-characters npm start dgbfhnm
```

# Bar System Frontend

React single-page application for the Bar System worker, management, and guest experiences.

## Run locally

```bash
npm install
npm run dev
```

## Verify changes

```bash
npm run lint
npm run build
```

## Current development adapters

The files in `src/api/` simulate backend behavior while the real endpoints are being built. Page components call these adapter functions rather than reading local storage or mock data directly.

For analytics response contracts and required source data, see:

- [PRODUCT_ANALYTICS_BACKEND_HANDOFF.md](./PRODUCT_ANALYTICS_BACKEND_HANDOFF.md)
- [EMPLOYEE_ANALYTICS_BACKEND_HANDOFF.md](./EMPLOYEE_ANALYTICS_BACKEND_HANDOFF.md)

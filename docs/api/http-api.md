# HTTP API

## Health
- `GET /health` returns `{ "status": "ok" }`

## Products
- `GET /products`
  - Requires `Authorization: Bearer <token>`
  - Returns products from Postgres

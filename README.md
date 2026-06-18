# BookVerse Frontend

React/Vite frontend cho BookVerse. Backend Spring Boot chạy riêng ở `../backend/bookstore` và expose API dưới prefix `/api`.

## Chay local

```bash
npm install
cp .env.example .env
npm run dev
```

Mac/Linux va Windows PowerShell deu dung duoc luong tren. Neu backend khong chay o port 8080, sua:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

## Lenh kiem tra

```bash
npm run lint
npm run build
```

## Quy uoc API

- Goi API qua `src/services/api.js`, khong tao axios rieng trong page.
- Page chi goi path sau `/api`, vi `VITE_API_BASE_URL` da co `/api`.
- Backend tra `{ code, message, data }`; API client da tu boc `data`.
- Neu can endpoint moi, doi chieu Swagger backend truoc khi code FE.

## Plan frontend

Xem `docs/FRONTEND-TEAM-PLAN.md`.

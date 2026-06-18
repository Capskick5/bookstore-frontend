# Frontend Team Plan

Muc tieu cua FE hien tai la co mot luong demo end-to-end chay chac, khong phai lam day du tat ca man hinh dep hoan hao.

## Khung chung do Lead giu

- Routing trong `src/router/AppRouter.jsx`.
- Layout/Navbar trong `src/components/`.
- API client trong `src/services/api.js`.
- Auth state trong `src/context/AuthContext.jsx`.
- Cart state trong `src/context/CartContext.jsx`.
- Bien moi truong API: `VITE_API_BASE_URL=http://localhost:8080/api`.

Tat ca thanh vien phai dung `api` tu `src/services/api.js`. Khong tu tao `axios.create()` rieng trong page.

## Chia viec theo nguoi

| Nguoi | Man hinh FE | API lien quan | Done khi |
| --- | --- | --- | --- |
| P1 Cuong | Login, Register, Profile | `/auth/login`, `/auth/register`, `/auth/me`, `/auth/me/password`, `/auth/me/addresses` | Dang nhap/lay profile/doi mat khau/dia chi chay voi backend that |
| P2 Binh | Catalog, Book detail, Review | `/books`, `/books/{id}`, `/books/{id}/reviews` | Xem sach, tim/loc, xem chi tiet, danh gia chay voi data backend |
| P3 Khang | Cart, Checkout, Orders | `/cart`, `/cart/items`, `/orders/checkout`, `/orders` | Them gio, checkout, xem lich su don hang chay end-to-end |
| P4 Phat | Admin | `/admin/books`, `/admin/categories`, `/admin/orders`, `/admin/users`, `/admin/stats`, `/admin/vouchers` | Admin quan ly du lieu chinh tu UI, khong can dung Swagger |
| P5 | Chatbot | `/ai/chat`, `/ai/conversations` | Chatbot gui tin nhan qua Spring Boot, hien cau tra loi va nguon |
| Lead | FE shell, merge, demo flow | Tat ca API can cho demo | Login -> catalog -> cart -> checkout -> admin -> chatbot khong vo flow |

## Route hien co

- `/`: catalog/home.
- `/login`: dang nhap.
- `/register`: dang ky.
- `/cart`: gio hang.
- `/checkout`: thanh toan, can dang nhap.
- `/profile`: ho so, can dang nhap.
- `/orders`: lich su don hang, can dang nhap.
- `/admin`: dashboard admin, can role ADMIN.

Neu them route moi, them vao `src/router/AppRouter.jsx` va thong bao Lead de tranh trung path.

## Quy uoc response

Backend tra response dang:

```json
{
  "code": 200,
  "message": "OK",
  "data": {}
}
```

`src/services/api.js` da tu unwrap, nen trong page dung:

```js
const response = await api.get('/auth/me');
setUser(response.data);
```

Khong dung `response.data.data` trong page, tru khi endpoint backend thuc su tra long data dac biet.

## Uu tien demo

1. Login bang `admin@example.com / adminpassword123` va `test@example.com / password123`.
2. Catalog hien sach tu backend, khong chi mock.
3. Them sach vao gio.
4. Checkout tao order.
5. Admin quan ly sach/danh muc don gian.
6. Chatbot goi duoc API neu RAG kip.

## Definition of Done cho moi man hinh

- Chay `npm run lint` xanh.
- Chay `npm run build` xanh.
- Khong hard-code API host trong page.
- Khong them mock fallback moi neu backend endpoint da co.
- Co loading/error state toi thieu.
- Test bang browser voi backend local dang chay.

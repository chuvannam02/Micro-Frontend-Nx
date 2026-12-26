# Micro frontend: Nx 14 + Angular 13

Shell, `products`, `cart` và `orders` là bốn app riêng, ghép lại trong trình duyệt bằng **Webpack Module Federation**. Bản tương ứng dùng Angular 21 nằm ở `../angular-21`, phần so sánh ở `../SO-SANH.md`.

## Chạy

Cần **Node 16.10 trở lên trong dòng 16** (Angular 13 không hỗ trợ chính thức Node 22).

```powershell
nvm use 16.14.0
npm ci
npm start
```

| App | Địa chỉ | Vai trò |
|---|---|---|
| shell | http://localhost:4130 | Khung ngoài, menu, định tuyến |
| products | http://localhost:4131 | Danh sách, chi tiết và đánh giá sản phẩm |
| cart | http://localhost:4132 | Giỏ hàng, nút đặt hàng |
| orders | http://localhost:4133 | Đơn hàng đã đặt |

Thử nhanh:

1. Mở shell, bấm "Thêm vào giỏ". Số trên menu của shell tăng dù nút nằm trong `products`.
2. Vào Giỏ hàng, bấm "Đặt hàng", rồi mở Đơn hàng. Đơn hiện ở `orders` dù nút nằm trong `cart`.

Các lệnh khác: `npm run build`, `npm test`, `npm run lint`.

## Luồng hoạt động

```
shell/src/main.ts
  1. fetch assets/module-federation.manifest.json   -> biết địa chỉ các remote
  2. setRemoteDefinitions(...)
  3. import('./bootstrap')                          -> Angular khởi động
Mở /products
  4. loadRemoteModule('products', './Module')
  5. tải remoteEntry.mjs, dùng chung Angular với shell
  6. RemoteEntryModule gắn vào router của shell
```

## Các app nói chuyện với nhau thế nào

Các app không import nhau. Chúng cùng dùng hai thư viện trong `libs/shared`:

| Thư viện | Bên ghi | Bên đọc |
|---|---|---|
| `@shop/cart-state` | `products` (thêm hàng), `cart` (xoá hàng, xoá hết sau khi đặt) | `cart`, shell (số trên menu) |
| `@shop/order-state` | `cart` (nút "Đặt hàng") | `orders` |

ESLint giữ ranh giới này. Mỗi project có hai tag trong `project.json`: `scope:` cho biết thuộc phần nào, `type:` cho biết là loại gì. Luật nằm ở `depConstraints` trong `.eslintrc.json`. Ví dụ `cart` import thư viện của `products` thì `npm run lint` báo lỗi.

## Đã dựng như thế nào

| Bước | Lệnh | Vì sao |
|---|---|---|
| 1 | `npx create-nx-workspace@14.1.9 angular-13 --preset=angular --appName=shell --npmScope=shop --style=scss --nxCloud=false --skipGit` | 14.1.9 là bản Nx cuối hỗ trợ Angular 13 |
| 2 | `npx nx g @nrwl/angular:remote products --port=4131` (tương tự với `cart`, cổng 4132) | Tạo app và cấu hình webpack để expose `./Module` |
| 3 | `npx nx g @nrwl/angular:setup-mfe shell --mfeType=host --port=4130` | Biến shell thành host, tách `main.ts` và `bootstrap.ts` |
| 4 | `npx nx g @nrwl/angular:library cart-state --directory=shared --importPath=@shop/cart-state` | State dùng chung nằm trong một thư viện |
| 5 | `npm i -D -E webpack@5.76.1` | Xem mục lỗi bên dưới |
| 6 | Chuyển shell sang dynamic federation | Một remote sập không kéo cả shell sập theo |

## Thêm tính năng

**Vào remote đã có** (đa số trường hợp), ví dụ trang đánh giá trong `products`:

1. `npx nx g @nrwl/angular:library feature-reviews --directory=products --importPath=@shop/products-feature-reviews --tags=scope:products,type:feature`. Thiếu tag thì lint báo lỗi khi thư viện này import thư viện khác.
2. Viết component, khai báo trong `ReviewsModule` cùng route con, export trong `src/index.ts`.
3. Thêm route `loadChildren` vào `apps/products/src/app/remote-entry/entry.module.ts`.
4. `npx nx affected --target=test` rồi `npx nx build products`. Chỉ cần deploy `products`.

**Tạo remote mới**. Đây là các bước đã dùng để tạo `orders`. Làm app khác thì thay tên và dùng cổng kế tiếp (4134):

1. `npx nx g @nrwl/angular:remote orders --host=shell --port=4133 --style=scss --e2eTestRunner=none --tags=scope:orders,type:app`. `--host=shell` tự thêm `orders` vào manifest và route của shell.
2. Trong `apps/shell/src/app/app.module.ts`, đổi route vừa sinh thành `{ path: 'orders', loadChildren: remote('orders') }` để có trang thay thế khi `orders` sập. Xoá `apps/shell/src/remotes.d.ts` vừa sinh (không dùng).
3. Thêm link menu trong `apps/shell/src/app/app.component.html`.
4. Thay nội dung mẫu trong `apps/orders/src/app/remote-entry`.
5. Trong `package.json`, thêm `orders` vào script `start` và **tăng `--parallel` lên 4**. Nếu giữ 3, shell không bao giờ khởi động.
6. Trong `.eslintrc.json`, thêm luật cho `scope:orders` vào `depConstraints`, giống dòng của `scope:cart`.
7. Deploy `orders` trước, shell sau.

## Lỗi hay gặp

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| `Cannot read properties of undefined (reading 'tap')` khi build | Có hai bản webpack. Angular CLI 13.3 cần đúng 5.76.1, còn `@nrwl/angular` nhận bản mới hơn. Giữ nguyên dòng ghim `webpack` trong `package.json` |
| Console báo `Cannot use 'import.meta' outside a module` ở chế độ dev | Đến từ `styles.js`, không ảnh hưởng chức năng. Bản production không có |
| Một remote sập làm shell trắng trang | Xảy ra khi liệt kê remote trong `module-federation.config.js` (static). Repo này dùng dynamic nên không gặp |
| `npm start` chạy nhưng shell không lên | `--parallel` nhỏ hơn số app. `serve` không tự kết thúc nên app xếp sau phải chờ mãi |

# Micro frontend: Nx 22 + Angular 21

Shell, `products` và `cart` là ba app riêng, ghép lại trong trình duyệt bằng **Native Federation** (ES module và import map). Bản tương ứng dùng Angular 13 nằm ở `../angular-13`, phần so sánh ở `../SO-SANH.md`.

## Chạy

Cần **Node 20.19+, 22.12+ hoặc 24**.

```powershell
nvm use 22.12.0
npm ci
npm start
```

| App      | Địa chỉ               | Vai trò                       |
| -------- | --------------------- | ----------------------------- |
| shell    | http://localhost:4210 | Khung ngoài, menu, định tuyến |
| products | http://localhost:4211 | Danh sách sản phẩm, đánh giá  |
| cart     | http://localhost:4212 | Giỏ hàng                      |

Thử nhanh: mở shell, bấm "Thêm vào giỏ". Số trên menu của shell tăng dù nút nằm trong `products`.

Các lệnh khác: `npm run build`, `npm test`, `npm run lint`.

## Luồng hoạt động

```
shell/src/main.ts
  1. initFederation('federation.manifest.json')   -> biết địa chỉ các remote
  2. đọc remoteEntry.json của từng app            -> biết thư viện và phiên bản
  3. tạo import map                               -> chọn một bản Angular dùng chung
  4. import('./bootstrap')                        -> Angular khởi động
Mở /products
  5. nf.loadRemoteModule('products', './Routes')
  6. appRoutes của products gắn vào router của shell
```

## Đã dựng như thế nào

| Bước | Lệnh                                                                                                                                                                                                    | Vì sao                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1    | `npx create-nx-workspace@22.7.12 angular-21 --preset=angular-monorepo --appName=shell --style=scss --ssr=false --bundler=esbuild --e2eTestRunner=none --unitTestRunner=vitest --nxCloud=skip --skipGit` | Nx 22.7 sinh sẵn Angular 21.2                               |
| 2    | Đổi `unitTestRunner` trong `nx.json` thành `vitest-analog`                                                                                                                                              | Bước 1 ghi giá trị `vitest` mà generator Angular không nhận |
| 3    | `npx nx g @nx/angular:application apps/products --name=products` (tương tự với `cart`)                                                                                                                  | Lúc này vẫn là app Angular thường                           |
| 4    | `npx nx g @nx/angular:library libs/shared/cart-state --name=cart-state --importPath=@shop/cart-state`                                                                                                   | State dùng chung nằm trong một thư viện                     |
| 5    | `npm i -D @angular-architects/native-federation-v4@~21.2.0`                                                                                                                                             | Phiên bản phải khớp major.minor với Angular                 |
| 6    | `npx nx g @angular-architects/native-federation-v4:init --project=products --port=4211 --type=remote` (cart: 4212; shell: 4210 và `--type=dynamic-host`)                                                | Bọc target `build`, `serve` và tách `main.ts`               |
| 7    | Sửa `exposes`, `sharedMappings` trong `federation.config.mjs`; thêm cache cho target `build`                                                                                                            | `init` chỉ sinh cấu hình mẫu                                |

Không dùng generator `host`/`remote` của Nx vì chúng đã bị gỡ ở Nx 24.

## Thêm tính năng

**Vào remote đã có** (đa số trường hợp), ví dụ trang đánh giá trong `products`:

1. `npx nx g @nx/angular:library libs/products/feature-reviews --name=products-feature-reviews --importPath=@shop/products-feature-reviews`
2. Viết component và export trong `src/index.ts`.
3. Thêm route `loadComponent` vào `apps/products/src/app/app.routes.ts`.
4. `npx nx affected -t test lint build`. Chỉ cần deploy `products`.

**Tạo remote mới**, ví dụ `orders`:

1. Tạo app và chạy `init` như bước 3 và 6, dùng cổng 4213.
2. Chép `federation.config.mjs`, `src/main.ts`, `src/app/app.ts`, `src/app/app.config.ts` từ `apps/cart`, đổi `cart` thành `orders`. Xoá `app.html`, `app.scss`, `app.spec.ts`, `nx-welcome.ts` mà generator sinh ra.
3. Trong `project.json`, chép phần `cache`, `dependsOn`, `inputs`, `outputs` của target `build` và `continuous` của `serve` từ `apps/cart`.
4. Thêm `"orders": "http://localhost:4213/remoteEntry.json"` vào `apps/shell/public/federation.manifest.json`.
5. Thêm `{ path: 'orders', loadChildren: remote('orders') }` vào `apps/shell/src/app/app.routes.ts` và link menu trong `app.html`.
6. Thêm `orders` vào script `start` trong `package.json`.
7. Nếu có thư viện state mới, thêm vào `sharedMappings` của **mọi** app.
8. Deploy `orders` trước, shell sau.

## Học các tính năng mới

```bash
npm run learn     # http://localhost:4220
```

App `learn` có 10 bài, mỗi bài là một file ngắn trong `apps/learn/src/app/lessons`: signal, computed, effect, linkedSignal, input/output/model, @if/@for/@defer, kết hợp RxJS, httpResource, zoneless, Signal Forms.

Dưới mỗi bài có:

- **Checklist** những việc cần thử.
- **Trắc nghiệm** 3 câu, rút ngẫu nhiên từ 6 câu, thứ tự đáp án cũng được trộn. Làm lại thì ra 3 câu khác.

Đánh dấu hết checklist và trả lời đúng cả 3 câu trong một lượt thì bài được tính là xong. Tiến độ lưu trong trình duyệt. Muốn thêm hoặc sửa câu hỏi, mở `apps/learn/src/app/study/content.ts`.

Làm bài tập viết code:

1. Đọc yêu cầu trong `apps/learn/src/app/exercises/types.ts`.
2. Viết bài làm vào `exercises.ts`.
3. Xoá `.skip` ở cuối `exercises.spec.ts`, rồi chạy `npx nx test learn`.
4. So với `solutions.ts`.

## Lỗi hay gặp

| Hiện tượng                                      | Nguyên nhân và cách xử lý                                     |
| ----------------------------------------------- | ------------------------------------------------------------- |
| `npm install` báo `reading 'edgesOut'`          | Lỗi của npm 10.8 đi kèm Node 22.12. Chạy `npx npm@11 install` |
| Remote báo tạm thời không khả dụng dù đang chạy | Shell mở trước khi remote sẵn sàng. Tải lại trang             |
| Màn hình không cập nhật dù biến đã đổi          | App là zoneless. Dùng `signal` thay cho field thường          |
| Mỗi app có giỏ hàng riêng                       | Thiếu `@shop/cart-state` trong `sharedMappings` của một app   |

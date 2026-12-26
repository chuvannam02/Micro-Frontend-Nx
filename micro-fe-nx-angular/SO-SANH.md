# So sánh hai bản: Angular 13 và Angular 21

Hai thư mục làm **cùng một ứng dụng** (shell, products, cart, giỏ hàng dùng chung) để đối chiếu từng file. Cơ chế build và cách tối ưu nằm ở [BUILD.md](BUILD.md).

## Tổng kết

| | `angular-13` | `angular-21` |
|---|---|---|
| Nx | 14.1.9 (`@nrwl/*`) | 22.7.12 (`@nx/*`) |
| Node | 16 | 20.19+, 22.12+ hoặc 24 |
| TypeScript | 4.6 | 5.9 |
| Ghép app | Webpack Module Federation | Native Federation (ES module, import map) |
| Cấu hình ghép | `module-federation.config.js`, `webpack.config.js` | `federation.config.mjs` |
| Danh sách remote | `module-federation.manifest.json` | `federation.manifest.json` |
| Remote expose | `./Module` (NgModule) | `./Routes` (mảng route) |
| Component | Khai báo trong NgModule | Standalone |
| State | `BehaviorSubject`, `async` pipe | `signal`, `computed` |
| Cập nhật giao diện | Zone.js | Zoneless |
| Unit test | Jest | Vitest |
| Hỗ trợ bảo mật | Hết từ 05/2023 | Còn, giai đoạn LTS |

**Giống nhau:** cách chia shell, remote và shared lib; tách `main.ts` với `bootstrap.ts`; phải có đúng một `CartStore`; quy trình thêm tính năng.

## File tương ứng

| Việc | Angular 13 | Angular 21 |
|---|---|---|
| Khởi động shell | `apps/shell/src/main.ts` | `apps/shell/src/main.ts` |
| Route tải remote | `apps/shell/src/app/app.module.ts` | `apps/shell/src/app/app.routes.ts` |
| Remote products | `remote-entry/entry.module.ts` | `app.routes.ts` |
| State dùng chung | `libs/shared/cart-state/.../cart.store.ts` | cùng đường dẫn |
| Trang đánh giá | `reviews.component.ts`, `reviews.module.ts` | `reviews.ts` |

## Khác biệt đáng chú ý nhất

**1. Shell tải remote**

```ts
// 13
loadRemoteModule('products', './Module').then((m) => m.RemoteEntryModule)
// 21
nf.loadRemoteModule<{ appRoutes: Routes }>('products', './Routes').then((m) => m.appRoutes)
```

**2. Chia sẻ thư viện nội bộ**

Bản 13 tự chia sẻ mọi thư viện trong workspace. Bản 21 đang liệt kê rõ `sharedMappings: ['@shop/cart-state']` ở cả ba app. Khi thêm thư viện có state mới, nhớ khai báo ở cả ba.

**3. Nhận tham số từ URL**

```ts
// 13: đọc từ ActivatedRoute rồi map
readonly vm$ = this.route.paramMap.pipe(map((p) => ({ id: p.get('id') ?? '' })));
// 21: router tự gán vào input
readonly id = input.required<string>();
```

Cách của bản 21 cần `withComponentInputBinding()` ở router của **shell**, không chỉ ở remote.

**4. Khi một remote sập**

Cả hai đều hiện trang thay thế, shell vẫn chạy. Riêng Angular 13 phải dùng **dynamic federation**. Nếu liệt kê remote trong `module-federation.config.js` (static, mặc định của Nx 14), cart sập thì cả shell không lên. Đây là điểm nên kiểm tra ở dự án thật.

## Kết quả kiểm thử

| | Angular 13 | Angular 21 |
|---|---|---|
| Unit test | 5/5 | 7/7 |
| Lint | Đạt | Đạt |
| Kiểm tra trên Chrome, bản production | 11/11 | 11/11 |
| Kiểm tra trên Chrome, chế độ dev | 10/11 (cảnh báo `import.meta` vô hại) | 11/11 |
| Shell vẫn chạy khi cart sập | Đạt | Đạt |

## Nên chọn bản nào?

Dự án mới: **Angular 21**. Dự án Angular 13 đang chạy: nâng từng major một và chuyển shell cùng các remote **trong một đợt**, vì shell Module Federation không tải được remote Native Federation.

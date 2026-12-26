# Angular build hoạt động thế nào và tối ưu ở đâu

## Các bước build

```
 .ts .html .scss
      |
 1. Nx: đầu vào có đổi không? ---- không ---> lấy kết quả từ cache, xong
      | có
 2. Đọc cấu hình (project.json, tsconfig)
      |
 3. Angular compiler (AOT): template -> lệnh JavaScript, kiểm tra kiểu
      |
 4. Linker: chuyển thư viện Angular trong node_modules sang dạng cuối
      |
 5. Bundler: lần theo import, gom thành chunk, bỏ code thừa
      |
 6. Xử lý style: Sass -> CSS -> thêm prefix
      |
 7. Tối ưu: rút gọn code, đặt tên file kèm hash
      |
 8. Ghi index.html, chép assets, kiểm tra budget -> dist/
```

| Bước | Tại sao cần | Angular 13 | Angular 21 |
|---|---|---|---|
| 3. Compiler | Trình duyệt không hiểu `@if` hay `*ngIf`. Lỗi template được báo sớm | Plugin của webpack | Plugin của esbuild |
| 4. Linker | Thư viện được phát hành ở dạng trung gian | Linker, thêm `ngcc` cho thư viện cũ | Chỉ còn linker |
| 5. Bundler | Gộp hàng nghìn file, tách phần lazy load | Webpack (JavaScript) | esbuild (Go, chạy song song) |
| 7. Rút gọn | Giảm dung lượng tải | Terser và esbuild | esbuild |
| Dev server | Xem thay đổi ngay | webpack-dev-server | Vite |

**Micro frontend thêm một bước:** build riêng các thư viện dùng chung và phần `exposes`, rồi ghi `remoteEntry` cho shell đọc.

## Số đo trên workspace này

Build production app `products`, máy i7-8850H, 32 GB RAM, Windows 10. Mỗi trường hợp đo 2 lần, riêng Nx cache đo 1 lần, tính cả thời gian khởi động Nx.

| Tình huống | Angular 13 | Angular 21 |
|---|---|---|
| Không có cache nào | 25–39 giây | 14–18 giây |
| Có cache của Angular | 16–23 giây | khoảng 10 giây |
| Trúng cache của Nx | khoảng 3 giây | khoảng 3 giây |

Đây là app rất nhỏ nên phần lớn thời gian là chi phí cố định. Hãy đo lại trên dự án thật.

## Bật, tắt từng tuỳ chọn ảnh hưởng ra sao (Angular 13)

Đo trên app thử 400 component, build production, không cache, các lượt chạy liền nhau.

| Thay đổi | Thời gian | JS sau gzip |
|---|---|---|
| Gốc | 66,5 giây | 217 kB |
| `sourceMap: true` | 69,4 giây (lượt đo khác chậm hơn 14 giây) | 219 kB |
| Tắt minify JS | 59,1 giây | 569 kB |
| Tắt `buildOptimizer` | 57,7 giây | 224 kB |
| Tắt toàn bộ `optimization` | 51,7 giây | 605 kB |

Tắt `optimization` chỉ hợp với dev hoặc kiểm tra PR, không dùng để phát hành.

## Tối ưu ở đâu? Xếp theo hiệu quả

### 1. Không build lại thứ không đổi

- `npx nx affected --target=build` chỉ build project bị ảnh hưởng.
- Nx phải biết target nào được cache. Angular 13 (Nx 14): tên target nằm trong `cacheableOperations` của `nx.json`. Angular 21 (Nx 22): target có `cache: true` và `outputs` đúng. `init` của Native Federation **không** thêm hai mục này, repo đã bổ sung.
- Nhiều người cùng làm: dùng remote cache để CI và máy cá nhân chia sẻ kết quả.

### 2. Giữ cache giữa các lần chạy CI

CI thường bắt đầu với máy trống nên luôn rơi vào dòng chậm nhất của bảng trên.

| Cache | Angular 13 (Nx 14) | Angular 21 (Nx 22) |
|---|---|---|
| Angular | Lưu `.angular/cache` | Lưu `.angular/cache` |
| Nx | Lưu `node_modules/.cache/nx` | Dùng remote cache. Chỉ lưu `.nx/cache` thì **không** dùng lại được |
| Native Federation | Không có | Lưu `node_modules/.cache/native-federation` |

Vì sao Nx 22 khác: thông tin về cache nằm trong một database riêng (`.nx/workspace-data`) gắn với từng máy. Thiếu nó, Nx bỏ qua các file trong `.nx/cache`.

Cache của Angular mặc định **tắt trên CI** (khi có biến `CI=true`). Bật bằng cách thêm vào `nx.json`, dùng được cho cả hai bản:

```json
"cli": {
  "cache": { "environment": "all" }
}
```

Hai workspace mẫu chưa bật sẵn mục này.

### 3. Chuyển từ webpack sang esbuild

Có từ Angular 17. Dự án dùng Module Federation phải chuyển cách ghép app trước, vì cấu hình webpack không dùng lại được.

### 4. Bật `isolatedModules`

Ở bản 21, `isolatedModules: true` cho phép esbuild tự dịch TypeScript thay vì để compiler TypeScript làm. Nx đã bật sẵn trong `tsconfig.json` của từng app. Chỉ có tác dụng khi build **không** kèm source map, tức là chủ yếu ở bản production.

### 5. Giảm lượng code phải xử lý

- Lazy load theo route. Từ Angular 17 có thêm `@defer` cho phần nặng.
- Tránh thư viện CommonJS (build sẽ cảnh báo) vì khó loại code thừa.
- Bỏ khỏi `shared` những gói chỉ một app dùng.
- Tìm file nặng: Angular 13 dùng `--stats-json` rồi mở bằng `webpack-bundle-analyzer`. Với Angular 21, chạy `npx nx run products:esbuild:production --stats-json` rồi mở bằng công cụ phân tích của esbuild.

### 6. Tận dụng máy

- `--parallel=3` là số project chạy cùng lúc. Tăng khi còn RAM, giảm khi máy phải dùng swap.
- Trên Windows, phần mềm diệt virus quét `node_modules` có thể làm build chậm. Nếu chính sách công ty cho phép, thêm thư mục dự án vào danh sách loại trừ.

### Khi code hằng ngày

Dùng `serve` thay vì build production: chế độ dev không rút gọn code và chỉ xử lý lại phần vừa sửa. Chỉ chạy những app đang làm, ví dụ sửa cart thì `npx nx serve cart`.

## Tìm chỗ chậm

1. `npx nx build products --skip-nx-cache` hai lần: lần hai nhanh hơn nhiều nghĩa là cache của Angular có tác dụng.
2. Bản 21: đặt biến môi trường `NG_BUILD_DEBUG_PERF=1` để in thời gian từng giai đoạn.
3. `npx nx graph` để tìm thư viện bị quá nhiều project phụ thuộc. Sửa nó là phải build lại tất cả.

# Đóng gói bằng Docker: build nhanh, image nhỏ

Mỗi bản có ba file riêng: `Dockerfile`, `.dockerignore` và `nginx.conf`. Một `Dockerfile` dùng cho mọi app, chọn app bằng `--build-arg APP=...`. Mỗi app thành một image, nên deploy `cart` không đụng tới `products`.

## Chạy thử

```powershell
cd angular-21
docker build --build-arg APP=products -t shop-products .
docker run --rm -p 4211:8080 shop-products
```

Làm tương tự cho `shell` (4210), `cart` (4212), `orders` (4213). Bản 13 dùng cổng 4130 tới 4133. Giữ đúng các cổng này thì manifest có sẵn chạy được ngay, không phải sửa. Build **từng app một** trên máy ít RAM.

## Quá trình build

```mermaid
flowchart LR
  A["package.json<br/>package-lock.json"] --> B["1. deps<br/>npm ci"]
  B --> C["2. build<br/>nx build APP"]
  S["apps, libs"] --> C
  C --> D["Nén sẵn .gz"]
  D --> E["3. runtime<br/>nginx + file tĩnh"]
  B -. "bỏ lại" .-> X["node_modules, Node,<br/>mã nguồn"]
```

| Bước         | Làm gì                                               | Vì sao tách ra                                                                 |
| ------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| Gửi context  | Docker đọc thư mục, bỏ những gì `.dockerignore` loại | Context nhỏ thì bắt đầu nhanh, và sửa file không liên quan không làm mất cache |
| 1. `deps`    | Chép hai file `package*.json` rồi `npm ci`           | Đây là bước chậm nhất. Tách riêng thì sửa code không phải cài lại thư viện     |
| 2. `build`   | Chép mã nguồn, `nx build`, nén gzip                  | Chạy lại mỗi khi code đổi, nên cần cache riêng                                 |
| 3. `runtime` | Chỉ chép file tĩnh vào image nginx                   | Trình duyệt chỉ cần file tĩnh, không cần Node                                  |

## Tăng tốc build

Đo trên app `shell`, máy i7-8850H, Windows 10, Docker 24.

| Tình huống                                                  | Angular 13 | Angular 21 |
| ----------------------------------------------------------- | ---------- | ---------- |
| Lần đầu: `npm ci`                                           | 81 giây    | 101 giây   |
| Lần đầu: `nx build`                                         | 44 giây    | 23 giây    |
| Sửa code của app, **không** có cache mount (chỉ bước build) | 45 giây    | 18 giây    |
| Sửa code của app, **có** cache mount (chỉ bước build)       | 20 giây    | 11–12 giây |
| Sửa code của app khác (chỉ bước build)                      | 2 giây     | 4 giây     |
| Chỉ sửa file `.spec.ts` (cả lệnh)                           | 3 giây     | 3 giây     |
| Không sửa gì (cả lệnh)                                      | 5 giây     | 3 giây     |

Phần lớn mỗi số chỉ đo một lần, lúc máy đang chạy việc khác. Hãy xem đây là mức tham khảo.

### Can thiệp vào đâu, xếp theo hiệu quả

1. **Chép `package*.json` trước, mã nguồn sau.** Docker dùng lại một bước nếu đầu vào không đổi, và bước nào đổi thì mọi bước sau phải chạy lại. Viết `COPY . .` trước `npm ci` thì sửa một dòng code cũng phải cài lại toàn bộ thư viện, tốn thêm 81–101 giây.
2. **Cache mount cho Nx và Angular.** `--mount=type=cache` là thư mục giữ lại giữa các lần build nhưng **không** nằm trong image.
   - Cache của Nx: code của app không đổi thì lấy luôn kết quả cũ. Bản 21 cần giữ cả `NX_CACHE_DIRECTORY` và `NX_WORKSPACE_DATA_DIRECTORY`, thiếu cái thứ hai thì Nx không nhận cache.
   - Cache của Angular: code có đổi thì chỉ dịch lại phần cần thiết.
   - Mỗi app có `id` cache riêng, nên build song song không ghi đè nhau.
3. **Cache mount cho npm** (`/root/.npm`). Khi `package-lock.json` đổi, npm chỉ tải gói mới. Phần này chưa đo.
4. **`.dockerignore` kiểu danh sách cho phép.** Loại hết rồi mở lại thứ cần dùng. Context chỉ còn khoảng 1,5 MB, thay vì gửi cả `node_modules`. Loại thêm `*.spec.ts` và `*.md` nên sửa test không phải build lại.
5. **Bỏ việc thừa khi cài.** Bản 13 đặt `CYPRESS_INSTALL_BINARY=0` để không tải trình duyệt của Cypress. `npm ci` có thêm `--no-audit --no-fund`.
6. **Nâng lên esbuild.** Cùng một app, bước build ở bản 21 mất khoảng một nửa bản 13. Xem thêm [BUILD.md](BUILD.md).

### Trên CI

Máy CI thường trống ở mỗi lần chạy, nên cache ở trên không tự có. Lưu layer lên registry:

```bash
docker buildx build --build-arg APP=products \
  --cache-from type=registry,ref=registry.example.com/shop-products:cache \
  --cache-to type=registry,ref=registry.example.com/shop-products:cache,mode=max \
  -t registry.example.com/shop-products:1a2b3c4 --push .
```

- `mode=max` lưu cả bước `deps`. Thiếu nó thì chỉ lưu bước cuối, gần như không giúp gì.
- Cache mount **không** được lưu theo cách này. Muốn giữ thì dùng một builder cố định, hoặc remote cache của Nx.

## Giảm dung lượng image

Image `shell` cuối cùng: **19,4 MB** (bản 13) và **19,8 MB** (bản 21).

| Can thiệp                   | Tác động                                                                                              |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| Build nhiều giai đoạn       | Bỏ lại Node, `node_modules` và mã nguồn. Đây là phần giảm lớn nhất                                    |
| Nền `alpine-slim` cho nginx | Tải về 8,2 MB, so với 28,5 MB của `nginx:stable-alpine` và 63,7 MB của `nginx:stable`                 |
| Nền `alpine` cho bước build | Tải về 61,5 MB, so với 408,8 MB của `node:22`. Không đổi image cuối, chỉ giúp lần build đầu nhanh hơn |
| Không có source map         | Mặc định đã tắt ở production                                                                          |

Các số tải về là dung lượng đã nén trên registry, xem ngày 29/12/2026. Xoá file bằng `RUN rm` ở bước sau **không** làm image nhỏ đi, vì file vẫn nằm trong layer trước.

## Tải trang nhanh hơn

- **Nén sẵn:** `gzip -9` chạy một lần lúc build, `gzip_static on` gửi thẳng file `.gz`. Ví dụ `main` của shell bản 21 giảm từ 102 kB còn 33 kB. Đổi lại image nặng thêm phần `.gz`.
- **Cache trình duyệt:** file có hash trong tên được giữ một năm. `index.html`, manifest và `remoteEntry` luôn được hỏi lại, nên bản mới có hiệu lực ngay.
- **File không tồn tại trả 404**, không trả `index.html`. Nhờ vậy lỗi thiếu file hiện ra rõ ràng.

## Deploy từng bước

1. **Kiểm tra:** `npx nx affected` để chạy test, lint và biết app nào bị ảnh hưởng.
2. **Build image** của app đó. Gắn tag bằng mã commit, không dùng `latest`, để biết đang chạy bản nào và quay lại được.
3. **Đẩy lên registry:** `docker push`.
4. **Deploy remote trước, shell sau.** Remote mới phải sẵn sàng trước khi shell trỏ tới.
5. **Gắn manifest của môi trường** vào shell. Nhờ vậy staging và production dùng chung một image:

   ```bash
   docker run -d -p 80:8080 \
     -v /srv/shop/manifest.json:/usr/share/nginx/html/federation.manifest.json:ro \
     registry.example.com/shop-shell:1a2b3c4
   ```

   Bản 13 gắn vào `/usr/share/nginx/html/assets/module-federation.manifest.json`.

6. **Kiểm tra sau deploy:** mở trang, xem `remoteEntry.json` (bản 13 là `remoteEntry.mjs`) của remote trả 200.
7. **Có lỗi thì quay lại:** chạy lại image với tag cũ, không cần build.

Người dùng đang mở trang từ trước có thể xin file của bản cũ và gặp 404. Giữ bản cũ chạy song song một lúc, hoặc để file tĩnh trên CDN và chưa xoá ngay bản cũ.

Header bảo mật và việc giới hạn origin của remote nằm ở phần bảo mật trong [README.md](README.md#bảo-mật-ứng-dụng-web-cho-frontend).

## Dọn dẹp để không đầy ổ đĩa

```powershell
docker system df                       # xem cái gì đang chiếm chỗ
docker builder prune --keep-storage 3GB # chỉ giữ 3 GB cache build
docker image prune                     # xoá image không còn tag
```

Đừng dùng `docker system prune --volumes` khi chưa xem kỹ, vì nó có thể xoá dữ liệu của database.

**Trên Windows, xoá xong ổ C vẫn chưa trống thêm.** Docker giữ dữ liệu trong một ổ đĩa ảo chỉ tự lớn lên. Muốn thu nhỏ: thoát Docker Desktop, mở PowerShell bằng quyền quản trị rồi chạy (cần có module Hyper-V):

```powershell
wsl --shutdown
Optimize-VHD -Path "$env:LOCALAPPDATA\Docker\wsl\data\ext4.vhdx" -Mode Full
```

Máy ảo của Docker cũng giữ nhiều RAM, làm Windows phải nới file bộ nhớ ảo trên ổ C. Giới hạn bằng file `%USERPROFILE%\.wslconfig`:

```ini
[wsl2]
memory=6GB
```

## Lỗi hay gặp

| Hiện tượng                                    | Nguyên nhân và cách xử lý                                                                    |
| --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Bản 13: `npm ci` báo lockfile không khớp      | npm 8.19 kiểm tra chặt hơn npm 8.3 của Node 16.14. `Dockerfile` đã dùng `--legacy-peer-deps` |
| Bản 13: trình duyệt từ chối `remoteEntry.mjs` | nginx không biết đuôi `.mjs` nên gửi sai `Content-Type`. `nginx.conf` đã khai báo thêm       |
| Shell báo lỗi CORS khi tải remote             | Remote khác origin cần header `Access-Control-Allow-Origin`. `nginx.conf` đã có              |
| Sửa code mà vẫn cài lại thư viện              | Có `COPY . .` nằm trước `npm ci`                                                             |
| Git Bash báo `invalid mount path`             | Git Bash tự đổi đường dẫn. Đặt `MSYS_NO_PATHCONV=1` hoặc dùng PowerShell                     |

## Đã kiểm tra tới đâu

- **Đã làm:** build image `shell` của cả hai bản. Với bản 21, đã chạy container (chỉ đọc, không dùng quyền root) và kiểm tra route, gzip, cache, CORS, 404.
- **Chưa làm:** chạy container bản 13, build ba remote và app `learn`, chạy đủ bốn container cùng lúc, lệnh cache trên CI, và gắn manifest lúc deploy.

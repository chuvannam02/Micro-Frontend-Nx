# syntax=docker/dockerfile:1

# ---------- 1. deps: cài thư viện ----------
# Chỉ chạy lại khi package.json, package-lock.json hoặc script postinstall đổi.
FROM node:16.20.2-alpine3.18 AS deps
WORKDIR /app
# Cypress tải thêm một trình duyệt mà bước build không dùng tới.
ENV CYPRESS_INSTALL_BINARY=0
COPY package.json package-lock.json decorate-angular-cli.js ./
# postinstall chạy ngcc, nên thư viện đã dịch sẵn cũng nằm trong layer này.
# --legacy-peer-deps: npm 8.19 trong image này kiểm tra lockfile chặt hơn npm 8.3 của
# Node 16.14 và báo lệch ở các peer dependency. Phiên bản cài vẫn lấy từ lockfile.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --legacy-peer-deps --prefer-offline --no-audit --no-fund

# ---------- 2. build: biên dịch một app ----------
FROM deps AS build
ARG APP=shell
ENV NX_DAEMON=false \
    NX_CACHE_DIRECTORY=/cache/nx
COPY . .
RUN --mount=type=cache,id=ng13-nx-$APP,target=/cache \
    --mount=type=cache,id=ng13-angular-$APP,target=/app/.angular/cache \
    npx nx build $APP
# Nén sẵn một lần lúc build để nginx không phải nén lại ở mỗi request.
RUN mv dist/apps/$APP /out \
    && find /out -type f ! -name '*manifest.json' \( -name '*.js' -o -name '*.mjs' -o -name '*.css' -o -name '*.html' -o -name '*.json' \) -size +1k -exec gzip -9 -k {} +

# ---------- 3. runtime: chỉ có nginx và file tĩnh ----------
FROM nginxinc/nginx-unprivileged:1.30-alpine-slim
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /out /usr/share/nginx/html

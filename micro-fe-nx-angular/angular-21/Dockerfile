# syntax=docker/dockerfile:1

# ---------- 1. deps: cài thư viện ----------
# Chỉ chạy lại khi package.json hoặc package-lock.json đổi.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --prefer-offline --no-audit --no-fund

# ---------- 2. build: biên dịch một app ----------
FROM deps AS build
ARG APP=shell
ENV NX_DAEMON=false \
    NX_CACHE_DIRECTORY=/cache/nx \
    NX_WORKSPACE_DATA_DIRECTORY=/cache/nx-data
COPY . .
RUN --mount=type=cache,id=ng21-nx-$APP,target=/cache \
    --mount=type=cache,id=ng21-angular-$APP,target=/app/.angular/cache \
    --mount=type=cache,id=ng21-federation-$APP,target=/app/node_modules/.cache \
    npx nx build $APP
# Nén sẵn một lần lúc build để nginx không phải nén lại ở mỗi request.
RUN mv dist/apps/$APP/browser /out \
    && find /out -type f ! -name '*manifest.json' \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.json' \) -size +1k -exec gzip -9 -k {} +

# ---------- 3. runtime: chỉ có nginx và file tĩnh ----------
FROM nginxinc/nginx-unprivileged:1.30-alpine-slim
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /out /usr/share/nginx/html

# The app is a static export, so build it with Bun and serve the files with nginx.
FROM oven/bun:1 AS builder
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
ENV NODE_ENV=production
RUN bun run build

FROM nginx:alpine AS runner
# The production build uses basePath /WallUCalculator, same as GitHub Pages.
COPY --from=builder /app/out /usr/share/nginx/html/WallUCalculator
RUN printf 'server {\n  listen 8080;\n  root /usr/share/nginx/html;\n  location = / { return 302 /WallUCalculator/; }\n  location / { try_files $uri $uri/ $uri.html =404; }\n}\n' > /etc/nginx/conf.d/default.conf
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- http://127.0.0.1:8080/WallUCalculator/ >/dev/null || exit 1

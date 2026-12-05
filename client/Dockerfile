FROM oven/bun:1-alpine AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

# The client is a static bundle, so the API URL is baked in at build time rather than read at
# runtime. Left empty, the build ships with no sync UI at all — the offline-only app.
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL
# Sync also needs the Google OAuth web client sign-in runs under; without it the build is offline-only too.
ARG VITE_GOOGLE_CLIENT_ID=""
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
RUN bun run build
# The headers Cloudflare Pages reads from dist/_headers, rewritten as nginx directives so both hosts
# serve the same CSP. The file is then dropped from what nginx serves.
RUN awk '/^  [A-Za-z-]+: / { sub(/^  /, ""); name = $0; sub(/: .*/, "", name); sub(/^[^:]+: /, ""); \
      printf "add_header %s \"%s\" always;\n", name, $0 }' dist/_headers > security-headers.conf \
    && grep -q Content-Security-Policy security-headers.conf \
    && rm dist/_headers

FROM nginx:alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ || exit 1

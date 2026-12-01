# Stage 1 — minify frontend assets (JS/CSS) so the deployed service
# only ever serves minified bundles. Readable source stays in the repo;
# minification happens here at build time, never committed.
FROM node:20-slim AS assets
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY scripts/minify.js ./scripts/minify.js
COPY static ./static
RUN node scripts/minify.js /build

# Stage 2 — Python runtime
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY . ./
COPY --from=assets /build/static ./static
ENV PYTHONUNBUFFERED=1
EXPOSE 8000
CMD ["sh", "-c", "gunicorn app:app --bind 0.0.0.0:${PORT:-8000}"]

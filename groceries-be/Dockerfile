# Build dari folder groceries-be: docker build -t grocery-api .
FROM node:24-slim
# openssl dipakai schema engine Prisma (migrate deploy).
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/* \
 && npm i -g pnpm@11.5.0
ENV TZ=Asia/Jakarta
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm generate && pnpm build
# ponytail: devDependencies ikut di image supaya `prisma migrate deploy` dan seed (tsx) bisa jalan dari container.
EXPOSE 4000
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && exec node dist/server.js"]

# Multi-stage build: compile TypeScript + generate the Prisma client in a
# full build image, then run only the compiled output + prod deps.
# Debian-slim rather than Alpine: Prisma's query engine binaries target
# glibc by default and Alpine's musl libc is a frequent source of
# "engine not found" failures at runtime.
FROM node:22-slim AS builder
WORKDIR /repo
# python3/make/g++ let native deps (e.g. argon2) compile from source when no
# prebuilt binary matches the target platform - notably on arm/arm64 (Raspberry Pi).
RUN apt-get update && apt-get install -y --no-install-recommends openssl python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
COPY shared/package.json shared/package.json
RUN npm ci

COPY shared ./shared
COPY backend ./backend
COPY scripts ./scripts

RUN npm run build --workspace @dnd/shared
RUN npm run build --workspace backend
RUN npx prisma generate --schema backend/prisma/schema.prisma

# Keeps full devDependencies (prisma CLI, tsx) so the one-shot migrate
# service in docker-compose can run `prisma migrate deploy` + the seed
# script without shipping those tools in the slim runtime image below.
FROM builder AS migrator
WORKDIR /repo/backend
CMD ["sh", "-c", "npx prisma migrate deploy --schema prisma/schema.prisma && npx tsx ../scripts/seedSrd.ts"]

FROM node:22-slim AS runtime
WORKDIR /repo
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY shared/package.json shared/package.json
RUN npm ci --omit=dev --workspace backend --workspace @dnd/shared

COPY --from=builder /repo/backend/dist ./backend/dist
COPY --from=builder /repo/backend/prisma ./backend/prisma
COPY --from=builder /repo/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /repo/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /repo/shared/dist ./shared/dist
COPY scripts ./scripts

EXPOSE 4000
WORKDIR /repo/backend
CMD ["node", "dist/server.js"]

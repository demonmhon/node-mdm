# Stage 1: Build TypeScript
FROM node:22-alpine AS builder

WORKDIR /usr/app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json tsconfig.build.json ./
COPY scripts ./scripts
COPY src ./src
RUN pnpm run build

# Stage 2: Production runtime
FROM node:22-alpine AS runner

WORKDIR /usr/app

ENV NODE_ENV=production

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

COPY --from=builder /usr/app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/src/index.js"]

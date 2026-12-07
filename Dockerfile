# 生产镜像：pnpm monorepo 全量构建 -> 单进程同时提供前端静态页 / REST / Socket.IO
# 平台要求：监听 0.0.0.0:$PORT（Reverhost 运行时注入 PORT=3000）

FROM node:22-slim AS base
WORKDIR /app
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN npm i -g pnpm@9.12.3

FROM base AS build
# 先拷贝清单文件，命中依赖层缓存（仅安装子包构建依赖，跳过根 devDependencies 如 sharp）
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile \
  --filter @animal-monopoly/shared \
  --filter @animal-monopoly/server \
  --filter @animal-monopoly/web

COPY . .
RUN pnpm build

FROM base AS prod-deps
# 仅安装服务端运行期生产依赖（剔除 sharp、vite、typescript、vitest 及前端依赖）
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --prod --filter "@animal-monopoly/server..."

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# pnpm 的 node_modules 内部为相对软链，从 prod-deps 整体拷贝即可保持可解析且不含 devDependencies
COPY --from=prod-deps /app/package.json ./package.json
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=build /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/apps/server/package.json ./apps/server/package.json
COPY --from=build /app/apps/server/dist ./apps/server/dist
COPY --from=build /app/apps/web/dist ./apps/web/dist

EXPOSE 3000
CMD ["node", "apps/server/dist/index.js"]

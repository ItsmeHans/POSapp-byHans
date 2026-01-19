FROM node:20-alpine

WORKDIR /app

RUN npm install -g pnpm

COPY pnpm-workspace.yaml pnpm-lock.yaml ./
COPY pos-auth ./pos-auth

WORKDIR /app/pos-auth
RUN pnpm install --frozen-lockfile --filter pos-auth...
RUN pnpm build

EXPOSE 4100

CMD ["node", "dist/server.js"]

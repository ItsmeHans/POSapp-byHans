FROM node:20-alpine

WORKDIR /app

RUN npm install -g pnpm

COPY pnpm-workspace.yaml pnpm-lock.yaml ./
COPY pos-api ./pos-api

WORKDIR /app/pos-api
RUN pnpm install --frozen-lockfile --filter pos-api...
RUN pnpm build

EXPOSE 4000

CMD ["node", "dist/src/main.js"]

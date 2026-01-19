FROM node:20-alpine

WORKDIR /app

RUN npm install -g pnpm

COPY pnpm-workspace.yaml pnpm-lock.yaml ./
COPY pos-worker ./pos-worker

WORKDIR /app/pos-worker
RUN pnpm install --frozen-lockfile --filter pos-worker...
RUN pnpm build

EXPOSE 4200

CMD ["node", "dist/main.js"]

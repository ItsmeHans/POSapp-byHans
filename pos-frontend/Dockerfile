FROM node:20-alpine

WORKDIR /app

RUN npm install -g pnpm

COPY pnpm-workspace.yaml pnpm-lock.yaml ./
COPY pos-frontend ./pos-frontend

WORKDIR /app/pos-frontend
RUN pnpm install --frozen-lockfile --filter pos-frontend...

EXPOSE 5173

CMD ["pnpm", "dev", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]

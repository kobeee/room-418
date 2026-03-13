FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm install tsx

COPY server.ts ./

EXPOSE 3418

ENV NODE_ENV=production
ENV PORT=3418
ENV REDIS_URL=redis://redis:6379

CMD ["npx", "tsx", "server.ts"]

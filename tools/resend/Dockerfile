FROM node:22-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev && npm install tsx

COPY server.ts ./

EXPOSE 3420

ENV NODE_ENV=production
ENV PORT=3420

CMD ["npx", "tsx", "server.ts"]

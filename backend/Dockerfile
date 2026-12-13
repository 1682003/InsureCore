FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package*.json ./

RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

COPY src ./src

EXPOSE 4000

USER node

CMD ["node", "src/server.js"]
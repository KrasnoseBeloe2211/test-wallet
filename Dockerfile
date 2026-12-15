FROM node:alpine

WORKDIR /wallet_api
RUN apk add --no-cache openssl

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .
RUN npm run build

CMD ["npm", "run", "start:prod"]

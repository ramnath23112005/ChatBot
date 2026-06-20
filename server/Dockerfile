FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY ../shared ./shared

RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

RUN apk add --no-cache ffmpeg

COPY package*.json ./
RUN npm ci --production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/shared ./shared

RUN mkdir -p /app/uploads

EXPOSE 3001

CMD ["node", "dist/index.js"]

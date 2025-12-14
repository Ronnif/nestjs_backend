FROM node:20.11.1-slim AS dev

WORKDIR /app
ENV NODE_ENV=development
ENV NODE_OPTIONS=--max-old-space-size=2048

RUN apt-get update && apt-get install -y python3 make g++ openssl && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY . .

RUN npx prisma generate

EXPOSE 3000

CMD ["npm", "run", "start:dev"]
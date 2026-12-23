FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY prisma ./prisma
COPY mcp-server/package.json ./mcp-server/
COPY backend/package.json ./backend/

RUN npm install

COPY mcp-server ./mcp-server
COPY backend ./backend

RUN npx prisma generate
RUN npm run build:mcp && npm run build:backend

EXPOSE 4000

CMD ["sh", "-c", "npx prisma db push && npx tsx prisma/seed.ts && node backend/dist/index.js"]

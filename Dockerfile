FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production
# Prisma 7 carga prisma.config.ts durante el postinstall. Esta URL solo se usa
# para generar el cliente en build; Compose la reemplaza en runtime.
ENV DATABASE_URL=postgresql://campuseats:campuseats@db:5432/campuseats

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY src ./src
COPY public ./public
COPY .env.example ./.env.example

RUN mkdir -p uploads/productos
EXPOSE 4000 4001 4002 4003
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]

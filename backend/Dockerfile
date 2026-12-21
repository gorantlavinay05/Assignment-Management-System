FROM node:24-alpine

WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/src ./src
COPY database/migrations /app/database/migrations

EXPOSE 5000

CMD ["sh", "-c", "node src/db/migrate.js up && exec node src/server.js"]

# Build stage
FROM node:22.20.0-alpine AS builder

WORKDIR /app

# Установка зависимостей
COPY package*.json ./
RUN npm install

# Копирование исходного кода
COPY . .

# Сборка приложения (если используется TypeScript)
RUN if [ -f tsconfig.json ]; then npm run build; fi

# Production stage
FROM node:22.20.0-alpine AS production

WORKDIR /app

# Создание пользователя для безопасности
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

# Копирование только необходимых файлов
COPY --from=builder --chown=nestjs:nodejs /app/package*.json ./
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist

# Переключение на непривилегированного пользователя
USER nestjs

# Открытие порта
EXPOSE ${APP_PORT:-3000}

# Запуск приложения
CMD ["node", "dist/main.js"]
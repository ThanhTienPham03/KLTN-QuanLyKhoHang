FROM node:22-alpine
WORKDIR /app

RUN apk add --no-cache wget

COPY package*.json ./
RUN npm ci

COPY . .

ENV EXPO_NO_TELEMETRY=1
ENV EXPO_PORT=8082

EXPOSE 8082

HEALTHCHECK --interval=20s --timeout=5s --start-period=45s --retries=5 \
    CMD wget -qO- http://127.0.0.1:${EXPO_PORT}/status >/dev/null 2>&1 || exit 1

CMD ["sh", "-c", "npx expo start --host lan --port ${EXPO_PORT}"]

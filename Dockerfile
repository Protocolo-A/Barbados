# Barbados Business Suite - imagen de producción para Render
FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    NEXT_TELEMETRY_DISABLED=1

WORKDIR /app

# Prisma necesita OpenSSL en la imagen Debian slim.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

# El repositorio actualmente no incluye package-lock.json.
COPY package.json ./
RUN npm install --no-audit --no-fund

# Genera Prisma Client antes de compilar Next.js.
COPY prisma ./prisma
RUN npx prisma generate

# Copia el código de la aplicación.
COPY . .

# La clave pública VAPID debe estar disponible durante `next build`.
# Render expone las variables del servicio como build args para Docker.
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY

# Render inyecta PORT al ejecutar el contenedor; server.js escucha en 0.0.0.0.
ENV NODE_ENV=production
RUN mkdir -p /app/storage/uploads \
    && NEXT_PUBLIC_VAPID_PUBLIC_KEY="$NEXT_PUBLIC_VAPID_PUBLIC_KEY" npm run build \
    && chown -R node:node /app

USER node
EXPOSE 10000

# Inicia el servidor personalizado en modo producción, nunca `npm run dev`.
CMD ["sh", "-c", "npx prisma db push --accept-data-loss || true; exec npm start"]

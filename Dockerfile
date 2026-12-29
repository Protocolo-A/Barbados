# Barbados Business Suite - contenedor de desarrollo para Docker Desktop
FROM node:22-bookworm-slim AS dev

ENV DEBIAN_FRONTEND=noninteractive \
    NODE_ENV=development \
    NEXT_TELEMETRY_DISABLED=1

WORKDIR /app

# OpenSSL es necesario para el motor de Prisma en Debian slim.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

# Este proyecto aún no incluye package-lock.json; npm instala las versiones
# compatibles declaradas en package.json durante la construcción de la imagen.
COPY package.json ./
RUN npm install --no-audit --no-fund

COPY prisma ./prisma
RUN npx prisma generate

# El .dockerignore excluye .env, node_modules, .next y archivos privados.
COPY . .

RUN mkdir -p /app/.next /app/storage/uploads \
    && chown -R node:node /app

USER node
EXPOSE 3000

CMD ["npm", "run", "dev"]

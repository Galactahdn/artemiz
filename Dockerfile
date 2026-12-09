# ============================================================
# Frontend React + Vite - build y servido con nginx
# ============================================================

# --- Etapa 1: compilacion ---
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# La URL de la API se resuelve en tiempo de build. En Docker se usa /api y
# nginx redirige ese prefijo al servicio backend (mismo origen, sin CORS).
ARG VITE_API_URL=/api
ARG VITE_RECAPTCHA_SITE_KEY=
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_RECAPTCHA_SITE_KEY=$VITE_RECAPTCHA_SITE_KEY

RUN npm run build

# --- Etapa 2: servidor estatico ---
FROM nginx:alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

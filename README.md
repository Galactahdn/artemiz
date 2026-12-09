# ARTEMIZ

Aplicacion de gestion para un pequeno negocio: productos, pedidos, clientes, entregas, produccion,
personal y comisiones.

- **Frontend:** React 19 + Vite + TypeScript (carpeta raiz).
- **Backend:** NestJS + TypeORM + PostgreSQL (`artemiz-back-nest/`).
- **Documentacion de la API:** Swagger en `http://localhost:3000/api/docs`.

## Requisitos

- Node.js 22 o superior.
- PostgreSQL 14 o superior con la extension `pgcrypto`.

## Puesta en marcha

### 1. Base de datos

Crea la base `artemiz_db` y aplica el esquema:

```bash
psql -U postgres -c "CREATE DATABASE artemiz_db;"
psql -U postgres -d artemiz_db -f database/BD
```

Si la base ya existia antes de la ampliacion de empleados con usuario:

```bash
psql -U postgres -d artemiz_db -f database/migracion_empleados_usuarios.sql
```

Si la base ya existia antes de la recuperacion de contrasena:

```bash
psql -U postgres -d artemiz_db -f database/migracion_recuperacion_password.sql
```

Usuarios semilla: `admin` / `admin123`, `ventas` / `ven12345`, `logistica` / `log12345`.
La cuenta de recuperacion de pruebas es `prog` (`isabelpattix@gmail.com`).

### 2. Backend

```bash
cd artemiz-back-nest
cp .env.example .env
```

Completa `.env`:

```text
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=tu_clave
DB_NAME=artemiz_db
JWT_SECRET=una_clave_larga_y_aleatoria
RECAPTCHA_SECRET_KEY=clave_secreta_de_google_recaptcha

# Envio del codigo de recuperacion por correo
SMTP_HOST=smtp.tudominio.com
SMTP_PORT=465
SMTP_USER=usuario@tudominio.com
SMTP_PASS=cambia_esta_clave
SMTP_FROM="ARTEMIZ <no-reply@tudominio.com>"
```

Si falla el envio SMTP, el backend registra el error en consola. Cuando `NODE_ENV` no es
`production`, tambien imprime el codigo como respaldo para pruebas locales. El codigo nunca se
devuelve en la respuesta HTTP.

```bash
npm install
npm run start:dev
```

La recuperacion de contrasena usa `POST /api/auth/send-recovery-code`,
`POST /api/auth/verify-code` y `POST /api/auth/reset-password`; el codigo generado es numerico, de
un solo uso y vence en 15 minutos.

### 3. Frontend

En la raiz del repositorio:

```bash
cp .env.example .env
npm install
npm run dev
```

Variables del frontend:

```text
VITE_API_URL=http://localhost:3000/api
VITE_RECAPTCHA_SITE_KEY=6LeVsj8uAAAAADuBGQHpIDGlThUFebcLW-VAadwE
```

La clave secreta de reCAPTCHA nunca debe declararse en el frontend.

## Scripts

Frontend (raiz):

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

Backend (`artemiz-back-nest/`):

```bash
npm run start:dev
npm run build
npm run start:prod
npm test
npm run lint
npm run test:e2e
```

## Docker

La configuracion incluye PostgreSQL, backend y frontend:

```bash
cp .env.docker.example .env.docker
# Ajusta POSTGRES_PASSWORD y DOCKERHUB_USER en .env.docker
docker compose --env-file .env.docker up --build
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:3000/api` (Swagger en `/api/docs`)
- El frontend llama a `/api` y nginx lo reenvia al backend, sin CORS.
- La base se inicializa con `database/BD` solo la primera vez que se crea el
  volumen `artemiz_pgdata`. Para reiniciarla: `docker compose down -v`.
- El backend toma `JWT_SECRET`, SMTP y reCAPTCHA de
  `artemiz-back-nest/.env`; las credenciales de PostgreSQL del contenedor se
  configuran con las variables `POSTGRES_*` de `.env.docker`.
- Si los puertos `3000` o `5173` estan ocupados por los servicios locales,
  detenlos antes de levantar Compose.

Para publicar las imagenes en Docker Hub:

```bash
docker login
docker compose --env-file .env.docker build
docker compose --env-file .env.docker push backend frontend
```

Tambien puedes desplegar solo con las imagenes publicadas: reemplaza cada
bloque `build:` por `image: <usuario>/artemiz-backend:latest` y
`image: <usuario>/artemiz-frontend:latest` en `docker-compose.yml`.

## Despliegue

Consulta [DEPLOY.md](DEPLOY.md) para la configuracion de Vercel, Render y PostgreSQL gratuito.

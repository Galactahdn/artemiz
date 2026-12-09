# Despliegue gratuito de ARTEMIZ

La aplicacion se despliega en dos servicios independientes:

- **Frontend** (Vite/React) en [Vercel](https://vercel.com) usando el plan Hobby.
- **Backend** (NestJS) en [Render](https://render.com) usando un Web Service gratuito.
- **PostgreSQL** en [Neon](https://neon.tech) o [Supabase](https://supabase.com) usando su plan gratuito.

Los archivos `vercel.json` y `render.yaml` ya contienen la configuracion base.

## 1. Base de datos

1. Crea un proyecto y una base de datos PostgreSQL en Neon o Supabase.
2. Conectate a la base con `psql` usando la cadena de conexion del proveedor.
3. Ejecuta el esquema incluido en el repositorio:

```bash
psql "postgresql://USUARIO:CLAVE@HOST/BASE?sslmode=require" -f database/BD
```

4. Si la base ya existia antes de la ampliacion de empleados, ejecuta tambien:

```bash
psql "postgresql://USUARIO:CLAVE@HOST/BASE?sslmode=require" -f database/migracion_empleados_usuarios.sql
```

Guarda estos datos para configurar el backend: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`.

## 2. Backend en Render

1. Sube el repositorio a GitHub.
2. En Render, crea un **Blueprint** y apunta al repositorio. Render leera `render.yaml`.
3. Si prefieres crear el servicio a mano, usa estos valores:

| Campo | Valor |
| --- | --- |
| Root Directory | `artemiz-back-nest` |
| Build Command | `npm ci && npm run build` |
| Start Command | `npm run start:prod` |
| Health Check Path | `/api` |

4. Configura las variables de entorno del servicio:

```text
DB_HOST=...
DB_PORT=5432
DB_USER=...
DB_PASSWORD=...
DB_NAME=...
JWT_SECRET=una_clave_larga_y_aleatoria
RECAPTCHA_SECRET_KEY=<clave secreta de Google reCAPTCHA>
NODE_ENV=production

# Recuperacion de contrasena por correo
SMTP_HOST=smtp.tudominio.com
SMTP_PORT=465
SMTP_USER=usuario@tudominio.com
SMTP_PASS=cambia_esta_clave
SMTP_FROM="ARTEMIZ <no-reply@tudominio.com>"
```

Configura SMTP para que el codigo de recuperacion llegue por correo. Si falla el envio, el error
queda en los logs y el codigo nunca se devuelve al cliente.

5. Anota la URL publica del backend, por ejemplo `https://artemiz-api.onrender.com`.
   La API queda en `https://artemiz-api.onrender.com/api` y Swagger en
   `https://artemiz-api.onrender.com/api/docs`.

El plan gratuito de Render suspende el servicio tras un periodo de inactividad; la primera
solicitud puede tardar en responder mientras arranca.

## 3. Frontend en Vercel

1. Importa el repositorio en Vercel.
2. Configura el proyecto con:

| Campo | Valor |
| --- | --- |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

3. Agrega las variables de entorno de produccion:

```text
VITE_API_URL=https://artemiz-api.onrender.com/api
VITE_RECAPTCHA_SITE_KEY=6LeVsj8uAAAAADuBGQHpIDGlThUFebcLW-VAadwE
```

4. Despliega. El archivo `vercel.json` ya redirige las rutas de React al `index.html`.

## 4. reCAPTCHA

1. En la consola de Google reCAPTCHA, agrega el dominio de Vercel
   (`tu-proyecto.vercel.app`) a la lista de dominios permitidos de la clave de sitio.
2. Mantiene la clave secreta **solo** en Render. Nunca debe incluirse en Vercel ni en el
   codigo del frontend.

## 5. Comprobaciones posteriores

- Abrir `https://artemiz-api.onrender.com/api/docs` y verificar que Swagger carga.
- Iniciar sesion desde Vercel con un usuario semilla (`admin` / `admin123`).
- Confirmar que el reCAPTCHA se muestra y que un intento fallido queda registrado en
  `logs_acceso`.
- Generar un reporte PDF y revisar el grafico de ventas en el historial.
- Registrar un empleado de tipo `logistica` o `ventas_delivery` y comprobar que se crea su
  usuario vinculado.

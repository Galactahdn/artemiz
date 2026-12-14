# ARTEMIZ

Proyecto desarrollado para la materia **TAW251 — Desarrollo WEB Backend** (Universidad Mayor de San Andrés — UMSA).

Sistema de gestión interna para un negocio de productos y pedidos: pedidos, clientes, entregas, producción, empleados, tareas, alertas y comisiones.

## Especificaciones y arquitectura

- **Frontend:** React 19, Vite, TypeScript y Bootstrap.
- **Backend:** NestJS, TypeORM y PostgreSQL (`artemiz-back-nest/`), con documentación Swagger en `/api/docs`.
- **Base de datos:** PostgreSQL (`artemiz_db` / Neon PostgreSQL con SSL) con extensión `pgcrypto`, tablas normalizadas (`tipos_trabajo`, `empleados`, etc.), flujo de estados de pedidos (`Pendiente` → `Diseño` → `Sublimado` → `Costura` → `Listo_para_entrega` → `Entregado`), registro de trabajo y liquidación de comisiones (`sublimado`, `costura` y `ventas_delivery`).
- **Seguridad y acceso:** autenticación JWT, recuperación de contraseña por correo (SMTP) y verificación reCAPTCHA.
- **Despliegue:** frontend en Vercel, backend en Render (`https://artemiz-back-nest.onrender.com`) y base de datos en Neon PostgreSQL.

## Requisitos

- Node.js 22 o superior.
- PostgreSQL 14 o superior con extensión `pgcrypto`.
- Variables de entorno configuradas para base de datos (`DB_*`, `DB_SSL`), `JWT_SECRET`, SMTP, reCAPTCHA y `VITE_API_URL` / `VITE_RECAPTCHA_SITE_KEY`.
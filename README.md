# 🍽️ La Brasa & Mesa — Backend API (Grupo 2 · Menú Restaurante · Módulo 3)

API REST Full Stack del proyecto final **Menú Restaurante** (**La Brasa & Mesa** — **Grupo 2**), desarrollada con **Node.js (ESM)**, **Express 5**, **MongoDB + Mongoose 9**, **JWT en Cookies HttpOnly**, **express-validator**, **Multer + Cloudinary**, **Nodemailer (Mailtrap)** y **Mercado Pago SDK v3**.

## 👥 Equipo y Roles (Grupo 2)
- **Francisco Delgado:** Tech Lead & Desarrollador
- **Agustín Penza:** Scrum Master & Desarrollador

## 📦 Colecciones de MongoDB
- **Usuarios (`usuarios`):** `nombre`, `email`, `password` (hash `bcryptjs`), `estado` (`activo`/`inactivo`), `rol` (`admin`/`cliente`), `isVerified`, `verificationCode`, `verificationExpires`, `cantidadPedidos`.
- **Categorías (`categorias`):** `nombre` (único), `estado` (`activa`/`inactiva`).
- **Menús (`menus`):** `nombre` (único), `estado` (`disponible`/`no_disponible`), `precio` (`50`–`1000000`), `detalle`, `categoria`, `imagen`, `ingredientes`, `etiquetas`, `vecesPedido`.
- **Pedidos (`pedidos`):** `usuario`, `fecha`, `mesa`, `menus` (snapshot de nombre, precio e imagen), `costoTotal`, `estado` (`pendiente`/`realizado`/`cancelado`), `estadoPago` (`no_pagado`/`pendiente`/`aprobado`/`rechazado`), `orderIdMP`, `notas`.

## 💻 Instalación y Ejecución Local

```bash
pnpm install
cp .env.example .env
# Configurar MONGO_URI (Atlas o local) y JWT_SECRET
pnpm run seed    # Carga 6 categorías, 14 platos y cuentas de prueba opcionales
pnpm run dev
```

### Variables de entorno principales (ver `.env.example`)
- **Base y seguridad:** `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGINS`, `CLIENT_URL`
- **SMTP (Mailtrap / correo):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `RESTAURANT_CONTACT_EMAIL`
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Mercado Pago SDK v3:** `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`
- **Seed inicial (opcional):** `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_CLIENT_EMAIL`, `SEED_CLIENT_PASSWORD`

> El servidor valida `MONGO_URI` y `JWT_SECRET` al iniciar y finaliza con error si MongoDB no responde. El seed no sobreescribe cuentas existentes.

## 📡 Endpoints (`/api`)
- **Salud:** `GET /api/health`
- **Usuarios:** `POST /api/usuarios/registro`, `POST /api/usuarios/verificar`, `POST /api/usuarios/nuevo-codigo`, `POST /api/usuarios/login`, `POST /api/usuarios/logout`, `GET/PUT /api/usuarios/perfil`, `POST /api/usuarios/contacto`, `GET/POST /api/usuarios` (`admin`), `PATCH /api/usuarios/:id/estado` (`admin`), `DELETE /api/usuarios/:id` (`admin`).
- **Categorías:** `GET /api/categorias` (`?todas=true`), `POST /api/categorias` (`admin`), `PATCH /api/categorias/:id/estado` (`admin`).
- **Menús:** `GET /api/menus` (`pagina`, `limite`, `termino`, `categoria`, `etiqueta`, `soloDisponibles`, `orden`), `GET /api/menus/:id`, `POST /api/menus` (`admin`, `FormData`), `PUT /api/menus/:id` (`admin`, `FormData`), `PATCH /api/menus/:id/estado` (`admin`), `DELETE /api/menus/:id` (`admin`), `POST /api/menus/restaurar` (`admin`).
- **Pedidos y Pagos:** `POST /api/pedidos` (`cliente`), `GET /api/pedidos/mis-pedidos`, `GET /api/pedidos/:id`, `GET /api/pedidos` (`admin` + estadísticas), `PATCH /api/pedidos/:id/estado` (`admin`), `POST /api/pedidos/:id/pagar` (`cliente`, Mercado Pago SDK v3), `PATCH /api/pedidos/:id/pago-salon`, `POST /api/pedidos/webhook` (HMAC-SHA256 fail-closed).

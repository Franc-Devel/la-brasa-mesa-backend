# 🍽️ La Brasa & Mesa — Backend API (Grupo 2 · Menú Restaurante · Módulo 3)

API REST Full Stack del proyecto final **Menú Restaurante** (**La Brasa & Mesa** — **Grupo 2**), desarrollada con **Node.js + TypeScript**, **Express 5**, **MongoDB + Mongoose 9**, **http-status-codes**, **JWT en Cookies HttpOnly**, **express-validator**, **Multer + Cloudinary**, **Brevo Transactional Email API** y **Mercado Pago SDK v3**.

## 👥 Equipo y Roles (Grupo 2)
- **Francisco Delgado:** Tech Lead & Desarrollador
- **Agustín Penza:** Scrum Master & Desarrollador

## 📦 Colecciones de MongoDB
- **Usuarios (`usuarios`):** `nombre`, `apellido`, `email`, `password` (hash `bcryptjs`), `estado` (`activo`/`inactivo`), `rol` (`admin`/`cliente`), `isVerified`, `verificationCode`, `verificationExpires`, `cantidadPedidos`.
- **Categorías (`categorias`):** `nombre` (único), `estado` (`activa`/`inactiva`).
- **Menús (`menus`):** `nombre` (único), `estado` (`disponible`/`no_disponible`), `precio` (`50`–`1000000`), `detalle`, `categoria`, `imagen`, `ingredientes`, `etiquetas`, `vecesPedido`.
- **Pedidos (`pedidos`):** `usuario`, `fecha`, `mesa`, `menus` (snapshot de nombre, precio e imagen), `costoTotal`, `estado` (`pendiente`/`realizado`/`cancelado`), `estadoPago` (`no_pagado`/`pendiente`/`aprobado`/`rechazado`), `orderIdMP`, `notas`.

## 💻 Instalación y Ejecución Local

```bash
pnpm install
cp .env.example .env
# Configurar MONGO_URI, JWT_SECRET y BREVO_API_KEY
pnpm run seed       # Carga 7 categorías, 24 ítems de carta y cuentas de prueba opcionales
pnpm run dev        # Ejecuta TypeScript en modo watch (tsx)
pnpm run typecheck  # Verifica tipos con tsc --noEmit
pnpm run build      # Compila TypeScript a dist/
pnpm start          # Ejecuta dist/index.js
```

### Variables de entorno principales (ver `.env.example`)
- **Base y seguridad:** `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGINS`, `CLIENT_URL`
- **Brevo API (correos reales):** `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `RESTAURANT_EMAIL`
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Mercado Pago SDK v3:** `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`
- **Seed inicial (opcional):** `SEED_ADMIN_NAME`, `SEED_ADMIN_LASTNAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_CLIENT_NAME`, `SEED_CLIENT_LASTNAME`, `SEED_CLIENT_EMAIL`, `SEED_CLIENT_PASSWORD`

> El servidor valida `MONGO_URI` y `JWT_SECRET` al iniciar y finaliza con error si MongoDB no responde. El seed no sobreescribe cuentas existentes.

## 📡 Endpoints (`/api`)
- **Salud:** `GET /api/health`
- **Usuarios:** `POST /api/usuarios/registro`, `POST /api/usuarios/verificar`, `POST /api/usuarios/nuevo-codigo`, `POST /api/usuarios/login`, `POST /api/usuarios/logout`, `GET /api/usuarios/sesion` (pública, sin `401`), `GET/PUT /api/usuarios/perfil`, `POST /api/usuarios/contacto`, `GET/POST /api/usuarios` (`admin`), `PATCH /api/usuarios/:id` (`admin`), `DELETE /api/usuarios/:id` (`admin`).
- **Categorías:** `GET /api/categorias` (`?todas=true`), `POST /api/categorias` (`admin`), `PATCH /api/categorias/:id` (`admin` — renombrar y/o cambiar estado), `DELETE /api/categorias/:id` (`admin` — bloquea con `409` si tiene platos asociados).
- **Menús:** `GET /api/menus` (`pagina`, `limite`, `termino`, `categoria`, `etiqueta`, `soloDisponibles`, `orden`), `GET /api/menus/:id`, `POST /api/menus` (`admin`, `FormData`), `PUT /api/menus/:id` (`admin`, `FormData`), `PATCH /api/menus/:id` (`admin`), `DELETE /api/menus/:id` (`admin`), `POST /api/menus/restaurar` (`admin`).
- **Pedidos y Pagos:** `POST /api/pedidos` (`cliente`), `GET /api/pedidos/mis-pedidos`, `GET /api/pedidos/:id`, `GET /api/pedidos` (`admin` + estadísticas), `PATCH /api/pedidos/:id` (`admin`), `POST /api/pedidos/:id/pagar` (`cliente`, Mercado Pago SDK v3), `PATCH /api/pedidos/:id/pago-salon`, `POST /api/pedidos/webhook` (HMAC-SHA256 fail-closed).

## 🧪 Pruebas en Postman (Local y Producción)

Importá la colección [`docs/La-Brasa-y-Mesa.postman_collection.json`](./docs/La-Brasa-y-Mesa.postman_collection.json) y definí la variable `baseUrl` (`http://localhost:3001/api` o `https://la-brasa-mesa-backend.onrender.com/api`).

## 🚀 Deploy en Render + MongoDB Atlas

1. **MongoDB Atlas:** habilitar `0.0.0.0/0` en Network Access y copiar la URI en `MONGO_URI`.
2. **Render:** conectar este repositorio (`branch: main`), Build Command: `pnpm install` (ejecuta `postinstall` -> `tsc`), Start Command: `pnpm start`.
3. Configurar en **Environment**:
   - `NODE_ENV=produccion`
   - `CORS_ORIGINS=https://la-brasa-mesa-dev.vercel.app`
   - `CLIENT_URL=https://la-brasa-mesa-dev.vercel.app`
   - `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `RESTAURANT_EMAIL`
   - `MONGO_URI`, `JWT_SECRET`, Cloudinary y `MP_ACCESS_TOKEN` / `MP_WEBHOOK_SECRET`.

### URLs publicadas
- **API Backend (Render):** `https://la-brasa-mesa-backend.onrender.com/api`
- **Frontend (Vercel):** `https://la-brasa-mesa-dev.vercel.app`

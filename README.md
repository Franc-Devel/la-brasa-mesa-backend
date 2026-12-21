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
pnpm run seed    # Carga 7 categorías, 18 platos (10 MasterChef, 5 clásicos y 11 opciones Sin TACC) y cuentas de prueba opcionales
pnpm run dev
```

### Variables de entorno principales (ver `.env.example`)
- **Base y seguridad:** `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGINS`, `CLIENT_URL`
- **SMTP (Mailtrap / correo):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `RESTAURANT_EMAIL`
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Mercado Pago SDK v3:** `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`
- **Seed inicial (opcional):** `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_CLIENT_EMAIL`, `SEED_CLIENT_PASSWORD`

> El servidor valida `MONGO_URI` y `JWT_SECRET` al iniciar y finaliza con error si MongoDB no responde. El seed no sobreescribe cuentas existentes.

## 📡 Endpoints (`/api`)
- **Salud:** `GET /api/health`
- **Usuarios:** `POST /api/usuarios/registro`, `POST /api/usuarios/verificar`, `POST /api/usuarios/nuevo-codigo`, `POST /api/usuarios/login`, `POST /api/usuarios/logout`, `GET /api/usuarios/sesion` (pública, sin `401`), `GET/PUT /api/usuarios/perfil`, `POST /api/usuarios/contacto`, `GET/POST /api/usuarios` (`admin`), `PATCH /api/usuarios/:id/estado` (`admin`), `DELETE /api/usuarios/:id` (`admin`).
- **Categorías:** `GET /api/categorias` (`?todas=true`), `POST /api/categorias` (`admin`), `PATCH /api/categorias/:id/estado` (`admin`).
- **Menús:** `GET /api/menus` (`pagina`, `limite`, `termino`, `categoria`, `etiqueta`, `soloDisponibles`, `orden`), `GET /api/menus/:id`, `POST /api/menus` (`admin`, `FormData`), `PUT /api/menus/:id` (`admin`, `FormData`), `PATCH /api/menus/:id/estado` (`admin`), `DELETE /api/menus/:id` (`admin`), `POST /api/menus/restaurar` (`admin`).
- **Pedidos y Pagos:** `POST /api/pedidos` (`cliente`), `GET /api/pedidos/mis-pedidos`, `GET /api/pedidos/:id`, `GET /api/pedidos` (`admin` + estadísticas), `PATCH /api/pedidos/:id/estado` (`admin`), `POST /api/pedidos/:id/pagar` (`cliente`, Mercado Pago SDK v3), `PATCH /api/pedidos/:id/pago-salon`, `POST /api/pedidos/webhook` (HMAC-SHA256 fail-closed).

## 🧪 Pruebas en Postman (Local y Producción)

Importá la colección [`docs/La-Brasa-y-Mesa.postman_collection.json`](./docs/La-Brasa-y-Mesa.postman_collection.json) y definí la variable `baseUrl` (`http://localhost:3001/api` o tu URL de Render `https://<tu-servicio>.onrender.com/api`).

| Código | Caso de prueba sugerido |
| :---: | :--- |
| **`200`** | `GET /health`, `GET /usuarios/sesion`, `GET /menus`, `GET /categorias`, `POST /usuarios/login`, `GET /usuarios/perfil`, `PATCH /pedidos/:id/estado` |
| **`201`** | `POST /usuarios/registro`, `POST /categorias` (`admin`), `POST /menus` (`admin`), `POST /pedidos` (`cliente`) |
| **`400`** | Validación inválida (`precio` fuera de rango, `ObjectId` mal formado, plato `no_disponible` al crear pedido, duplicado de categoría) |
| **`401`** | Acceso sin cookie `token` a `/usuarios/perfil` o `/pedidos/mis-pedidos`, credenciales incorrectas en `/usuarios/login` o firma inválida en `/pedidos/webhook` |
| **`403`** | Usuario `cliente` intentando `POST /menus` o `GET /pedidos`, cuenta inactiva o no verificada en `/usuarios/login`, o `admin` intentando `POST /pedidos` |
| **`404`** | `GET /menus/:id` o `GET /pedidos/:id` con `ObjectId` válido inexistente |
| **`409`** | `POST /usuarios/registro` con un correo electrónico ya registrado |

## 🚀 Deploy en Render + MongoDB Atlas

1. **MongoDB Atlas:**
   - Crear cluster y usuario de base de datos con contraseña segura.
   - En **Network Access**, habilitar `0.0.0.0/0` para permitir conexiones desde Render.
   - Copiar la URI de conexión en `MONGO_URI`.
2. **Render (Web Service independiente del frontend):**
   - Conectar este repositorio (`branch: main` una vez verificado el sistema completo en `dev`), Build Command: `pnpm install`, Start Command: `pnpm start`.
   - Configurar todas las variables de `.env.example` en **Environment**:
     - `NODE_ENV=produccion` *(activa cookies `secure: true` y `sameSite: "none"`)*
     - `CORS_ORIGINS=https://<tu-frontend>` *(dominio exacto sin `/` al final)*
     - `CLIENT_URL=https://<tu-frontend>`
     - `MONGO_URI`, `JWT_SECRET`, credenciales SMTP, Cloudinary y `MP_ACCESS_TOKEN` / `MP_WEBHOOK_SECRET`.
   - Verificar `GET https://la-brasa-mesa-backend.onrender.com/api/health` → `200 { "ok": true }`.

### URLs publicadas
- **API Backend (Render):** `https://la-brasa-mesa-backend.onrender.com/api`
- **Frontend (Vercel):** `https://la-brasa-mesa-dev.vercel.app`

# CampusEats

API REST de CampusEats con Express, PostgreSQL y Prisma. `servidor.js` se conserva como ejercicio de HTTP nativo de la semana 3; la API actual arranca desde `src/server.js`.

## Requisitos

- Node.js 22 o superior.
- PostgreSQL configurado en `DATABASE_URL`.
- Variables `JWT_SECRET`, `ADMIN_PASSWORD` y `CUSTOMER_PASSWORD` configuradas en `.env`. Usa un secreto aleatorio para JWT y claves propias.

## Arranque

```powershell
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

La API queda en `http://localhost:4000`. Prisma Studio se abre con `npx prisma studio`. El seed repetible crea `admin@campuseats.co` y `ana@ucaldas.edu.co` con las claves de entorno y guarda sus hashes con bcrypt.

## Rutas principales

- `POST /api/auth/registro` con `nombre`, `email` y `password` (mínimo 8 caracteres). El rol inicial siempre es `CLIENTE`.
- `POST /api/auth/login` con `email` y `password`; devuelve un token JWT.
- `GET /api/productos?disponibles=true&buscar=jugo` y `GET /api/productos/:id` son públicos.
- `POST /api/productos`, `PATCH /api/productos/:id`, `PATCH /api/productos/:id/stock` y `DELETE /api/productos/:id` requieren token de `ADMIN`.
- `POST /api/pedidos` requiere token de `CLIENTE` y un arreglo `items` con `productoId` y `cantidad`. El usuario se toma del token.
- `GET /api/pedidos` requiere autenticación. Clientes ven solo sus pedidos; administradores ven todos. `GET /api/pedidos/:id` aplica la misma regla.
- `GET /api/usuarios` y `GET /api/usuarios/:id` requieren token de `ADMIN`.

## Ejecutar todo con Docker (semana 12)

```powershell
docker compose up --build -d
docker compose exec api npx prisma db seed
```

Abre `http://localhost:4000/admin.html`. PostgreSQL, Redis, las fotos y la API quedan aislados en la red de Compose y los datos sobreviven al reinicio mediante volúmenes. Para apagar sin borrar datos usa `docker compose down`.

Envía el token en `Authorization: Bearer <token>`. Las contraseñas de usuarios se almacenan con bcrypt. Los cambios de stock y la creación de pedidos usan transacciones/actualizaciones condicionadas para evitar stock negativo.

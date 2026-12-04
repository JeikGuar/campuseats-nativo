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

La puerta pública queda en `http://localhost:4000` (gateway) y reenvía la API al core en `http://localhost:4001`. Prisma Studio se abre con `npx prisma studio`. El seed repetible crea `admin@campuseats.co` y `ana@ucaldas.edu.co` con las claves de entorno y guarda sus hashes con bcrypt.

## Rutas principales

- `POST /api/auth/registro` con `nombre`, `email` y `password` (mínimo 8 caracteres). El rol inicial siempre es `CLIENTE`.
- `POST /api/auth/login` con `email` y `password`; devuelve un token JWT.
- `GET /api/productos?disponibles=true&buscar=jugo` y `GET /api/productos/:id` son públicos.
- `POST /api/productos`, `PATCH /api/productos/:id`, `PATCH /api/productos/:id/stock` y `DELETE /api/productos/:id` requieren token de `ADMIN`.
- `POST /api/pedidos` requiere token de `CLIENTE` y un arreglo `items` con `productoId` y `cantidad`. El usuario se toma del token.
- `GET /api/pedidos` requiere autenticación. Clientes ven solo sus pedidos; administradores ven todos. `GET /api/pedidos/:id` aplica la misma regla.
- `GET /api/usuarios` y `GET /api/usuarios/:id` requieren token de `ADMIN`.
- `GET /api/reportes/ventas-dia` requiere token de `ADMIN` y cachea el reporte en Redis durante 60 segundos.

## Arquitectura hasta la semana 12

- `src/`: core en capas, con JWT, roles, uploads, email/SMS, Socket.IO y Redis.
- `servicios/gateway/`: única puerta pública en el puerto 4000; reenvía las rutas al core y conserva el upgrade de Socket.IO.
- `servicios/notificaciones/` y `servicios/pagos/`: servicios independientes, cada uno con su `Dockerfile`, `package-lock.json` y `.env.example`.
- PostgreSQL y Redis solo son accesibles dentro de la red de Compose; Redis cachea el listado de productos y los uploads viven en un volumen.

En Compose, el gateway escucha en `4000`, el core en `4001`, notificaciones en `4002` y pagos en `4003`. Solo el gateway publica un puerto hacia el equipo host; el gateway espera a que el healthcheck del core sea saludable antes de iniciar.

## Ejecutar todo con Docker (semana 12)

```powershell
docker compose up --build -d
docker compose exec core npx prisma db seed
```

Abre `http://localhost:4000/admin.html`. PostgreSQL, Redis, las fotos y la API quedan aislados en la red de Compose y los datos sobreviven al reinicio mediante volúmenes. Para apagar sin borrar datos usa `docker compose down`.

Envía el token en `Authorization: Bearer <token>`. Las contraseñas de usuarios se almacenan con bcrypt. Los cambios de stock y la creación de pedidos usan transacciones/actualizaciones condicionadas para evitar stock negativo.

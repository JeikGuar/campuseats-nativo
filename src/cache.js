import { createClient } from 'redis';

let cliente;
let conexion;

function obtenerCliente() {
  if (!process.env.REDIS_URL) return null;
  if (!cliente) {
    cliente = createClient({ url: process.env.REDIS_URL });
    cliente.on('error', (error) => console.warn('Redis no disponible:', error.message));
    conexion = cliente.connect().catch(() => null);
  }
  return cliente;
}

export async function cacheGet(clave) {
  const redis = obtenerCliente();
  if (!redis) return null;
  try {
    await conexion;
    const valor = await redis.get(clave);
    return valor ? JSON.parse(valor) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(clave, valor, segundos = 30) {
  const redis = obtenerCliente();
  if (!redis) return;
  try {
    await conexion;
    await redis.set(clave, JSON.stringify(valor), { EX: segundos });
  } catch {
    // Redis es una optimización: si se cae, la API sigue usando PostgreSQL.
  }
}

export async function cacheDel(patron) {
  const redis = obtenerCliente();
  if (!redis) return;
  try {
    await conexion;
    const claves = [];
    for await (const clave of redis.scanIterator({ MATCH: patron, COUNT: 100 })) claves.push(clave);
    if (claves.length) await redis.del(claves);
  } catch {
    // La invalidación también debe ser tolerante a fallos.
  }
}

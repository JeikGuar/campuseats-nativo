const base = process.env.PAGOS_URL ?? 'http://localhost:4003';

export async function cobrar({ monto, referencia }) {
  const respuesta = await fetch(`${base}/pagos/cobrar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-servicio-token': process.env.TOKEN_INTERNO ?? '' },
    body: JSON.stringify({ monto, referencia }),
    signal: AbortSignal.timeout(5000),
  });
  const datos = await respuesta.json();
  if (respuesta.status === 402) return { aprobado: false, motivo: datos.motivo };
  if (!respuesta.ok) throw new Error(`pagos respondió ${respuesta.status}`);
  return { aprobado: true, transaccionId: datos.transaccionId };
}

export async function reembolsar(transaccionId) {
  const respuesta = await fetch(`${base}/pagos/reembolsar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-servicio-token': process.env.TOKEN_INTERNO ?? '' },
    body: JSON.stringify({ transaccionId }),
    signal: AbortSignal.timeout(5000),
  });
  if (!respuesta.ok) throw new Error(`pagos respondió ${respuesta.status} al reembolsar`);
  return respuesta.json();
}

const base = process.env.NOTIFICACIONES_URL ?? 'http://localhost:4002';

async function enviar(ruta, body) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-servicio-token': process.env.TOKEN_INTERNO ?? '' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  if (!respuesta.ok) throw new Error(`notificaciones respondió ${respuesta.status}`);
  return respuesta.json();
}

export function enviarConfirmacionPedido(destinatario, pedido) {
  return enviar('/notificaciones/email-pedido', { destinatario, pedido });
}

export function enviarSms(telefono, mensaje) {
  return enviar('/notificaciones/sms', { telefono, mensaje });
}

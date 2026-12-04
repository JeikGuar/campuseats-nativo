// Interfaz del proveedor SMS. En desarrollo no hay proveedor configurado.
// La semana 15 puede reemplazar esta implementación por Twilio u otro servicio.
export async function enviarSms(numero, mensaje) {
  if (!process.env.SMS_URL) {
    console.log(`[SMS simulado] ${numero}: ${mensaje}`);
    return { simulado: true };
  }

  const respuesta = await fetch(process.env.SMS_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ numero, mensaje }),
  });
  if (!respuesta.ok) throw new Error(`Proveedor SMS respondió ${respuesta.status}`);
  return respuesta.json();
}

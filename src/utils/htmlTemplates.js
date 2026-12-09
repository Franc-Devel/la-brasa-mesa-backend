export const escaparHtml = (texto = "") =>
  String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const templateVerificacion = ({ nombre, codigo, esReenvio = false }) => {
  const nombreSeguro = escaparHtml(nombre);
  const titulo = esReenvio
    ? `Hola, ${nombreSeguro}`
    : `¡Registro exitoso, ${nombreSeguro}!`;
  const cuerpo = esReenvio
    ? "Tu nuevo código de verificación (vence en 15 minutos) es:"
    : "Gracias por sumarte a <strong>La Brasa &amp; Mesa</strong>. Para activar tu cuenta e ingresar a hacer pedidos, usá el siguiente código (vence en 15 minutos):";

  return `
    <div style="font-family:sans-serif; background:#14110f; color:#faf6f0; padding:24px; border-radius:10px;">
      <h2 style="color:#e07a5f;">${titulo}</h2>
      <p>${cuerpo}</p>
      <p style="font-size:28px; font-weight:bold; letter-spacing:4px; color:#f2cc8f;">${escaparHtml(codigo)}</p>
    </div>
  `;
};

export const templateContactoCliente = ({ nombre, mensaje }) => `
  <div style="font-family:sans-serif; background:#14110f; color:#faf6f0; padding:24px; border-radius:10px;">
    <h2 style="color:#e07a5f;">¡Gracias por escribirnos, ${escaparHtml(nombre)}!</h2>
    <p>Recibimos tu mensaje correctamente. Nuestro equipo te responderá a la brevedad.</p>
    <blockquote style="border-left:3px solid #e07a5f; padding-left:12px; color:#d6ccc2;">${escaparHtml(mensaje)}</blockquote>
  </div>
`;

export const templateContactoRestaurante = ({ nombre, email, mensaje }) => `
  <p><strong>Nombre:</strong> ${escaparHtml(nombre)}</p>
  <p><strong>Email:</strong> ${escaparHtml(email)}</p>
  <p><strong>Mensaje:</strong> ${escaparHtml(mensaje)}</p>
`;

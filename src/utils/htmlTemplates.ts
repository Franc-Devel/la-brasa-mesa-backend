const ESTILO_CAJA =
  'style="font-family:sans-serif;background:#14110f;color:#faf6f0;padding:24px;border-radius:10px"';

const MAPA_ESCAPE_HTML: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export const escaparHtml = (texto = ""): string =>
  String(texto).replace(/[&<>"']/g, (caracter) => MAPA_ESCAPE_HTML[caracter] ?? caracter);

export const escaparRegex = (texto: string): string =>
  texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

interface DatosVerificacionTemplate {
  nombre: string;
  codigo: string;
  esReenvio?: boolean;
}

export const templateVerificacion = ({
  nombre,
  codigo,
  esReenvio = false,
}: DatosVerificacionTemplate): string => {
  const nombreSeguro = escaparHtml(nombre);
  const titulo = esReenvio ? `Hola, ${nombreSeguro}` : `¡Registro exitoso, ${nombreSeguro}!`;
  const mensaje = esReenvio
    ? "Tu nuevo código de verificación (vence en 15 minutos) es:"
    : "Gracias por sumarte a <strong>La Brasa &amp; Mesa</strong>. Usá este código para activar tu cuenta (vence en 15 minutos):";
  return `<div ${ESTILO_CAJA}><h2 style="color:#e07a5f">${titulo}</h2><p>${mensaje}</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px;color:#f2cc8f">${escaparHtml(codigo)}</p></div>`;
};

interface DatosContactoClienteTemplate {
  nombre: string;
  mensaje: string;
}

export const templateContactoCliente = ({
  nombre,
  mensaje,
}: DatosContactoClienteTemplate): string =>
  `<div ${ESTILO_CAJA}><h2 style="color:#e07a5f">¡Gracias por escribirnos, ${escaparHtml(nombre)}!</h2><p>Recibimos tu mensaje y te responderemos a la brevedad.</p><blockquote style="border-left:3px solid #e07a5f;padding-left:12px;color:#d6ccc2">${escaparHtml(mensaje)}</blockquote></div>`;

interface DatosContactoRestauranteTemplate {
  nombre: string;
  email: string;
  mensaje: string;
}

export const templateContactoRestaurante = ({
  nombre,
  email,
  mensaje,
}: DatosContactoRestauranteTemplate): string =>
  `<p><strong>Nombre:</strong> ${escaparHtml(nombre)}</p><p><strong>Email:</strong> ${escaparHtml(email)}</p><p><strong>Mensaje:</strong> ${escaparHtml(mensaje)}</p>`;

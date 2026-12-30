import nodemailer, { type Transporter } from "nodemailer";

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

export interface OpcionesCorreo {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

export interface ResultadoEnvioCorreo {
  sent: boolean;
  skipped?: boolean;
  provider: "brevo" | "smtp" | "none";
  messageId?: string;
}

const crearTransporterSmtp = (): Transporter | null => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  const puerto = Number(SMTP_PORT) || 587;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: puerto,
    secure: puerto === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
};

const transporterSmtp = !process.env.BREVO_API_KEY ? crearTransporterSmtp() : null;

transporterSmtp?.verify().catch((error: Error) => {
  console.error("Error SMTP:", error.message);
});

const enviarConBrevo = async ({
  to,
  subject,
  html,
  replyTo,
}: OpcionesCorreo): Promise<ResultadoEnvioCorreo> => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    throw new Error("Falta definir BREVO_API_KEY");
  }

  const senderEmail =
    process.env.BREVO_SENDER_EMAIL ||
    process.env.RESTAURANT_EMAIL ||
    "no-reply@labrasaymesa.com";
  const senderName = process.env.BREVO_SENDER_NAME || "La Brasa & Mesa";

  const payload: Record<string, unknown> = {
    sender: { name: senderName, email: senderEmail },
    to: [{ email: to }],
    subject,
    htmlContent: html,
  };

  if (replyTo) {
    payload.replyTo = { email: replyTo };
  }

  const respuesta = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!respuesta.ok) {
    const detalleError = await respuesta.text().catch(() => "");
    throw new Error(
      `Brevo API respondió HTTP ${respuesta.status}: ${detalleError || respuesta.statusText}`
    );
  }

  const datos = (await respuesta.json().catch(() => ({}))) as { messageId?: string };
  return { sent: true, provider: "brevo", messageId: datos.messageId };
};

export const enviarCorreo = async (
  opciones: OpcionesCorreo
): Promise<ResultadoEnvioCorreo> => {
  if (process.env.BREVO_API_KEY) {
    return enviarConBrevo(opciones);
  }

  if (transporterSmtp) {
    const senderEmail =
      process.env.BREVO_SENDER_EMAIL ||
      process.env.RESTAURANT_EMAIL ||
      "no-reply@labrasaymesa.com";
    const info = await transporterSmtp.sendMail({
      from: `"La Brasa & Mesa" <${senderEmail}>`,
      to: opciones.to,
      subject: opciones.subject,
      html: opciones.html,
      replyTo: opciones.replyTo,
    });
    return { sent: true, provider: "smtp", messageId: info.messageId };
  }

  return { sent: false, skipped: true, provider: "none" };
};

export default transporterSmtp;

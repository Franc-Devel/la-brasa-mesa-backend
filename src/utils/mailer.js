import nodemailer from "nodemailer";

const smtpConfigurado = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
);

const transporter = smtpConfigurado
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 2525,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;

if (transporter) {
  transporter
    .verify()
    .then(() => console.info("Servidor SMTP listo (Mailtrap conectado)"))
    .catch((error) => console.error("Error SMTP:", error.message));
}

export const enviarCorreo = async ({ to, subject, html }) => {
  if (!transporter) {
    console.info(
      `[SMTP no configurado] Correo omitido para ${to} — Asunto: ${subject}`
    );
    return { skipped: true };
  }
  return transporter.sendMail({
    from: '"La Brasa & Mesa" <no-reply@labrasaymesa.com>',
    to,
    subject,
    html,
  });
};

export default transporter;

import crypto from "crypto";
import { MercadoPagoConfig } from "mercadopago";

export const obtenerClienteMP = () => {
  if (!process.env.MP_ACCESS_TOKEN) {
    throw new Error("Falta definir MP_ACCESS_TOKEN en las variables de entorno");
  }
  return new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
};

export const validarFirmaWebhook = (req, secret) => {
  const xSignature = req.headers["x-signature"];
  const xRequestId = req.headers["x-request-id"];
  const dataId = req.query?.["data.id"] || req.body?.data?.id;

  if (!xSignature || !xRequestId || !dataId) return false;

  const partes = Object.fromEntries(
    xSignature.split(",").map((p) => {
      const [k, v] = p.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  if (!partes.ts || !partes.v1) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${partes.ts};`;
  const hmac = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

  const hmacBuf = Buffer.from(hmac);
  const v1Buf = Buffer.from(partes.v1);
  if (hmacBuf.length !== v1Buf.length) return false;
  return crypto.timingSafeEqual(hmacBuf, v1Buf);
};

export const mapearEstadoPagoMP = (status) => {
  const estado = String(status || "").toLowerCase();
  if (["processed", "paid", "approved"].includes(estado)) return "aprobado";
  if (["failed", "rejected"].includes(estado)) return "rechazado";
  return "pendiente";
};

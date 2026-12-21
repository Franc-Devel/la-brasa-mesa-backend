import crypto from "crypto";
import { MercadoPagoConfig, Payment } from "mercadopago";

export const obtenerClienteMP = () => {
  if (!process.env.MP_ACCESS_TOKEN) {
    throw new Error("Falta definir MP_ACCESS_TOKEN en las variables de entorno");
  }
  return new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
};

export const obtenerIdWebhook = (req) => {
  const queryId = req.query?.["data.id"];
  const bodyId = req.body?.data?.id;
  const dataId = queryId ?? bodyId;

  if (typeof dataId !== "string" || !/^[A-Za-z0-9]+$/.test(dataId)) return null;
  if (bodyId != null && (typeof bodyId !== "string" || bodyId.toLowerCase() !== dataId.toLowerCase())) {
    return null;
  }

  return dataId;
};

export const validarFirmaWebhook = (req, secret) => {
  const signature = req.headers["x-signature"];
  const requestId = req.headers["x-request-id"];
  const dataId = obtenerIdWebhook(req);

  if (typeof signature !== "string" || typeof requestId !== "string" || !requestId || !dataId || !secret) {
    return false;
  }

  const partes = Object.fromEntries(
    signature.split(",").map((parte) => parte.trim().split("=").map((valor) => valor.trim()))
  );
  if (!/^\d+$/.test(partes.ts ?? "") || !/^[a-f0-9]{64}$/i.test(partes.v1 ?? "")) return false;

  const recibida = Buffer.from(partes.v1, "hex");
  const coincide = (id) => {
    const manifest = `id:${id};request-id:${requestId};ts:${partes.ts};`;
    const esperada = crypto.createHmac("sha256", secret).update(manifest).digest();
    return crypto.timingSafeEqual(esperada, recibida);
  };

  // El simulador puede firmar el ID original. Otras notificaciones usan el ID normalizado.
  const normalizado = dataId.toLowerCase();
  return coincide(dataId) || (normalizado !== dataId && coincide(normalizado));
};

export const mapearEstadoPagoMP = (status) => {
  const estado = String(status || "").toLowerCase();
  if (["processed", "paid", "approved"].includes(estado)) return "aprobado";
  if (["failed", "rejected"].includes(estado)) return "rechazado";
  return "pendiente";
};

export const sincronizarEstadoPagoMP = async (pedido) => {
  if (!process.env.MP_ACCESS_TOKEN || !pedido?.orderIdMP || pedido.estadoPago !== "pendiente") {
    return pedido;
  }
  try {
    const extRef = pedido._id.toString();
    const { results = [] } = await new Payment(obtenerClienteMP()).search({
      options: { external_reference: extRef },
    });
    const pagos = results.filter((p) => String(p?.external_reference) === extRef);
    if (!pagos.length) return pedido;

    const aprobado = pagos.find(
      (p) =>
        mapearEstadoPagoMP(p?.status) === "aprobado" &&
        Number(p?.transaction_amount ?? 0) >= Number(pedido.costoTotal)
    );
    const nuevoEstado = aprobado
      ? "aprobado"
      : pagos.every((p) => mapearEstadoPagoMP(p?.status) === "rechazado")
        ? "rechazado"
        : "pendiente";

    if (nuevoEstado !== pedido.estadoPago) {
      pedido.estadoPago = nuevoEstado;
      await pedido.save();
    }
  } catch (error) {
    console.error("Error al sincronizar pago con Mercado Pago:", error.message);
  }
  return pedido;
};

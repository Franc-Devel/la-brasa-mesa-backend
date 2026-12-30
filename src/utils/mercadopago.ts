import crypto from "crypto";
import type { Request } from "express";
import { MercadoPagoConfig, Payment } from "mercadopago";
import {
  ESTADOS_MP_APROBADOS,
  ESTADOS_MP_RECHAZADOS,
  ESTADOS_PAGO,
  type EstadoPago,
} from "../constants/index.js";
import type { PedidoDocument } from "../models/pedido.js";

export const obtenerClienteMP = (): MercadoPagoConfig => {
  if (!process.env.MP_ACCESS_TOKEN) {
    throw new Error("Falta definir MP_ACCESS_TOKEN en las variables de entorno");
  }
  return new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
};

export const obtenerIdWebhook = (req: Request): string | null => {
  const queryId = req.query?.["data.id"];
  const bodyId = (req.body as { data?: { id?: unknown } } | undefined)?.data?.id;
  const dataId = queryId ?? bodyId;

  if (typeof dataId !== "string" || !/^[A-Za-z0-9]+$/.test(dataId)) return null;
  if (
    bodyId != null &&
    (typeof bodyId !== "string" || bodyId.toLowerCase() !== dataId.toLowerCase())
  ) {
    return null;
  }

  return dataId;
};

export const validarFirmaWebhook = (req: Request, secret: string): boolean => {
  const signature = req.headers["x-signature"];
  const requestId = req.headers["x-request-id"];
  const dataId = obtenerIdWebhook(req);

  if (
    typeof signature !== "string" ||
    typeof requestId !== "string" ||
    !requestId ||
    !dataId ||
    !secret
  ) {
    return false;
  }

  const partes = Object.fromEntries(
    signature
      .split(",")
      .map((parte) => parte.trim().split("=").map((valor) => valor.trim()))
  ) as Record<string, string | undefined>;

  if (
    !/^\d+$/.test(partes.ts ?? "") ||
    !/^[a-f0-9]{64}$/i.test(partes.v1 ?? "") ||
    !partes.v1
  ) {
    return false;
  }

  const recibida = Buffer.from(partes.v1, "hex");
  const coincide = (identificador: string): boolean => {
    const manifest = `id:${identificador};request-id:${requestId};ts:${partes.ts};`;
    const esperada = crypto.createHmac("sha256", secret).update(manifest).digest();
    return crypto.timingSafeEqual(esperada, recibida);
  };

  const normalizado = dataId.toLowerCase();
  return coincide(dataId) || (normalizado !== dataId && coincide(normalizado));
};

export const mapearEstadoPagoMP = (status: unknown): EstadoPago => {
  const estado = String(status || "").toLowerCase();
  if (ESTADOS_MP_APROBADOS.includes(estado)) return ESTADOS_PAGO.APROBADO;
  if (ESTADOS_MP_RECHAZADOS.includes(estado)) return ESTADOS_PAGO.RECHAZADO;
  return ESTADOS_PAGO.PENDIENTE;
};

export const sincronizarEstadoPagoMP = async (
  pedido: PedidoDocument
): Promise<PedidoDocument> => {
  if (
    !process.env.MP_ACCESS_TOKEN ||
    !pedido?.orderIdMP ||
    pedido.estadoPago !== ESTADOS_PAGO.PENDIENTE
  ) {
    return pedido;
  }
  try {
    const referenciaExterna = pedido._id.toString();
    const { results = [] } = await new Payment(obtenerClienteMP()).search({
      options: { external_reference: referenciaExterna },
    });
    const pagos = results.filter(
      (pagoItem) => String(pagoItem?.external_reference) === referenciaExterna
    );
    if (!pagos.length) return pedido;

    const pagoAprobado = pagos.find(
      (pagoItem) =>
        mapearEstadoPagoMP(pagoItem?.status) === ESTADOS_PAGO.APROBADO &&
        Number(pagoItem?.transaction_amount ?? 0) >= Number(pedido.costoTotal)
    );
    const nuevoEstado: EstadoPago = pagoAprobado
      ? ESTADOS_PAGO.APROBADO
      : pagos.every(
            (pagoItem) => mapearEstadoPagoMP(pagoItem?.status) === ESTADOS_PAGO.RECHAZADO
          )
        ? ESTADOS_PAGO.RECHAZADO
        : ESTADOS_PAGO.PENDIENTE;

    if (nuevoEstado !== pedido.estadoPago) {
      pedido.estadoPago = nuevoEstado;
      await pedido.save();
    }
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error("Error al sincronizar pago con Mercado Pago:", mensaje);
  }
  return pedido;
};

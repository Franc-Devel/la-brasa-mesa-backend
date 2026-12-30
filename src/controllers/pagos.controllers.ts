import { randomUUID } from "crypto";
import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { Order, Payment } from "mercadopago";
import {
  ESTADOS_PAGO,
  ESTADOS_PEDIDO,
  MP_CONFIG,
  ROLES,
} from "../constants/index.js";
import Pedido from "../models/pedido.js";
import Usuario from "../models/usuario.js";
import {
  mapearEstadoPagoMP,
  obtenerClienteMP,
  obtenerIdWebhook,
  sincronizarEstadoPagoMP,
  validarFirmaWebhook,
} from "../utils/mercadopago.js";

interface RespuestaOrdenMP {
  id?: string;
  checkout_url?: string;
  status?: string;
  external_reference?: string;
  transactions?: {
    payments?: Array<{
      payment_method?: {
        ticket_url?: string;
      };
    }>;
  };
}

export const iniciarPagoPedido = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const pedido = await Pedido.findById(req.params.id);
    if (!pedido) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Pedido no encontrado" });
    }
    if (pedido.usuario.toString() !== req.user?.id) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ mensaje: "No podés pagar un pedido de otro usuario" });
    }
    if (pedido.estadoPago === ESTADOS_PAGO.APROBADO) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ mensaje: "Este pedido ya se encuentra abonado" });
    }
    if (pedido.estado === ESTADOS_PEDIDO.CANCELADO) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ mensaje: "Un pedido cancelado no se puede pagar" });
    }

    const usuario = await Usuario.findById(req.user?.id).select(
      "email nombre apellido"
    );
    if (!usuario) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Usuario no encontrado" });
    }

    const orderClient = new Order(obtenerClienteMP());
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const construirUrlResultado = (rutaResultado: string): string => {
      const url = new URL(`/pago/resultado/${rutaResultado}`, clientUrl);
      url.searchParams.set("pedido", pedido.id);
      return url.toString();
    };

    const mpResponse = (await orderClient.create({
      body: {
        type: MP_CONFIG.TIPO_ORDEN,
        processing_mode: MP_CONFIG.MODO_PROCESAMIENTO,
        total_amount: pedido.costoTotal.toFixed(2),
        external_reference: pedido._id.toString(),
        payer: { email: usuario.email },
        items: pedido.menus.map((item) => ({
          title: item.nombre,
          unit_price: item.precioUnitario.toFixed(2),
          quantity: item.cantidad,
        })),
        config: {
          online: {
            success_url: construirUrlResultado(MP_CONFIG.RUTA_EXITO),
            failure_url: construirUrlResultado(MP_CONFIG.RUTA_ERROR),
            pending_url: construirUrlResultado(MP_CONFIG.RUTA_PENDIENTE),
            auto_return: MP_CONFIG.AUTO_RETURN,
          },
        },
      } as never,
      requestOptions: { idempotencyKey: randomUUID() },
    })) as unknown as RespuestaOrdenMP;

    pedido.orderIdMP = mpResponse?.id || "";
    pedido.estadoPago = ESTADOS_PAGO.PENDIENTE;
    await pedido.save();

    const checkoutUrl =
      mpResponse?.checkout_url ||
      mpResponse?.transactions?.payments?.[0]?.payment_method?.ticket_url ||
      "";

    return res.status(StatusCodes.OK).json({
      mensaje: "Orden de pago generada en Mercado Pago",
      orderIdMP: pedido.orderIdMP,
      checkout_url: checkoutUrl,
      pedido,
    });
  } catch (error) {
    console.error("Error al iniciar pago en Mercado Pago:", error);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      mensaje:
        "No se pudo iniciar el pago con Mercado Pago. Verificá MP_ACCESS_TOKEN o elegí pago en salón.",
    });
  }
};

export const confirmarPagoSalon = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const pedido = await Pedido.findById(req.params.id);
    if (!pedido) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Pedido no encontrado" });
    }
    if (
      pedido.usuario.toString() !== req.user?.id &&
      req.user?.rol !== ROLES.ADMIN
    ) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ mensaje: "Acceso denegado" });
    }
    if (
      pedido.estado === ESTADOS_PEDIDO.CANCELADO ||
      pedido.estadoPago === ESTADOS_PAGO.APROBADO
    ) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        mensaje: "Este pedido no admite un cambio de modalidad de pago",
      });
    }

    pedido.estadoPago = ESTADOS_PAGO.PENDIENTE;
    await pedido.save();
    return res.status(StatusCodes.OK).json({
      mensaje: "Pago en salón registrado. Abonás al mozo o en caja.",
      pedido,
    });
  } catch (error) {
    console.error("Error al confirmar pago en salón:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al registrar modalidad de pago" });
  }
};

export const recibirWebhookMP = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const webhookSecret = process.env.MP_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res
        .status(StatusCodes.INTERNAL_SERVER_ERROR)
        .json({ mensaje: "Webhook no configurado en el servidor" });
    }
    if (!validarFirmaWebhook(req, webhookSecret)) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ mensaje: "Firma de webhook inválida" });
    }

    const dataId = obtenerIdWebhook(req);
    if (!dataId) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ mensaje: "Identificador de notificación inválido" });
    }

    const bodyWebhook = req.body as { type?: string } | undefined;
    const esPago =
      bodyWebhook?.type === MP_CONFIG.TIPO_WEBHOOK_PAGO ||
      req.query?.topic === MP_CONFIG.TIPO_WEBHOOK_PAGO ||
      /^\d+$/.test(dataId);
    const clienteMP = obtenerClienteMP();

    if (esPago) {
      const mpPago = await new Payment(clienteMP).get({ id: dataId });
      const referenciaExterna = mpPago?.external_reference;
      if (!referenciaExterna) {
        return res.status(StatusCodes.OK).json({ recibido: true });
      }

      const pedido = await Pedido.findById(referenciaExterna);
      if (!pedido) {
        return res
          .status(StatusCodes.NOT_FOUND)
          .json({ mensaje: "Pedido no encontrado" });
      }
      if (pedido.estadoPago === ESTADOS_PAGO.APROBADO) {
        return res
          .status(StatusCodes.OK)
          .json({ recibido: true, estadoPago: ESTADOS_PAGO.APROBADO });
      }

      const estadoMapeado = mapearEstadoPagoMP(mpPago?.status);
      if (
        estadoMapeado !== ESTADOS_PAGO.APROBADO ||
        Number(mpPago?.transaction_amount ?? 0) >= Number(pedido.costoTotal)
      ) {
        pedido.estadoPago = estadoMapeado;
        await pedido.save();
      }
      return res
        .status(StatusCodes.OK)
        .json({ recibido: true, estadoPago: pedido.estadoPago });
    }

    const mpOrder = (await new Order(clienteMP).get({
      id: dataId,
    })) as unknown as RespuestaOrdenMP;
    const referenciaExterna = mpOrder?.external_reference;
    if (!referenciaExterna) {
      return res.status(StatusCodes.OK).json({ recibido: true });
    }

    const pedido = await Pedido.findById(referenciaExterna);
    if (!pedido) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Pedido no encontrado" });
    }
    if (pedido.orderIdMP !== String(mpOrder.id)) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ mensaje: "La orden de pago no coincide con el pedido" });
    }
    if (pedido.estadoPago === ESTADOS_PAGO.APROBADO) {
      return res
        .status(StatusCodes.OK)
        .json({ recibido: true, estadoPago: ESTADOS_PAGO.APROBADO });
    }

    const estadoOrden = mapearEstadoPagoMP(mpOrder?.status);
    if (estadoOrden !== ESTADOS_PAGO.PENDIENTE) {
      pedido.estadoPago = estadoOrden;
      await pedido.save();
    } else {
      await sincronizarEstadoPagoMP(pedido);
    }

    return res
      .status(StatusCodes.OK)
      .json({ recibido: true, estadoPago: pedido.estadoPago });
  } catch (error) {
    console.error("Error en webhook MP:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al procesar webhook" });
  }
};

import { randomUUID } from "crypto";
import { Order, Payment } from "mercadopago";
import Pedido from "../models/pedido.js";
import Usuario from "../models/usuario.js";
import {
  mapearEstadoPagoMP,
  obtenerClienteMP,
  obtenerIdWebhook,
  sincronizarEstadoPagoMP,
  validarFirmaWebhook,
} from "../utils/mercadopago.js";

export const iniciarPagoPedido = async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id);
    if (!pedido) return res.status(404).json({ mensaje: "Pedido no encontrado" });
    if (pedido.usuario.toString() !== req.user.id) {
      return res.status(403).json({ mensaje: "No podés pagar un pedido de otro usuario" });
    }
    if (pedido.estadoPago === "aprobado") {
      return res.status(400).json({ mensaje: "Este pedido ya se encuentra abonado" });
    }
    if (pedido.estado === "cancelado") {
      return res.status(400).json({ mensaje: "Un pedido cancelado no se puede pagar" });
    }

    const usuario = await Usuario.findById(req.user.id).select("email nombre");
    if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado" });

    const orderClient = new Order(obtenerClienteMP());
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const urlResultado = (estado) => {
      const url = new URL(`/pago/resultado/${estado}`, clientUrl);
      url.searchParams.set("pedido", pedido.id);
      return url.toString();
    };

    const mpResponse = await orderClient.create({
      body: {
        type: "online",
        processing_mode: "manual",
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
            success_url: urlResultado("exito"),
            failure_url: urlResultado("error"),
            pending_url: urlResultado("pendiente"),
            auto_return: "all",
          },
        },
      },
      requestOptions: { idempotencyKey: randomUUID() },
    });

    pedido.orderIdMP = mpResponse?.id || "";
    pedido.estadoPago = "pendiente";
    await pedido.save();

    const checkoutUrl =
      mpResponse?.checkout_url ||
      mpResponse?.transactions?.payments?.[0]?.payment_method?.ticket_url ||
      "";

    res.status(200).json({
      mensaje: "Orden de pago generada en Mercado Pago",
      orderIdMP: pedido.orderIdMP,
      checkout_url: checkoutUrl,
      pedido,
    });
  } catch (error) {
    console.error("Error al iniciar pago en Mercado Pago:", error);
    res.status(500).json({
      mensaje:
        "No se pudo iniciar el pago con Mercado Pago. Verificá MP_ACCESS_TOKEN o elegí pago en salón.",
    });
  }
};

export const confirmarPagoSalon = async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id);
    if (!pedido) return res.status(404).json({ mensaje: "Pedido no encontrado" });
    if (pedido.usuario.toString() !== req.user.id && req.user.rol !== "admin") {
      return res.status(403).json({ mensaje: "Acceso denegado" });
    }
    if (pedido.estado === "cancelado" || pedido.estadoPago === "aprobado") {
      return res.status(400).json({
        mensaje: "Este pedido no admite un cambio de modalidad de pago",
      });
    }

    pedido.estadoPago = "pendiente";
    await pedido.save();
    res.status(200).json({
      mensaje: "Pago en salón registrado. Abonás al mozo o en caja.",
      pedido,
    });
  } catch (error) {
    console.error("Error al confirmar pago en salón:", error);
    res.status(500).json({ mensaje: "Error al registrar modalidad de pago" });
  }
};

export const recibirWebhookMP = async (req, res) => {
  try {
    const webhookSecret = process.env.MP_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(500).json({ mensaje: "Webhook no configurado en el servidor" });
    }
    if (!validarFirmaWebhook(req, webhookSecret)) {
      return res.status(401).json({ mensaje: "Firma de webhook inválida" });
    }

    const dataId = obtenerIdWebhook(req);
    const esPago = req.body?.type === "payment" || req.query?.topic === "payment" || /^\d+$/.test(dataId);
    const clienteMP = obtenerClienteMP();

    if (esPago) {
      const mpPago = await new Payment(clienteMP).get({ id: dataId });
      const externalRef = mpPago?.external_reference;
      if (!externalRef) return res.status(200).json({ recibido: true });

      const pedido = await Pedido.findById(externalRef);
      if (!pedido) return res.status(404).json({ mensaje: "Pedido no encontrado" });
      if (pedido.estadoPago === "aprobado") {
        return res.status(200).json({ recibido: true, estadoPago: "aprobado" });
      }

      const estado = mapearEstadoPagoMP(mpPago?.status);
      if (estado !== "aprobado" || Number(mpPago?.transaction_amount ?? 0) >= Number(pedido.costoTotal)) {
        pedido.estadoPago = estado;
        await pedido.save();
      }
      return res.status(200).json({ recibido: true, estadoPago: pedido.estadoPago });
    }

    const mpOrder = await new Order(clienteMP).get({ id: dataId });
    const externalRef = mpOrder?.external_reference;
    if (!externalRef) return res.status(200).json({ recibido: true });

    const pedido = await Pedido.findById(externalRef);
    if (!pedido) return res.status(404).json({ mensaje: "Pedido no encontrado" });
    if (pedido.orderIdMP !== String(mpOrder.id)) {
      return res.status(400).json({ mensaje: "La orden de pago no coincide con el pedido" });
    }
    if (pedido.estadoPago === "aprobado") {
      return res.status(200).json({ recibido: true, estadoPago: "aprobado" });
    }

    const estadoOrden = mapearEstadoPagoMP(mpOrder?.status);
    if (estadoOrden !== "pendiente") {
      pedido.estadoPago = estadoOrden;
      await pedido.save();
    } else {
      await sincronizarEstadoPagoMP(pedido);
    }

    res.status(200).json({ recibido: true, estadoPago: pedido.estadoPago });
  } catch (error) {
    console.error("Error en webhook MP:", error);
    res.status(500).json({ mensaje: "Error al procesar webhook" });
  }
};

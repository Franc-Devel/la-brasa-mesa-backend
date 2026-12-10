import { randomUUID } from "crypto";
import { Order } from "mercadopago";
import Pedido from "../models/pedido.js";
import Usuario from "../models/usuario.js";
import { obtenerClienteMP } from "../utils/mercadopago.js";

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

    const mpResponse = await orderClient.create({
      body: {
        type: "online",
        processing_mode: "automatic",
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
            callback_url: `${clientUrl}/pago/resultado/exito?pedido=${pedido._id}`,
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

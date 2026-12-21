import Menu from "../models/menu.js";
import Pedido from "../models/pedido.js";
import Usuario from "../models/usuario.js";
import { sincronizarEstadoPagoMP } from "../utils/mercadopago.js";

export const crearPedido = async (req, res) => {
  try {
    const { menus, mesa = null, notas = "" } = req.body;
    const ids = menus.map((item) => item.menuId);
    const menusBD = await Menu.find({ _id: { $in: ids } });
    const mapaMenus = new Map(menusBD.map((m) => [m._id.toString(), m]));

    const itemsSnapshot = [];
    let costoTotal = 0;

    for (const item of menus) {
      const menuReal = mapaMenus.get(item.menuId);
      if (!menuReal) {
        return res.status(404).json({
          mensaje: "Uno de los menús seleccionados ya no existe en la carta",
        });
      }
      if (menuReal.estado !== "disponible") {
        return res.status(400).json({
          mensaje: `El plato "${menuReal.nombre}" no está disponible en este momento`,
        });
      }
      const cantidad = Number(item.cantidad);
      costoTotal += menuReal.precio * cantidad;
      itemsSnapshot.push({
        menu: menuReal._id,
        nombre: menuReal.nombre,
        precioUnitario: menuReal.precio,
        cantidad,
        imagen: menuReal.imagen,
      });
    }

    const pedido = await Pedido.create({
      usuario: req.user.id,
      fecha: new Date(),
      mesa: mesa ? Number(mesa) : null,
      menus: itemsSnapshot,
      costoTotal,
      estado: "pendiente",
      estadoPago: "no_pagado",
      notas: notas.trim(),
    });

    await Promise.all([
      Usuario.findByIdAndUpdate(req.user.id, { $inc: { cantidadPedidos: 1 } }),
      ...itemsSnapshot.map((item) =>
        Menu.findByIdAndUpdate(item.menu, { $inc: { vecesPedido: item.cantidad } })
      ),
    ]);

    res.status(201).json({
      mensaje: "Pedido registrado correctamente en estado pendiente",
      pedido,
    });
  } catch (error) {
    console.error("Error al crear pedido:", error);
    res.status(500).json({ mensaje: "Error al registrar el pedido" });
  }
};

export const obtenerMisPedidos = async (req, res) => {
  try {
    const pedidos = await Pedido.find({ usuario: req.user.id }).sort({ fecha: -1 });
    await Promise.all(
      pedidos.filter((p) => p.estadoPago === "pendiente" && p.orderIdMP).slice(0, 3).map(sincronizarEstadoPagoMP)
    );
    res.status(200).json(pedidos);
  } catch (error) {
    console.error("Error al obtener mis pedidos:", error);
    res.status(500).json({ mensaje: "Error al obtener tu historial de pedidos" });
  }
};

export const obtenerPedidoPorId = async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id).populate("usuario", "nombre email");
    if (!pedido) return res.status(404).json({ mensaje: "Pedido no encontrado" });
    const esPropietario = pedido.usuario?._id?.toString() === req.user.id;
    if (!esPropietario && req.user.rol !== "admin") {
      return res.status(403).json({ mensaje: "No tenés permiso para ver este pedido" });
    }
    if (pedido.estadoPago === "pendiente" && pedido.orderIdMP) {
      await sincronizarEstadoPagoMP(pedido);
    }
    res.status(200).json(pedido);
  } catch (error) {
    console.error("Error al obtener pedido:", error);
    res.status(500).json({ mensaje: "Error al consultar el pedido" });
  }
};

export const listarPedidosAdmin = async (req, res) => {
  try {
    const { estado = "" } = req.query;
    const query = ["pendiente", "realizado", "cancelado"].includes(estado) ? { estado } : {};

    const [pedidos, topMenu, topCliente] = await Promise.all([
      Pedido.find(query).populate("usuario", "nombre email").sort({ fecha: -1 }),
      Menu.findOne().sort({ vecesPedido: -1 }).select("nombre vecesPedido"),
      Usuario.findOne({ rol: "cliente" })
        .sort({ cantidadPedidos: -1 })
        .select("nombre email cantidadPedidos"),
    ]);

    const pendientes = pedidos.filter((p) => p.estado === "pendiente").length;
    const realizados = pedidos.filter((p) => p.estado === "realizado").length;
    const recaudacion = pedidos
      .filter((p) => p.estado !== "cancelado")
      .reduce((acc, p) => acc + p.costoTotal, 0);

    res.status(200).json({
      pedidos,
      estadisticas: {
        total: pedidos.length,
        pendientes,
        realizados,
        recaudacion,
        menuMasPedido: topMenu || null,
        clienteConMasPedidos: topCliente || null,
      },
    });
  } catch (error) {
    console.error("Error al listar pedidos:", error);
    res.status(500).json({ mensaje: "Error al listar los pedidos" });
  }
};

export const cambiarEstadoPedido = async (req, res) => {
  try {
    const pedido = await Pedido.findByIdAndUpdate(
      req.params.id,
      { estado: req.body.estado },
      { new: true, runValidators: true }
    ).populate("usuario", "nombre email");

    if (!pedido) return res.status(404).json({ mensaje: "Pedido no encontrado" });
    res.status(200).json({ mensaje: `Pedido actualizado a estado "${pedido.estado}"`, pedido });
  } catch (error) {
    console.error("Error al actualizar estado del pedido:", error);
    res.status(500).json({ mensaje: "Error al actualizar estado del pedido" });
  }
};

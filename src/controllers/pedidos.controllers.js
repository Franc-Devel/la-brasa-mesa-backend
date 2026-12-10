import { isValidObjectId } from "mongoose";
import Menu from "../models/menu.js";
import Pedido from "../models/pedido.js";

const itemValido = (item) => isValidObjectId(item?.menuId) && Number.isInteger(Number(item.cantidad)) && item.cantidad >= 1 && item.cantidad <= 50;

export const crearPedido = async (req, res) => {
  try {
    const { menus, mesa = null, notas = "" } = req.body ?? {};
    if (!Array.isArray(menus) || !menus.length || !menus.every(itemValido))
      return res.status(400).json({ mensaje: "El pedido debe tener al menos un plato con cantidad entre 1 y 50" });
    const encontrados = await Menu.find({ _id: { $in: menus.map((item) => item.menuId) } });
    const porId = new Map(encontrados.map((menu) => [String(menu._id), menu]));
    if (menus.some((item) => !porId.has(String(item.menuId))))
      return res.status(400).json({ mensaje: "Alguno de los platos ya no existe en la carta" });
    const items = menus.map(({ menuId, cantidad }) => {
      const menu = porId.get(String(menuId));
      return { menu: menu._id, nombre: menu.nombre, precioUnitario: menu.precio, cantidad: Number(cantidad), imagen: menu.imagen };
    });
    const pedido = await Pedido.create({
      usuario: req.user.id,
      mesa: mesa || null,
      menus: items,
      costoTotal: items.reduce((total, item) => total + item.precioUnitario * item.cantidad, 0),
      notas,
    });
    res.status(201).json({ mensaje: "Pedido registrado como pendiente", pedido });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ mensaje: "Revisá la mesa (1 a 50) y las notas (máx. 300 caracteres)" });
    console.error("Error al crear pedido:", error);
    res.status(500).json({ mensaje: "Error al registrar el pedido" });
  }
};

export const obtenerMisPedidos = async (req, res) => {
  try {
    const pedidos = await Pedido.find({ usuario: req.user.id }).sort({ fecha: -1 });
    res.status(200).json(pedidos);
  } catch (error) {
    console.error("Error al listar mis pedidos:", error);
    res.status(500).json({ mensaje: "Error al obtener tus pedidos" });
  }
};

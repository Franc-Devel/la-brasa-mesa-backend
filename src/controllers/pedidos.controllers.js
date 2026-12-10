import Menu from "../models/menu.js";
import Pedido from "../models/pedido.js";

export const crearPedido = async (req, res) => {
  try {
    const { menus = [], mesa = null, notas = "" } = req.body;
    const encontrados = await Menu.find({ _id: { $in: menus.map((item) => item.menuId) } });
    const porId = new Map(encontrados.map((menu) => [String(menu._id), menu]));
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

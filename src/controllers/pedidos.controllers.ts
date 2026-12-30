import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import {
  ESTADOS_MENU,
  ESTADOS_PAGO,
  ESTADOS_PEDIDO,
  ESTADOS_PEDIDO_LISTA,
  ROLES,
  type EstadoPedido,
} from "../constants/index.js";
import Menu from "../models/menu.js";
import Pedido, { type IItemPedido } from "../models/pedido.js";
import Usuario from "../models/usuario.js";
import { sincronizarEstadoPagoMP } from "../utils/mercadopago.js";

interface ItemSolicitudPedido {
  menuId: string;
  cantidad: number | string;
}

export const crearPedido = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const {
      menus,
      mesa = null,
      notas = "",
    } = req.body as {
      menus: ItemSolicitudPedido[];
      mesa?: number | string | null;
      notas?: string;
    };

    const idsMenus = menus.map((item) => item.menuId);
    const menusBD = await Menu.find({ _id: { $in: idsMenus } });
    const mapaMenus = new Map(
      menusBD.map((menuItem) => [menuItem._id.toString(), menuItem])
    );

    const itemsSnapshot: IItemPedido[] = [];
    let costoTotal = 0;

    for (const item of menus) {
      const menuReal = mapaMenus.get(item.menuId);
      if (!menuReal) {
        return res.status(StatusCodes.NOT_FOUND).json({
          mensaje: "Uno de los menús seleccionados ya no existe en la carta",
        });
      }
      if (menuReal.estado !== ESTADOS_MENU.DISPONIBLE) {
        return res.status(StatusCodes.BAD_REQUEST).json({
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
      usuario: req.user?.id,
      fecha: new Date(),
      mesa: mesa ? Number(mesa) : null,
      menus: itemsSnapshot,
      costoTotal,
      estado: ESTADOS_PEDIDO.PENDIENTE,
      estadoPago: ESTADOS_PAGO.NO_PAGADO,
      notas: notas.trim(),
    });

    await Promise.all([
      Usuario.findByIdAndUpdate(req.user?.id, { $inc: { cantidadPedidos: 1 } }),
      ...itemsSnapshot.map((item) =>
        Menu.findByIdAndUpdate(item.menu, {
          $inc: { vecesPedido: item.cantidad },
        })
      ),
    ]);

    return res.status(StatusCodes.CREATED).json({
      mensaje: "Pedido registrado correctamente en estado pendiente",
      pedido,
    });
  } catch (error) {
    console.error("Error al crear pedido:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al registrar el pedido" });
  }
};

export const obtenerMisPedidos = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const pedidos = await Pedido.find({ usuario: req.user?.id }).sort({
      fecha: -1,
    });
    await Promise.all(
      pedidos
        .filter(
          (pedidoItem) =>
            pedidoItem.estadoPago === ESTADOS_PAGO.PENDIENTE &&
            Boolean(pedidoItem.orderIdMP)
        )
        .slice(0, 3)
        .map(sincronizarEstadoPagoMP)
    );
    return res.status(StatusCodes.OK).json(pedidos);
  } catch (error) {
    console.error("Error al obtener mis pedidos:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al obtener tu historial de pedidos" });
  }
};

export const obtenerPedidoPorId = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const pedido = await Pedido.findById(req.params.id).populate(
      "usuario",
      "nombre apellido email"
    );
    if (!pedido) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Pedido no encontrado" });
    }

    const usuarioPedido = pedido.usuario as unknown as {
      _id?: { toString(): string };
    } | null;
    const esPropietario = usuarioPedido?._id?.toString() === req.user?.id;

    if (!esPropietario && req.user?.rol !== ROLES.ADMIN) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ mensaje: "No tenés permiso para ver este pedido" });
    }
    if (pedido.estadoPago === ESTADOS_PAGO.PENDIENTE && pedido.orderIdMP) {
      await sincronizarEstadoPagoMP(pedido);
    }
    return res.status(StatusCodes.OK).json(pedido);
  } catch (error) {
    console.error("Error al obtener pedido:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al consultar el pedido" });
  }
};

export const listarPedidosAdmin = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const estadoQuery = String(req.query.estado || "");
    const filtro: Partial<{ estado: EstadoPedido }> = (
      ESTADOS_PEDIDO_LISTA as readonly string[]
    ).includes(estadoQuery)
      ? { estado: estadoQuery as EstadoPedido }
      : {};

    const [pedidos, topMenu, topCliente] = await Promise.all([
      Pedido.find(filtro)
        .populate("usuario", "nombre apellido email")
        .sort({ fecha: -1 }),
      Menu.findOne().sort({ vecesPedido: -1 }).select("nombre vecesPedido"),
      Usuario.findOne({ rol: ROLES.CLIENTE })
        .sort({ cantidadPedidos: -1 })
        .select("nombre apellido email cantidadPedidos"),
    ]);

    const pendientes = pedidos.filter(
      (pedidoItem) => pedidoItem.estado === ESTADOS_PEDIDO.PENDIENTE
    ).length;
    const realizados = pedidos.filter(
      (pedidoItem) => pedidoItem.estado === ESTADOS_PEDIDO.REALIZADO
    ).length;
    const recaudacion = pedidos
      .filter((pedidoItem) => pedidoItem.estado !== ESTADOS_PEDIDO.CANCELADO)
      .reduce((acumulador, pedidoItem) => acumulador + pedidoItem.costoTotal, 0);

    return res.status(StatusCodes.OK).json({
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
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al listar los pedidos" });
  }
};

export const cambiarEstadoPedido = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { estado } = req.body as { estado: EstadoPedido };
    const pedido = await Pedido.findByIdAndUpdate(
      req.params.id,
      { estado },
      { new: true, runValidators: true }
    ).populate("usuario", "nombre apellido email");

    if (!pedido) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Pedido no encontrado" });
    }
    return res.status(StatusCodes.OK).json({
      mensaje: `Pedido actualizado a estado "${pedido.estado}"`,
      pedido,
    });
  } catch (error) {
    console.error("Error al actualizar estado del pedido:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al actualizar estado del pedido" });
  }
};

import mongoose, { Schema, type HydratedDocument, type Types } from "mongoose";
import {
  ESTADOS_PAGO,
  ESTADOS_PAGO_LISTA,
  ESTADOS_PEDIDO,
  ESTADOS_PEDIDO_LISTA,
  type EstadoPago,
  type EstadoPedido,
} from "../constants/index.js";

export interface IItemPedido {
  menu: Types.ObjectId;
  nombre: string;
  precioUnitario: number;
  cantidad: number;
  imagen: string;
}

export interface IPedido {
  usuario: Types.ObjectId;
  fecha: Date;
  mesa: number | null;
  menus: IItemPedido[];
  costoTotal: number;
  estado: EstadoPedido;
  estadoPago: EstadoPago;
  orderIdMP: string;
  notas: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type PedidoDocument = HydratedDocument<IPedido>;

const itemPedidoSchema = new Schema<IItemPedido>(
  {
    menu: { type: Schema.Types.ObjectId, ref: "Menu", required: true },
    nombre: { type: String, required: true, trim: true },
    precioUnitario: { type: Number, required: true, min: 50 },
    cantidad: { type: Number, required: true, min: 1, max: 50 },
    imagen: { type: String, default: "" },
  },
  { _id: false }
);

const pedidoSchema = new Schema<IPedido>(
  {
    usuario: { type: Schema.Types.ObjectId, ref: "Usuario", required: true },
    fecha: { type: Date, default: Date.now },
    mesa: { type: Number, min: 1, max: 50, default: null },
    menus: {
      type: [itemPedidoSchema],
      validate: {
        validator: (items: IItemPedido[]) => items.length > 0,
        message: "El pedido debe tener al menos un plato",
      },
    },
    costoTotal: { type: Number, required: true, min: 50 },
    estado: {
      type: String,
      enum: ESTADOS_PEDIDO_LISTA,
      default: ESTADOS_PEDIDO.PENDIENTE,
    },
    estadoPago: {
      type: String,
      enum: ESTADOS_PAGO_LISTA,
      default: ESTADOS_PAGO.NO_PAGADO,
    },
    orderIdMP: { type: String, default: "" },
    notas: { type: String, trim: true, maxLength: 300, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model<IPedido>("Pedido", pedidoSchema);

import mongoose, { Schema, type HydratedDocument } from "mongoose";
import {
  ESTADOS_MENU,
  ESTADOS_MENU_LISTA,
  ETIQUETAS_MENU,
  REGEX_URL_IMAGEN,
  type EstadoMenu,
  type EtiquetaMenu,
} from "../constants/index.js";

export { ETIQUETAS_MENU };

export interface IMenu {
  nombre: string;
  estado: EstadoMenu;
  precio: number;
  detalle: string;
  categoria: string;
  imagen: string;
  ingredientes: string[];
  etiquetas: EtiquetaMenu[];
  vecesPedido: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type MenuDocument = HydratedDocument<IMenu>;

const menuSchema = new Schema<IMenu>(
  {
    nombre: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minLength: 3,
      maxLength: 100,
    },
    estado: {
      type: String,
      enum: ESTADOS_MENU_LISTA,
      default: ESTADOS_MENU.DISPONIBLE,
    },
    precio: {
      type: Number,
      required: true,
      min: 50,
      max: 1000000,
    },
    detalle: {
      type: String,
      required: true,
      trim: true,
      minLength: 10,
      maxLength: 500,
    },
    categoria: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 60,
    },
    imagen: {
      type: String,
      required: true,
      trim: true,
      match: REGEX_URL_IMAGEN,
    },
    ingredientes: {
      type: [String],
      default: [],
    },
    etiquetas: {
      type: [String],
      enum: ETIQUETAS_MENU,
      default: [],
    },
    vecesPedido: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.model<IMenu>("Menu", menuSchema);

import mongoose, { Schema, type HydratedDocument } from "mongoose";
import {
  ESTADOS_CATEGORIA,
  ESTADOS_CATEGORIA_LISTA,
  type EstadoCategoria,
} from "../constants/index.js";

export interface ICategoria {
  nombre: string;
  estado: EstadoCategoria;
  createdAt?: Date;
  updatedAt?: Date;
}

export type CategoriaDocument = HydratedDocument<ICategoria>;

const categoriaSchema = new Schema<ICategoria>(
  {
    nombre: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minLength: 2,
      maxLength: 60,
    },
    estado: {
      type: String,
      enum: ESTADOS_CATEGORIA_LISTA,
      default: ESTADOS_CATEGORIA.ACTIVA,
    },
  },
  { timestamps: true }
);

export default mongoose.model<ICategoria>("Categoria", categoriaSchema);

import type { SortOrder } from "mongoose";
import { ESTADOS_MENU } from "../constants/index.js";
import { escaparRegex } from "./htmlTemplates.js";

export const IMAGEN_POR_DEFECTO =
  "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg";

const limpiarLista = (valores: unknown[]): string[] =>
  valores.map((item) => String(item).trim()).filter(Boolean);

export const normalizarLista = (valor: unknown): string[] => {
  if (!valor) return [];
  if (Array.isArray(valor)) return limpiarLista(valor);
  if (typeof valor !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(valor);
    return Array.isArray(parsed) ? limpiarLista(parsed) : [];
  } catch {
    return limpiarLista(valor.split(","));
  }
};

export interface ParametrosFiltroMenus {
  termino?: string;
  categoria?: string;
  etiqueta?: string;
  soloDisponibles?: string;
}

export const construirFiltroMenus = ({
  termino = "",
  categoria = "",
  etiqueta = "",
  soloDisponibles = "false",
}: ParametrosFiltroMenus = {}): Record<string, unknown> => {
  const filtro: Record<string, unknown> = {};
  const texto = String(termino).trim();
  if (texto) {
    const regex = { $regex: escaparRegex(texto), $options: "i" };
    filtro.$or = [{ nombre: regex }, { detalle: regex }, { categoria: regex }];
  }
  if (categoria && categoria !== "Todas") filtro.categoria = categoria;
  if (etiqueta && etiqueta !== "Todas") filtro.etiquetas = etiqueta;
  if (soloDisponibles === "true") filtro.estado = ESTADOS_MENU.DISPONIBLE;
  return filtro;
};

const ORDENES: Record<string, Record<string, SortOrder>> = {
  "precio-asc": { precio: 1 },
  "precio-desc": { precio: -1 },
  nombre: { nombre: 1 },
  populares: { vecesPedido: -1, nombre: 1 },
};

export const construirOrdenMenus = (
  orden = "destacados"
): Record<string, SortOrder> => ORDENES[orden] ?? { createdAt: -1, nombre: 1 };

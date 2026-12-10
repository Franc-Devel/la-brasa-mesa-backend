import { MercadoPagoConfig } from "mercadopago";

export const obtenerClienteMP = () => {
  if (!process.env.MP_ACCESS_TOKEN) {
    throw new Error("Falta definir MP_ACCESS_TOKEN en las variables de entorno");
  }
  return new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
};

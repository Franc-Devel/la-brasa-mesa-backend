import { Router } from "express";
import { StatusCodes } from "http-status-codes";
import categoriasRouter from "./categorias.routes.js";
import menusRouter from "./menus.routes.js";
import pedidosRouter from "./pedidos.routes.js";
import usuariosRouter from "./usuarios.routes.js";

const router = Router();

router.get("/health", (_req, res) =>
  res.status(StatusCodes.OK).json({ ok: true, servicio: "La Brasa & Mesa API" })
);
router.use("/usuarios", usuariosRouter);
router.use("/categorias", categoriasRouter);
router.use("/menus", menusRouter);
router.use("/pedidos", pedidosRouter);

export default router;

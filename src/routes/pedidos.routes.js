import { Router } from "express";
import {
  cambiarEstadoPedido,
  crearPedido,
  listarPedidosAdmin,
  obtenerMisPedidos,
  obtenerPedidoPorId,
} from "../controllers/pedidos.controllers.js";
import { autenticador, esAdmin, soloCliente } from "../middleware/autenticador.js";
import {
  reglasCrearPedido,
  reglasEstadoPedido,
  validarPedidoID,
} from "../middleware/validarPedido.js";

const router = Router();

router
  .route("/")
  .get([autenticador, esAdmin], listarPedidosAdmin)
  .post([autenticador, soloCliente, reglasCrearPedido], crearPedido);

router.get("/mis-pedidos", autenticador, obtenerMisPedidos);
router.get("/:id", [autenticador, validarPedidoID], obtenerPedidoPorId);
router.patch(
  "/:id/estado",
  [autenticador, esAdmin, validarPedidoID, reglasEstadoPedido],
  cambiarEstadoPedido
);

export default router;

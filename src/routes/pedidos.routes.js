import { Router } from "express";
import {
  cambiarEstadoPedido,
  crearPedido,
  listarPedidosAdmin,
  obtenerMisPedidos,
  obtenerPedidoPorId,
} from "../controllers/pedidos.controllers.js";
import {
  confirmarPagoSalon,
  iniciarPagoPedido,
  recibirWebhookMP,
} from "../controllers/pagos.controllers.js";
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
router.post("/webhook", recibirWebhookMP);
router.get("/:id", [autenticador, validarPedidoID], obtenerPedidoPorId);
router.patch(
  "/:id/estado",
  [autenticador, esAdmin, validarPedidoID, reglasEstadoPedido],
  cambiarEstadoPedido
);
router.post("/:id/pagar", [autenticador, soloCliente, validarPedidoID], iniciarPagoPedido);
router.patch("/:id/pago-salon", [autenticador, validarPedidoID], confirmarPagoSalon);

export default router;

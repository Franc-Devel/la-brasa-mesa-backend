import { Router } from "express";
import { crearPedido, obtenerMisPedidos } from "../controllers/pedidos.controllers.js";
import { autenticador, soloCliente } from "../middleware/autenticador.js";

const router = Router();

router.post("/", autenticador, soloCliente, crearPedido);
router.get("/mis-pedidos", autenticador, obtenerMisPedidos);

export default router;

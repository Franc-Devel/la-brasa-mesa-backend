import { Router } from "express";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    servicio: "La Brasa & Mesa API",
  });
});

// Los routers de dominio se montan en sus cards correspondientes:
// C09: /usuarios | C11: /categorias | C55: /menus | C56: /pedidos

export default router;

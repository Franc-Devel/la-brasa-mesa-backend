import Server from "./server/config.js";
import router from "./routes/index.routes.js";
import { conectarDB } from "./database/db.js";

const server = new Server();
server.app.use("/api", router);

const iniciarServidor = async (): Promise<void> => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("Falta definir JWT_SECRET en el archivo .env");
    }
    await conectarDB();
    server.listen();
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error("No se pudo iniciar el servidor:", mensaje);
    process.exitCode = 1;
  }
};

void iniciarServidor();

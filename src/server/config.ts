import express, { type Express } from "express";
import morgan from "morgan";
import cors from "cors";
import cookieParser from "cookie-parser";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

class Server {
  public readonly app: Express;
  public readonly port: string | number;

  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3001;
    this.middlewares();
  }

  private middlewares(): void {
    const allowedOrigins = process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(",")
          .map((origen) => origen.trim())
          .filter(Boolean)
      : ["http://localhost:5173"];

    this.app.use(
      cors({
        origin: (origin, callback) => {
          if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
          }
          return callback(new Error("Origen no permitido por CORS"));
        },
        credentials: true,
      })
    );
    this.app.use(morgan("dev"));
    this.app.use(express.json());
    this.app.use(cookieParser());

    const directorioActual = dirname(fileURLToPath(import.meta.url));
    this.app.use(express.static(join(directorioActual, "../../public")));
  }

  public listen(): void {
    this.app.listen(this.port, () => {
      console.info(
        `Servidor La Brasa & Mesa activo en http://localhost:${this.port}`
      );
    });
  }
}

export default Server;

import cors from "cors";
import express from "express";
import { ZodError } from "zod";
import { HttpError } from "../services/chatService";
import chatRoutes from "../routes/chatRoutes";

const app = express();

app.use(cors());
app.use(express.json());
app.use(chatRoutes);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: "Invalid request", details: error.issues });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  console.error("Request failed:", error);
  res.status(500).json({ error: "Internal server error" });
});

export default app;

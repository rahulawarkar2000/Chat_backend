import "dotenv/config";
import app from "./src/app.ts";
import { connectDB } from "./src/config/database";

const PORT = Number(process.env.PORT || 5000);

async function startServer(): Promise<void> {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

void startServer();
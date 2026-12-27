import "dotenv/config";
import { Sequelize } from "sequelize";

const sequelize = new Sequelize(
  process.env.DB_NAME || "chat_backend",
  process.env.DB_USER || "root",
  process.env.DB_PASSWORD || "",
  {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    dialect: "mysql",
    logging: false
  }
);

export async function connectDB(): Promise<void> {
  await sequelize.authenticate();
  await sequelize.sync();
  console.log("MySQL connected successfully");
}

export default sequelize;

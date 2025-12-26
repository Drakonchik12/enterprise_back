import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { swaggerUi, swaggerSpec } from "./config/swagger.js";
import userRoutes from "./routes/user.routes.js";
import textRoutes from "./routes/text.routes.js";
import newsRoutes from "./routes/news.routes.js";
import cors from "cors";
dotenv.config();
const app = express();
// <-- app должен быть объявлен ДО cors

app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));

// Парсинг JSON
app.use(express.json());

// Роуты API
app.use("/users", userRoutes);
app.use("/text", textRoutes);
app.use("/news", newsRoutes);


// Swagger UI
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Подключение к MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error(err));

// Запуск сервера
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

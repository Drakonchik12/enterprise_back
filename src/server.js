import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { swaggerUi, swaggerSpec } from "./config/swagger.js";
import userRoutes from "./routes/user.routes.js";
import textRoutes from "./routes/text.routes.js";
import requestRoutes from "./routes/request.routes.js";
import tenderRoutes from "./routes/tenders.routes.js";
import newsRoutes from "./routes/news.routes.js";
import cors from "cors";
import passport from "./config/passport.js";



dotenv.config();
const app = express();


app.use(cors({
  origin: "http://localhost:3000", // разрешённый фронтенд
  credentials: true, // если нужны куки
}));


app.use(passport.initialize());
app.use(express.json());

// Роуты API
app.use("/users", userRoutes); // POST /users/register, /users/verify
app.use("/text", textRoutes); // POST /text
app.use("/requests", requestRoutes);
app.use("/news", newsRoutes);
app.use("/tenders", tenderRoutes);
// Swagger UI
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Подключение к MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

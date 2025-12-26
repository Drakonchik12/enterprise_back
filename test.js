// testSave.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import Text from "./src/models/Text.model.js"; // путь к твоей модели

dotenv.config();

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    const newText = await Text.create({ content: "Test save from script" });
    console.log("✅ Saved:", newText);

    await mongoose.disconnect();
    console.log("Disconnected");
  } catch (err) {
    console.error("❌ Error:", err);
  }
}

run();

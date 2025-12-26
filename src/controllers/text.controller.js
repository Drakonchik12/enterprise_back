// src/controllers/text.controller.js
import Text from "../models/Text.model.js";

export const saveText = async (req, res) => {
  try {
    const { content } = req.body;
    const newText = await Text.create({ content });
    res.status(201).json({ message: "Text saved!", text: newText });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};



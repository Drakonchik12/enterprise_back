import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "User Registration API",
      version: "1.0.0",
      description: "API endpoints for user registration and email verification",
    },
    servers: [{ url: "http://localhost:5000" }],
  },
  // ВАЖНО! Здесь путь до файлов с твоими @swagger комментариями
 apis: ["./src/routes/*.js", "./src/controllers/*.js"]// если контроллеры в src/controllers
};

const swaggerSpec = swaggerJsdoc(options);

export { swaggerUi, swaggerSpec };

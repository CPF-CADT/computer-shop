import swaggerJSDoc from 'swagger-jsdoc';
import path from 'path';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Tech Gear API',
    version: '1.0.0',
    description: 'API documentation',
  },
  servers: [
    { url: '/', description: 'Current server' },
    { url: 'https://computer-shop-8rrh.onrender.com', description: 'Render backend' },
  ],
  components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
};

const options = {
  swaggerDefinition,
  apis: [path.join(__dirname, '../controller/*.{ts,js}'), path.join(__dirname, '../server.{ts,js}')],
};

export const swaggerSpec = swaggerJSDoc(options);

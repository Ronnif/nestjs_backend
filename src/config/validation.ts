import { registerAs } from '@nestjs/config';
import * as Joi from 'joi';

export default registerAs('env', () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  database: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  },
  mongo: {
    uri: process.env.MONGO_URI,
    dbName: process.env.MONGO_DB ?? 'mobileapp',
  },
  azure: {
    connectionString: process.env.AZURE_STORAGE_CONNECTION_STRING,
    containerName: process.env.AZURE_CONTAINER_NAME ?? 'reports',
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  },
}));

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3000),
  
  // Database
  DB_HOST: Joi.string().default('127.0.0.1'),
  DB_PORT: Joi.number().default(5433),
  DB_USER: Joi.string().default('appuser'),
  DB_PASS: Joi.string().default('appuser123'),
  DB_NAME: Joi.string().default('mobileapp'),

  // MongoDB
  MONGO_URI: Joi.string().default('mongodb://localhost:27017'),
  MONGO_DB: Joi.string().default('mobileapp'),

  // JWT
  JWT_SECRET: Joi.string().default('dev-secret-change-in-production'),
  JWT_EXPIRES_IN: Joi.string().default('1d'),

  // Azure
  AZURE_STORAGE_CONNECTION_STRING: Joi.string().default('UseDevelopmentStorage=true'),
  AZURE_CONTAINER_NAME: Joi.string().default('reports'),

  // CORS
  CORS_ORIGINS: Joi.string().default('http://localhost:4200'),

  // Database URL
  DATABASE_URL: Joi.string().required(),
});
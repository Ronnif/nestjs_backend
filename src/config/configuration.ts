import { registerAs } from '@nestjs/config';

export default registerAs('app', () => {
  const origins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  return {
    environment: process.env.NODE_ENV ?? 'development',
    port: Number(process.env.PORT ?? 3000),
    cors: { origins },

    databaseUrl: process.env.DATABASE_URL,

    database: {
      host: process.env.DB_HOST ?? '127.0.0.1',
      port: Number(process.env.DB_PORT ?? 5433),
      username: process.env.DB_USER ?? 'appuser',
      password: process.env.DB_PASS ?? 'appuser123',
      database: process.env.DB_NAME ?? 'mobileapp',
    },

    mongo: {
      uri: process.env.MONGO_URI ?? 'mongodb://localhost:27017',
      db: process.env.MONGO_DB ?? 'mobileapp',
    },

    azure: {
      connectionString: process.env.AZURE_STORAGE_CONNECTION_STRING ?? 'UseDevelopmentStorage=true',
      container: process.env.AZURE_CONTAINER_NAME ?? 'reports',
    },

    logs: {
      ttlDays: Number(process.env.LOG_TTL_DAYS ?? 90),
      cappedBytes: Number(process.env.LOGS_CAPPED_BYTES ?? 0),
    },

    jwt: {
      secret: process.env.JWT_SECRET ?? 'dev',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
    },
  };
});
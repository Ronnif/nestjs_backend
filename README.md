# NestJS Backend Project

## Overview

Backend profesional con NestJS, listo para desarrollo y producción. Incluye autenticación JWT, gestión de usuarios, reportes, imágenes en Azure Blob Storage y health checks para monitoreo.

## Features

- **User Authentication**: Secure login and registration (JWT).
- **User Management**: CRUD de usuarios.
- **Report Management**: Crear y listar reportes.
- **Image Handling**: Subida y gestión de imágenes en Azure Blob Storage (o Azurite local).
- **Health Checks**: Endpoint `/health` para monitoreo de dependencias (Postgres, Mongo, Azure Blob).

## Project Structure

```text
nestjs-backend
├── src
│   ├── main.ts
│   ├── app.module.ts
│   ├── common
│   ├── config
│   ├── database
│   ├── auth
│   ├── health
│   ├── users
│   ├── reports
│   └── images
├── test
├── .env.example
├── nest-cli.json
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── jest.config.js
├── .eslintrc.js
└── .prettierrc
```

## Installation

1. Clona el repositorio:

    ```bash
    git clone <repository-url>
    cd nestjs-backend
    npm install
    ```

2. Copia `.env.example` a `.env` y configura tus variables de entorno.

## Running with Docker Compose (recomendado para desarrollo)

Levanta bases de datos y Azurite:

```bash
docker-compose up -d
```

## Configuration

- Copy `.env.example` to `.env` and set up your environment variables.
- Configure Azure Blob Storage settings in `src/config/azure.config.ts`.

### Environment Variables

| Variable      | Description                       | Example Value                        |
| ------------- | --------------------------------- | ------------------------------------ |
| PORT          | App port                          | 3000                                 |
| NODE_ENV      | Environment (development/production) | development                       |
| DATABASE_URL  | Postgres connection string        | postgres://user:pass@localhost:5433/dbname |
| CORS_ORIGINS  | Allowed CORS origins (comma sep.) | <http://localhost:4200,http://localhost:8081> |
| JWT_SECRET    | JWT secret key                    | your_jwt_secret                      |
| MONGO_URI     | MongoDB connection string         | mongodb://localhost:27017/mobileapp   |
| AZURE_STORAGE_CONNECTION_STRING | Azurite/Azure Storage | UseDevelopmentStorage=true        |

## Running the Application

To start the application, run:

```bash
npm run start
```

## Running with Docker Compose

To start the databases and Azurite:

```bash
docker-compose up -d
```

## Testing

To run the tests, use:

```bash
npm run test
```

## API Docs

Access the Swagger documentation at [http://localhost:3000/api/docs](http://localhost:3000/api/docs)

## License

This project is licensed under the MIT License.

---

## **[.env.example](http://_vscodecontentref_/2) y .env**

- **Perfectos**. Solo asegúrate de que los nombres de las variables sean consistentes con tu código (`AZURE_CONTAINER_NAME`, etc.).
- Puedes agregar comentarios para aclarar qué variables son obligatorias y cuáles opcionales.

---

## **[docker-compose.yml](http://_vscodecontentref_/3)**

- **Muy profesional**.  
- El puerto de Postgres es `5433:5432` (bien para evitar conflictos locales).
- Azurite y Mongo bien configurados.
- Los volúmenes aseguran persistencia de datos.

---

## **Resumen profesional**

- Tu documentación y archivos de entorno están listos para producción y para que cualquier desarrollador pueda levantar el proyecto fácilmente.
- Solo asegúrate de mantener consistencia en los nombres de variables y de actualizar el README si cambias endpoints o configuraciones.

---

¿Quieres el README completo mejorado para copiar y pegar, o necesitas ayuda con algún ejemplo de despliegue o troubleshooting?

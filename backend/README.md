# Backend Version 2 (JWT)

## Stack elegido y justificacion

- Lenguaje: Node.js (JavaScript)
- Framework: Express
- Persistencia: archivo JSON (`backend/data.json`) con escritura en disco
- Autenticacion: JWT (`jsonwebtoken`) + hash de password (`bcryptjs`)

Motivo:
- Es el stack mas directo para un proyecto de clase y mantiene el mismo lenguaje que frontend.
- Express permite crear rapido middleware de autenticacion/autorizacion por roles.
- JSON persistente evita depender de una base de datos externa y cumple el requisito de almacenamiento persistente.
- JWT simplifica sesiones para una API stateless.

## Usuario administrador inicial

- username: `admin`
- password: `admin123`

## Comandos

```bash
npm install
npm run dev
```

API por defecto en `http://localhost:4000`.

## Endpoints principales

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/videojuegos?page=1&limit=6` (protegido)
- `GET /api/mis-videojuegos?page=1&limit=6` (protegido)
- `GET /api/videojuegos/:id` (protegido)
- `POST /api/videojuegos` (protegido)
- `PUT /api/videojuegos/:id` (protegido, solo propietario o admin)
- `DELETE /api/videojuegos/:id` (protegido, solo propietario o admin)

## Docker

```bash
docker build -t videojuegos-api .
docker run -p 4000:4000 videojuegos-api
```

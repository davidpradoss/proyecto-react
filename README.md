# Proyecto Videojuegos - Version 6

Aplicacion React + Express con autenticacion JWT, CRUD de videojuegos, asistente IA conectado a Ollama y tests End-to-End (E2E) con Playwright.

## Incluye en V6

- Frontend dockerizado (`Dockerfile.frontend` + Nginx).
- Contenedor Ollama en `docker-compose`.
- Pull del modelo `lfm2.5-thinking:1.2b` (servicio `ollama_pull`).
- Asistente IA en la web con boton flotante (abajo derecha).
- Endpoint de chat IA en backend: `POST /api/asistente/chat`.
- Restriccion del asistente: solo responde con videojuegos de la base de datos actual.
- Suite E2E con Playwright para flujos completos de autenticacion y videojuegos.

## Stack

- Frontend: React + Vite + MUI
- Backend: Node.js + Express
- Auth: JWT + bcryptjs
- Persistencia: `backend/data.json`
- IA local: Ollama + `lfm2.5-thinking:1.2b`

## Instrucciones de comportamiento del asistente

Definidas en `backend/src/assistant.js` (`ASSISTANT_BEHAVIOR_INSTRUCTIONS`):

- Responder en espanol.
- Limitarse al catalogo de videojuegos actual.
- No inventar juegos ni datos.
- Rechazar preguntas fuera de alcance con mensaje fijo.
- Recomendar maximo 3 juegos cuando pidas recomendaciones.

## Para el profesor: ejecutar pruebas E2E (Version 6)

Las pruebas E2E levantan frontend y backend automaticamente en puertos de test, no hace falta Docker para esta parte.

1. Instalar dependencias:

```bash
npm install
npm --prefix backend install
```

2. Instalar navegador de Playwright (solo la primera vez):

```bash
npx playwright install chromium
```

3. Ejecutar pruebas E2E:

```bash
npm run e2e
```

Resultado esperado: `11 passed`.

Cobertura incluida en E2E:
- Registro de usuario.
- Login incorrecto.
- Redireccion por ruta protegida sin sesion.
- Listado de videojuegos (nombre/portada/precio).
- Busqueda.
- Filtros por categorias/plataformas.
- Paginacion.
- Crear videojuego.
- Ver detalle.
- Eliminar videojuego.
- Logout y bloqueo de rutas protegidas.

## Arranque local (sin Docker)

1. Instalar dependencias:

```bash
npm install
npm --prefix backend install
```

2. Arrancar Ollama y preparar modelo:

```bash
ollama pull lfm2.5-thinking:1.2b
ollama run lfm2.5-thinking:1.2b "Recomiendame un juego de estrategia"
```

3. Arrancar backend y frontend:

```bash
npm run server
npm run dev
```

4. Abrir:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api`

## Docker completo (frontend + backend + ollama)

```bash
docker compose up -d --build
```

Servicios:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`
- Ollama API: `http://localhost:11434`

## Entrar al contenedor Ollama, hacer pull y probar modelo

```bash
docker exec -it videojuegos_ollama sh
ollama pull lfm2.5-thinking:1.2b
ollama run lfm2.5-thinking:1.2b "Que juego me recomiendas del catalogo para PC?"
```

Prueba HTTP rapida desde host:

```bash
curl http://localhost:11434/api/chat \
  -d '{"model":"lfm2.5-thinking:1.2b","stream":false,"messages":[{"role":"user","content":"Hola"}]}'
```

## Credenciales admin por defecto

- Username: `admin`
- Password: `admin123`

## Rutas frontend principales

- `/login`
- `/register`
- `/videojuegos`
- `/mis-videojuegos`
- `/videojuegos/nuevo`
- `/videojuegos/:id`
- `/admin/reportados` (solo admin)

## Endpoints destacados (base `http://localhost:4000/api`)

- `POST /auth/register`
- `POST /auth/login`
- `GET /videojuegos`
- `GET /mis-videojuegos`
- `POST /videojuegos/:id/voto`
- `DELETE /videojuegos/:id/voto`
- `GET /videojuegos/:id/comentarios`
- `POST /videojuegos/:id/comentarios`
- `POST /videojuegos/:id/reportes`
- `GET /admin/videojuegos-reportados` (admin)
- `POST /asistente/chat`

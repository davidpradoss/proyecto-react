/* global process */

import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { ensureDataFile, getData, saveData } from "./store.js";
import {
  buildLocalFallbackReply,
  createAssistantContext,
  getOutOfScopeReply,
  isInScopeMessage,
  sanitizeConversationHistory,
} from "./assistant.js";

const app = express();
const PORT = Number(process.env.PORT ?? 4000);
const JWT_SECRET = process.env.JWT_SECRET ?? "cambia-esta-clave-en-produccion";
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "lfm2.5-thinking:1.2b";

app.use(cors());
app.use(express.json());

function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
  };
}

function createToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: "7d" },
  );
}

async function authRequired(req, res, next) {
  const authHeader = req.headers.authorization ?? "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Token no enviado" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const data = await getData();
    const user = data.users.find((item) => item.id === payload.sub);

    if (!user) {
      return res.status(401).json({ message: "Usuario no valido" });
    }

    req.user = toPublicUser(user);
    next();
  } catch {
    return res.status(401).json({ message: "Token invalido o expirado" });
  }
}

function adminRequired(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Ruta solo para administradores" });
  }
  next();
}

function parsePagination(query) {
  const page = Number.parseInt(query.page, 10);
  const limit = Number.parseInt(query.limit, 10);

  return {
    page: Number.isNaN(page) || page < 1 ? 1 : page,
    limit: Number.isNaN(limit) || limit < 1 ? 6 : limit,
  };
}

function parseOrderBy(query) {
  return query.orderBy === "popularidad" ? "popularidad" : "recientes";
}

function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseListQueryParam(value) {
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => String(item).split(","))
      .map((item) => normalizeText(item))
      .filter(Boolean);
  }

  return String(value ?? "")
    .split(",")
    .map((item) => normalizeText(item))
    .filter(Boolean);
}

function gameMatchesFilters(videojuego, search, categorias, plataformas) {
  const name = normalizeText(videojuego.nombre);
  const description = normalizeText(videojuego.descripcion);
  const gameCategories = (videojuego.categorias ?? []).map((item) => normalizeText(item));
  const gamePlatforms = (videojuego.plataformas ?? []).map((item) => normalizeText(item));

  const searchOk = !search || name.includes(search) || description.includes(search);
  const categoriasOk = categorias.length === 0 || gameCategories.some((item) => categorias.includes(item));
  const plataformasOk = plataformas.length === 0 || gamePlatforms.some((item) => plataformas.includes(item));

  return searchOk && categoriasOk && plataformasOk;
}

function paginate(items, { page, limit }) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const end = start + limit;

  return {
    data: items.slice(start, end),
    meta: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  };
}

function buildVotesIndex(votes) {
  const index = new Map();

  votes.forEach((vote) => {
    let stats = index.get(vote.videojuegoId);
    if (!stats) {
      stats = {
        likes: 0,
        dislikes: 0,
        byUser: new Map(),
      };
      index.set(vote.videojuegoId, stats);
    }

    if (vote.tipo === "like") {
      stats.likes += 1;
    } else {
      stats.dislikes += 1;
    }
    stats.byUser.set(vote.userId, vote.tipo);
  });

  return index;
}

function buildReportsIndex(reports) {
  const index = new Map();

  reports.forEach((report) => {
    let stats = index.get(report.videojuegoId);
    if (!stats) {
      stats = {
        total: 0,
        byUser: new Map(),
      };
      index.set(report.videojuegoId, stats);
    }

    stats.total += 1;
    stats.byUser.set(report.userId, true);
  });

  return index;
}

function mapGameWithOwner(videojuego, users, votesIndex, reportsIndex, currentUserId = null) {
  const owner = users.find((user) => user.id === videojuego.userId);
  const stats = votesIndex.get(videojuego.id) ?? {
    likes: 0,
    dislikes: 0,
    byUser: new Map(),
  };
  const reportStats = reportsIndex.get(videojuego.id) ?? {
    total: 0,
    byUser: new Map(),
  };
  const miVoto = currentUserId ? stats.byUser.get(currentUserId) ?? null : null;
  const reportadoPorMi = currentUserId ? Boolean(reportStats.byUser.get(currentUserId)) : false;

  return {
    ...videojuego,
    usuarioNombre: owner?.username ?? "desconocido",
    likes: stats.likes,
    dislikes: stats.dislikes,
    popularidad: stats.likes - stats.dislikes,
    miVoto,
    reportes: reportStats.total,
    reportadoPorMi,
  };
}

function canDelete(user, videojuego) {
  return user.role === "admin" || videojuego.userId === user.id;
}

function canDeleteComment(user, comment, hasReplies) {
  if (user.role === "admin") return true;
  if (comment.userId !== user.id) return false;
  return !hasReplies;
}

function flattenComments(comments) {
  const ordered = [...comments].sort((a, b) =>
    String(a.createdAt).localeCompare(String(b.createdAt)),
  );

  const childrenByParent = new Map();
  ordered.forEach((comment) => {
    const key = comment.parentId ?? "root";
    if (!childrenByParent.has(key)) {
      childrenByParent.set(key, []);
    }
    childrenByParent.get(key).push(comment);
  });

  const result = [];
  const visit = (parentId, nivel) => {
    const key = parentId ?? "root";
    const children = childrenByParent.get(key) ?? [];
    children.forEach((comment) => {
      result.push({ ...comment, nivel });
      visit(comment.id, nivel + 1);
    });
  };

  visit(null, 0);
  return result;
}

function collectDescendantCommentIds(comments, rootId) {
  const ids = new Set([rootId]);
  const queue = [rootId];

  while (queue.length > 0) {
    const current = queue.shift();
    comments.forEach((comment) => {
      if (comment.parentId === current && !ids.has(comment.id)) {
        ids.add(comment.id);
        queue.push(comment.id);
      }
    });
  }

  return ids;
}

async function askOllama(messages) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        options: {
          temperature: 0.2,
        },
        messages,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama status ${response.status}`);
    }

    const payload = await response.json();
    const content = String(payload?.message?.content ?? "").trim();
    if (!content) {
      throw new Error("Ollama sin contenido");
    }

    return content;
  } finally {
    clearTimeout(timeout);
  }
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/auth/register", async (req, res) => {
  const { username, email, password } = req.body ?? {};

  if (!username || !email || !password) {
    return res.status(400).json({ message: "username, email y password son obligatorios" });
  }

  if (String(password).length < 4) {
    return res.status(400).json({ message: "La password debe tener al menos 4 caracteres" });
  }

  const data = await getData();
  const usernameTaken = data.users.some((user) => user.username.toLowerCase() === String(username).toLowerCase());
  const emailTaken = data.users.some((user) => user.email.toLowerCase() === String(email).toLowerCase());

  if (usernameTaken) {
    return res.status(409).json({ message: "El username ya existe" });
  }

  if (emailTaken) {
    return res.status(409).json({ message: "El email ya existe" });
  }

  const newUser = {
    id: crypto.randomUUID(),
    username: String(username).trim(),
    email: String(email).trim(),
    passwordHash: await bcrypt.hash(String(password), 10),
    role: "user",
    createdAt: new Date().toISOString(),
  };

  data.users.push(newUser);
  await saveData(data);

  const token = createToken(newUser);
  res.status(201).json({
    token,
    user: toPublicUser(newUser),
  });
});

app.post("/api/auth/login", async (req, res) => {
  const { username, email, password } = req.body ?? {};
  if ((!username && !email) || !password) {
    return res.status(400).json({ message: "Debes enviar username o email, y password" });
  }

  const data = await getData();
  const needle = String(username ?? email).toLowerCase();
  const user = data.users.find(
    (item) =>
      item.username.toLowerCase() === needle ||
      item.email.toLowerCase() === needle,
  );

  if (!user) {
    return res.status(401).json({ message: "Credenciales invalidas" });
  }

  const validPassword = await bcrypt.compare(String(password), user.passwordHash);
  if (!validPassword) {
    return res.status(401).json({ message: "Credenciales invalidas" });
  }

  const token = createToken(user);
  res.json({
    token,
    user: toPublicUser(user),
  });
});

app.get("/api/categorias", authRequired, async (_req, res) => {
  const data = await getData();
  res.json(data.categorias);
});

app.get("/api/plataformas", authRequired, async (_req, res) => {
  const data = await getData();
  res.json(data.plataformas);
});

app.post("/api/asistente/chat", authRequired, async (req, res) => {
  const { message, history } = req.body ?? {};
  const userMessage = String(message ?? "").trim();

  if (!userMessage) {
    return res.status(400).json({ message: "Debes enviar un mensaje" });
  }

  const data = await getData();

  if (!isInScopeMessage(data, userMessage)) {
    return res.json({
      reply: getOutOfScopeReply(),
      source: "scope_guard",
      model: OLLAMA_MODEL,
    });
  }

  const { systemPrompt, selectedGames } = createAssistantContext(data, userMessage);
  const messages = [
    { role: "system", content: systemPrompt },
    ...sanitizeConversationHistory(history),
    { role: "user", content: userMessage },
  ];

  try {
    const reply = await askOllama(messages);
    return res.json({
      reply,
      source: "ollama",
      model: OLLAMA_MODEL,
      juegosContexto: selectedGames.slice(0, 5).map((game) => game.nombre),
    });
  } catch (error) {
    console.error("Asistente IA fallback:", error.message);
    return res.json({
      reply: buildLocalFallbackReply(userMessage, selectedGames),
      source: "fallback",
      model: OLLAMA_MODEL,
      juegosContexto: selectedGames.slice(0, 5).map((game) => game.nombre),
    });
  }
});

app.get("/api/videojuegos", authRequired, async (req, res) => {
  const data = await getData();
  const pagination = parsePagination(req.query);
  const orderBy = parseOrderBy(req.query);
  const search = normalizeText(req.query.search);
  const categorias = parseListQueryParam(req.query.categorias);
  const plataformas = parseListQueryParam(req.query.plataformas);
  const votesIndex = buildVotesIndex(data.votes);
  const reportsIndex = buildReportsIndex(data.reports);

  let withOwner = data.videojuegos
    .filter((videojuego) => gameMatchesFilters(videojuego, search, categorias, plataformas))
    .map((videojuego) =>
    mapGameWithOwner(videojuego, data.users, votesIndex, reportsIndex, req.user.id),
    );

  if (orderBy === "popularidad") {
    withOwner = withOwner.sort((a, b) =>
      b.popularidad - a.popularidad ||
      b.likes - a.likes ||
      String(b.createdAt).localeCompare(String(a.createdAt)),
    );
  } else {
    withOwner = withOwner.sort((a, b) =>
      String(b.createdAt).localeCompare(String(a.createdAt)),
    );
  }

  res.json(paginate(withOwner, pagination));
});

app.get("/api/mis-videojuegos", authRequired, async (req, res) => {
  const data = await getData();
  const pagination = parsePagination(req.query);
  const orderBy = parseOrderBy(req.query);
  const search = normalizeText(req.query.search);
  const categorias = parseListQueryParam(req.query.categorias);
  const plataformas = parseListQueryParam(req.query.plataformas);
  const votesIndex = buildVotesIndex(data.votes);
  const reportsIndex = buildReportsIndex(data.reports);
  const mine = data.videojuegos
    .filter((videojuego) => videojuego.userId === req.user.id)
    .filter((videojuego) => gameMatchesFilters(videojuego, search, categorias, plataformas));
  let withOwner = mine.map((videojuego) =>
    mapGameWithOwner(videojuego, data.users, votesIndex, reportsIndex, req.user.id),
  );

  if (orderBy === "popularidad") {
    withOwner = withOwner.sort((a, b) =>
      b.popularidad - a.popularidad ||
      b.likes - a.likes ||
      String(b.createdAt).localeCompare(String(a.createdAt)),
    );
  } else {
    withOwner = withOwner.sort((a, b) =>
      String(b.createdAt).localeCompare(String(a.createdAt)),
    );
  }

  res.json(paginate(withOwner, pagination));
});

app.get("/api/videojuegos/:id", authRequired, async (req, res) => {
  const data = await getData();
  const id = String(req.params.id);
  const videojuego = data.videojuegos.find((item) => item.id === id);

  if (!videojuego) {
    return res.status(404).json({ message: "Videojuego no encontrado" });
  }

  const votesIndex = buildVotesIndex(data.votes);
  const reportsIndex = buildReportsIndex(data.reports);
  const withOwner = mapGameWithOwner(videojuego, data.users, votesIndex, reportsIndex, req.user.id);
  res.json({
    ...withOwner,
    puedeEliminar: canDelete(req.user, videojuego),
  });
});

app.post("/api/videojuegos", authRequired, async (req, res) => {
  const {
    nombre,
    descripcion,
    fecha_lanzamiento,
    compania,
    plataformas,
    categorias,
    precio,
    url_imagen,
    url_video,
  } = req.body ?? {};

  if (!nombre || !descripcion || !compania) {
    return res.status(400).json({ message: "nombre, descripcion y compania son obligatorios" });
  }

  const data = await getData();
  const nuevoVideojuego = {
    id: crypto.randomUUID(),
    nombre: String(nombre).trim(),
    descripcion: String(descripcion).trim(),
    fecha_lanzamiento: fecha_lanzamiento ? String(fecha_lanzamiento) : "",
    compania: String(compania).trim(),
    plataformas: Array.isArray(plataformas) ? plataformas : [],
    categorias: Array.isArray(categorias) ? categorias : [],
    precio: Number.isNaN(Number(precio)) ? 0 : Number(precio),
    url_imagen: url_imagen ? String(url_imagen) : "",
    url_video: url_video ? String(url_video) : "",
    userId: req.user.id,
    createdAt: new Date().toISOString(),
  };

  data.videojuegos.push(nuevoVideojuego);
  await saveData(data);

  const votesIndex = buildVotesIndex(data.votes);
  const reportsIndex = buildReportsIndex(data.reports);
  res.status(201).json(mapGameWithOwner(nuevoVideojuego, data.users, votesIndex, reportsIndex, req.user.id));
});

app.put("/api/videojuegos/:id", authRequired, async (req, res) => {
  const id = String(req.params.id);
  const data = await getData();
  const index = data.videojuegos.findIndex((item) => item.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "Videojuego no encontrado" });
  }

  const actual = data.videojuegos[index];
  if (!canDelete(req.user, actual)) {
    return res.status(403).json({ message: "No tienes permiso para editar este videojuego" });
  }

  const actualizado = {
    ...actual,
    ...req.body,
    id: actual.id,
    userId: actual.userId,
  };
  data.videojuegos[index] = actualizado;
  await saveData(data);
  const votesIndex = buildVotesIndex(data.votes);
  const reportsIndex = buildReportsIndex(data.reports);
  res.json(mapGameWithOwner(actualizado, data.users, votesIndex, reportsIndex, req.user.id));
});

app.post("/api/videojuegos/:id/voto", authRequired, async (req, res) => {
  const id = String(req.params.id);
  const { tipo } = req.body ?? {};

  if (tipo !== "like" && tipo !== "dislike") {
    return res.status(400).json({ message: "El voto debe ser like o dislike" });
  }

  const data = await getData();
  const videojuego = data.videojuegos.find((item) => item.id === id);
  if (!videojuego) {
    return res.status(404).json({ message: "Videojuego no encontrado" });
  }

  const now = new Date().toISOString();
  const existing = data.votes.find((item) => item.videojuegoId === id && item.userId === req.user.id);

  if (existing) {
    existing.tipo = tipo;
    existing.updatedAt = now;
  } else {
    data.votes.push({
      id: crypto.randomUUID(),
      videojuegoId: id,
      userId: req.user.id,
      tipo,
      createdAt: now,
      updatedAt: now,
    });
  }

  await saveData(data);

  const votesIndex = buildVotesIndex(data.votes);
  const reportsIndex = buildReportsIndex(data.reports);
  const game = mapGameWithOwner(videojuego, data.users, votesIndex, reportsIndex, req.user.id);
  res.json({
    videojuegoId: id,
    likes: game.likes,
    dislikes: game.dislikes,
    popularidad: game.popularidad,
    miVoto: game.miVoto,
  });
});

app.delete("/api/videojuegos/:id/voto", authRequired, async (req, res) => {
  const id = String(req.params.id);
  const data = await getData();
  const videojuego = data.videojuegos.find((item) => item.id === id);
  if (!videojuego) {
    return res.status(404).json({ message: "Videojuego no encontrado" });
  }

  data.votes = data.votes.filter((item) => !(item.videojuegoId === id && item.userId === req.user.id));
  await saveData(data);

  const votesIndex = buildVotesIndex(data.votes);
  const reportsIndex = buildReportsIndex(data.reports);
  const game = mapGameWithOwner(videojuego, data.users, votesIndex, reportsIndex, req.user.id);
  res.json({
    videojuegoId: id,
    likes: game.likes,
    dislikes: game.dislikes,
    popularidad: game.popularidad,
    miVoto: game.miVoto,
  });
});

app.get("/api/videojuegos/:id/comentarios", authRequired, async (req, res) => {
  const id = String(req.params.id);
  const data = await getData();
  const videojuego = data.videojuegos.find((item) => item.id === id);

  if (!videojuego) {
    return res.status(404).json({ message: "Videojuego no encontrado" });
  }

  const comments = data.comments.filter((comment) => comment.videojuegoId === id);
  const flattened = flattenComments(comments);

  const enriched = flattened.map((comment) => {
    const user = data.users.find((item) => item.id === comment.userId);
    const hasReplies = comments.some((item) => item.parentId === comment.id);
    return {
      ...comment,
      usuarioNombre: user?.username ?? "desconocido",
      hasReplies,
      puedeEliminar: canDeleteComment(req.user, comment, hasReplies),
    };
  });

  res.json(enriched);
});

app.post("/api/videojuegos/:id/comentarios", authRequired, async (req, res) => {
  const id = String(req.params.id);
  const { texto, parentId } = req.body ?? {};

  if (!String(texto ?? "").trim()) {
    return res.status(400).json({ message: "El comentario no puede estar vacio" });
  }

  const data = await getData();
  const videojuego = data.videojuegos.find((item) => item.id === id);
  if (!videojuego) {
    return res.status(404).json({ message: "Videojuego no encontrado" });
  }

  let parentComment = null;
  if (parentId) {
    parentComment = data.comments.find((item) => item.id === String(parentId));
    if (!parentComment || parentComment.videojuegoId !== id) {
      return res.status(400).json({ message: "El comentario padre no es valido" });
    }
  }

  const now = new Date().toISOString();
  const newComment = {
    id: crypto.randomUUID(),
    userId: req.user.id,
    videojuegoId: id,
    parentId: parentComment ? parentComment.id : null,
    texto: String(texto).trim(),
    createdAt: now,
    updatedAt: now,
  };

  data.comments.push(newComment);
  await saveData(data);

  res.status(201).json({
    ...newComment,
    usuarioNombre: req.user.username,
    hasReplies: false,
    puedeEliminar: true,
    nivel: parentComment ? 1 : 0,
  });
});

app.delete("/api/comentarios/:id", authRequired, async (req, res) => {
  const id = String(req.params.id);
  const data = await getData();
  const comment = data.comments.find((item) => item.id === id);

  if (!comment) {
    return res.status(404).json({ message: "Comentario no encontrado" });
  }

  const hasReplies = data.comments.some((item) => item.parentId === id);
  if (req.user.role !== "admin" && comment.userId !== req.user.id) {
    return res.status(403).json({ message: "No puedes eliminar este comentario" });
  }

  if (req.user.role !== "admin" && hasReplies) {
    return res.status(400).json({ message: "No puedes borrar un comentario con respuestas" });
  }

  const idsToDelete =
    req.user.role === "admin"
      ? collectDescendantCommentIds(data.comments, id)
      : new Set([id]);

  data.comments = data.comments.filter((item) => !idsToDelete.has(item.id));
  await saveData(data);
  res.json({ message: "Comentario eliminado" });
});

app.post("/api/videojuegos/:id/reportes", authRequired, async (req, res) => {
  const id = String(req.params.id);
  const { motivo } = req.body ?? {};
  const data = await getData();

  const videojuego = data.videojuegos.find((item) => item.id === id);
  if (!videojuego) {
    return res.status(404).json({ message: "Videojuego no encontrado" });
  }

  const now = new Date().toISOString();
  const existing = data.reports.find((item) => item.videojuegoId === id && item.userId === req.user.id);
  if (existing) {
    existing.motivo = String(motivo ?? "").trim();
    existing.updatedAt = now;
  } else {
    data.reports.push({
      id: crypto.randomUUID(),
      videojuegoId: id,
      userId: req.user.id,
      motivo: String(motivo ?? "").trim(),
      createdAt: now,
      updatedAt: now,
    });
  }

  await saveData(data);
  const reportsIndex = buildReportsIndex(data.reports);
  const totalReportes = reportsIndex.get(id)?.total ?? 0;

  res.json({
    message: existing ? "Reporte actualizado" : "Videojuego reportado",
    reportes: totalReportes,
    reportadoPorMi: true,
  });
});

app.get("/api/admin/videojuegos-reportados", authRequired, adminRequired, async (req, res) => {
  const data = await getData();
  const pagination = parsePagination(req.query);
  const votesIndex = buildVotesIndex(data.votes);
  const reportsIndex = buildReportsIndex(data.reports);

  const grouped = new Map();
  data.reports.forEach((report) => {
    let value = grouped.get(report.videojuegoId);
    if (!value) {
      value = {
        videojuegoId: report.videojuegoId,
        totalReportes: 0,
        ultimoReporte: report.updatedAt ?? report.createdAt,
        usuariosReportando: new Set(),
        motivos: [],
      };
      grouped.set(report.videojuegoId, value);
    }

    value.totalReportes += 1;
    value.usuariosReportando.add(report.userId);
    value.motivos.push(report.motivo);
    const currentDate = new Date(value.ultimoReporte).getTime();
    const reportDate = new Date(report.updatedAt ?? report.createdAt).getTime();
    if (reportDate > currentDate) {
      value.ultimoReporte = report.updatedAt ?? report.createdAt;
    }
  });

  const rows = [...grouped.values()]
    .map((group) => {
      const videojuego = data.videojuegos.find((item) => item.id === group.videojuegoId);
      if (!videojuego) return null;

      const mapped = mapGameWithOwner(videojuego, data.users, votesIndex, reportsIndex, req.user.id);
      return {
        ...mapped,
        totalReportes: group.totalReportes,
        ultimoReporte: group.ultimoReporte,
        usuariosReportando: [...group.usuariosReportando],
        motivos: group.motivos.filter(Boolean),
      };
    })
    .filter(Boolean)
    .sort((a, b) =>
      b.totalReportes - a.totalReportes ||
      String(b.ultimoReporte).localeCompare(String(a.ultimoReporte)),
    );

  res.json(paginate(rows, pagination));
});

app.delete("/api/videojuegos/:id", authRequired, async (req, res) => {
  const id = String(req.params.id);
  const data = await getData();
  const videojuego = data.videojuegos.find((item) => item.id === id);

  if (!videojuego) {
    return res.status(404).json({ message: "Videojuego no encontrado" });
  }

  if (!canDelete(req.user, videojuego)) {
    return res.status(403).json({ message: "No tienes permiso para eliminar este videojuego" });
  }

  data.videojuegos = data.videojuegos.filter((item) => item.id !== id);
  data.votes = data.votes.filter((item) => item.videojuegoId !== id);
  data.comments = data.comments.filter((item) => item.videojuegoId !== id);
  data.reports = data.reports.filter((item) => item.videojuegoId !== id);
  await saveData(data);
  res.json({ message: "Videojuego eliminado" });
});

app.use((_req, res) => {
  res.status(404).json({ message: "Ruta no encontrada" });
});

app.use((error, _req, res, next) => {
  void next;
  console.error(error);
  res.status(500).json({ message: "Error interno del servidor" });
});

ensureDataFile().then(() => {
  app.listen(PORT, () => {
    console.log(`API escuchando en http://localhost:${PORT}`);
    console.log("Usuario admin por defecto: admin / admin123");
  });
});

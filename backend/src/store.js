/* global process */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(__dirname, "..", "data.json");

let writeQueue = Promise.resolve();
let ready = false;

const emptyData = {
  users: [],
  videojuegos: [],
  votes: [],
  comments: [],
  reports: [],
  categorias: [],
  plataformas: [],
};

function normalizeCollection(data) {
  return Array.isArray(data) ? data : [];
}

function normalizeData(data) {
  const normalized = {
    users: normalizeCollection(data.users),
    videojuegos: normalizeCollection(data.videojuegos),
    votes: normalizeCollection(data.votes),
    comments: normalizeCollection(data.comments),
    reports: normalizeCollection(data.reports),
    categorias: normalizeCollection(data.categorias),
    plataformas: normalizeCollection(data.plataformas),
  };

  normalized.users = normalized.users.map((user) => ({
    ...user,
    id: String(user.id),
    role: user.role === "admin" ? "admin" : "user",
  }));

  normalized.videojuegos = normalized.videojuegos.map((videojuego) => ({
    ...videojuego,
    id: String(videojuego.id),
    plataformas: Array.isArray(videojuego.plataformas) ? videojuego.plataformas : [],
    categorias: Array.isArray(videojuego.categorias) ? videojuego.categorias : [],
  }));

  normalized.votes = normalized.votes
    .map((vote) => ({
      id: String(vote.id),
      userId: String(vote.userId),
      videojuegoId: String(vote.videojuegoId),
      tipo: vote.tipo === "like" ? "like" : "dislike",
      createdAt: vote.createdAt ?? new Date().toISOString(),
      updatedAt: vote.updatedAt ?? vote.createdAt ?? new Date().toISOString(),
    }))
    .filter((vote) => vote.userId && vote.videojuegoId);

  // Mantiene solo el ultimo voto por usuario+videojuego.
  const uniqueVotes = new Map();
  normalized.votes.forEach((vote) => {
    uniqueVotes.set(`${vote.userId}::${vote.videojuegoId}`, vote);
  });
  normalized.votes = [...uniqueVotes.values()];

  normalized.comments = normalized.comments
    .map((comment) => ({
      id: String(comment.id),
      userId: String(comment.userId),
      videojuegoId: String(comment.videojuegoId),
      parentId: comment.parentId ? String(comment.parentId) : null,
      texto: String(comment.texto ?? "").trim(),
      createdAt: comment.createdAt ?? new Date().toISOString(),
      updatedAt: comment.updatedAt ?? comment.createdAt ?? new Date().toISOString(),
    }))
    .filter((comment) => comment.userId && comment.videojuegoId && comment.texto.length > 0);

  normalized.reports = normalized.reports
    .map((report) => ({
      id: String(report.id),
      userId: String(report.userId),
      videojuegoId: String(report.videojuegoId),
      motivo: String(report.motivo ?? "").trim(),
      createdAt: report.createdAt ?? new Date().toISOString(),
      updatedAt: report.updatedAt ?? report.createdAt ?? new Date().toISOString(),
    }))
    .filter((report) => report.userId && report.videojuegoId);

  // Mantiene un unico reporte por usuario+videojuego (el ultimo).
  const uniqueReports = new Map();
  normalized.reports.forEach((report) => {
    uniqueReports.set(`${report.userId}::${report.videojuegoId}`, report);
  });
  normalized.reports = [...uniqueReports.values()];

  return normalized;
}

async function writeData(data) {
  const json = JSON.stringify(data, null, 2);
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, json, "utf-8");
  });
  await writeQueue;
}

export async function getData() {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  return normalizeData(JSON.parse(raw));
}

export async function saveData(data) {
  await writeData(normalizeData(data));
}

export async function ensureDataFile() {
  if (ready) return;

  let data = emptyData;
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    data = JSON.parse(raw);
  } catch {
    await writeData(emptyData);
    data = emptyData;
  }

  data = normalizeData(data);

  let admin = data.users.find((user) => user.role === "admin");
  if (!admin) {
    admin = {
      id: crypto.randomUUID(),
      username: "admin",
      email: "admin@videojuegos.local",
      passwordHash: await bcrypt.hash("admin123", 10),
      role: "admin",
      createdAt: new Date().toISOString(),
    };
    data.users.push(admin);
  }

  data.videojuegos = data.videojuegos.map((videojuego) => ({
    ...videojuego,
    userId: videojuego.userId ? String(videojuego.userId) : admin.id,
    createdAt: videojuego.createdAt ?? new Date().toISOString(),
  }));

  await writeData(data);
  ready = true;
}

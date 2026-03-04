const OUT_OF_SCOPE_REPLY = "Solo puedo ayudarte con los videojuegos disponibles en esta aplicacion.";

const DOMAIN_KEYWORDS = [
  "videojuego",
  "videojuegos",
  "juego",
  "juegos",
  "recomienda",
  "recomendar",
  "recomendacion",
  "categoria",
  "categorias",
  "plataforma",
  "plataformas",
  "precio",
  "popularidad",
  "like",
  "dislike",
  "compan",
  "lanzamiento",
];

const GREETING_KEYWORDS = ["hola", "buenas", "hey", "gracias", "ayuda"];

function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value) {
  return normalizeText(value)
    .split(" ")
    .filter((token) => token.length > 2);
}

function containsAny(text, values) {
  return values.some((value) => text.includes(value));
}

function compactText(value) {
  return String(value ?? "").replace(/\s+/g, "");
}

function sameTaxonomyValue(left, right) {
  const normalizedLeft = normalizeText(left);
  const normalizedRight = normalizeText(right);
  return (
    normalizedLeft === normalizedRight ||
    compactText(normalizedLeft) === compactText(normalizedRight)
  );
}

function buildTaxonomy(items, fallbackValues = []) {
  const fromItems = (items ?? [])
    .map((item) => {
      const aliases = new Set([
        normalizeText(item?.id ?? ""),
        normalizeText(item?.nombre ?? ""),
      ]);
      const cleanedAliases = [...aliases].filter(Boolean);
      if (cleanedAliases.length === 0) return null;
      return {
        key: cleanedAliases[0],
        aliases: cleanedAliases,
      };
    })
    .filter(Boolean);

  if (fromItems.length > 0) return fromItems;

  return [...new Set(fallbackValues.map((value) => normalizeText(value)).filter(Boolean))]
    .map((value) => ({
      key: value,
      aliases: [value],
    }));
}

function findRequestedTaxonomyKeys(normalizedMessage, taxonomy) {
  return taxonomy
    .filter((entry) => entry.aliases.some((alias) => normalizedMessage.includes(alias)))
    .map((entry) => entry.key);
}

function mapGameCatalog(data) {
  const votesByGame = new Map();
  const reportsByGame = new Map();

  (data.votes ?? []).forEach((vote) => {
    const current = votesByGame.get(vote.videojuegoId) ?? { likes: 0, dislikes: 0 };
    if (vote.tipo === "like") {
      current.likes += 1;
    } else {
      current.dislikes += 1;
    }
    votesByGame.set(vote.videojuegoId, current);
  });

  (data.reports ?? []).forEach((report) => {
    reportsByGame.set(report.videojuegoId, (reportsByGame.get(report.videojuegoId) ?? 0) + 1);
  });

  return (data.videojuegos ?? []).map((videojuego) => {
    const owner = (data.users ?? []).find((user) => user.id === videojuego.userId);
    const voteStats = votesByGame.get(videojuego.id) ?? { likes: 0, dislikes: 0 };
    return {
      ...videojuego,
      usuarioNombre: owner?.username ?? "desconocido",
      likes: voteStats.likes,
      dislikes: voteStats.dislikes,
      popularidad: voteStats.likes - voteStats.dislikes,
      reportes: reportsByGame.get(videojuego.id) ?? 0,
    };
  });
}

function scoreGame(game, queryTokens) {
  if (queryTokens.length === 0) return 1;

  const name = normalizeText(game.nombre);
  const description = normalizeText(game.descripcion);
  const company = normalizeText(game.compania);
  const categories = (game.categorias ?? []).map((item) => normalizeText(item)).join(" ");
  const platforms = (game.plataformas ?? []).map((item) => normalizeText(item)).join(" ");

  return queryTokens.reduce((score, token) => {
    let nextScore = score;
    if (name.includes(token)) nextScore += 6;
    if (description.includes(token)) nextScore += 3;
    if (categories.includes(token)) nextScore += 4;
    if (platforms.includes(token)) nextScore += 4;
    if (company.includes(token)) nextScore += 2;
    return nextScore;
  }, 0);
}

function selectRelevantGames(games, data, message) {
  const normalizedMessage = normalizeText(message);
  const queryTokens = tokenize(message);

  const categoryTaxonomy = buildTaxonomy(
    data.categorias,
    games.flatMap((game) => game.categorias ?? []),
  );
  const platformTaxonomy = buildTaxonomy(
    data.plataformas,
    games.flatMap((game) => game.plataformas ?? []),
  );

  const requestedCategoryKeys = findRequestedTaxonomyKeys(normalizedMessage, categoryTaxonomy);
  const requestedPlatformKeys = findRequestedTaxonomyKeys(normalizedMessage, platformTaxonomy);

  const categoryAliasMap = new Map(categoryTaxonomy.map((entry) => [entry.key, entry.aliases]));
  const platformAliasMap = new Map(platformTaxonomy.map((entry) => [entry.key, entry.aliases]));

  const constrainedGames = games.filter((game) => {
    const gameCategories = (game.categorias ?? []).map((item) => normalizeText(item));
    const gamePlatforms = (game.plataformas ?? []).map((item) => normalizeText(item));

    const categoryOk = requestedCategoryKeys.every((key) => {
      const aliases = categoryAliasMap.get(key) ?? [key];
      return gameCategories.some((value) => aliases.some((alias) => sameTaxonomyValue(value, alias)));
    });

    const platformOk = requestedPlatformKeys.every((key) => {
      const aliases = platformAliasMap.get(key) ?? [key];
      return gamePlatforms.some((value) => aliases.some((alias) => sameTaxonomyValue(value, alias)));
    });

    return categoryOk && platformOk;
  });

  const baseGames = constrainedGames.length > 0 ? constrainedGames : games;

  const scored = baseGames
    .map((game) => ({ game, score: scoreGame(game, queryTokens) }))
    .filter((item) => item.score > 0)
    .sort((a, b) =>
      b.score - a.score ||
      b.game.popularidad - a.game.popularidad ||
      String(b.game.createdAt).localeCompare(String(a.game.createdAt)),
    )
    .slice(0, 12)
    .map((item) => item.game);

  if (scored.length > 0) return scored;

  return [...baseGames]
    .sort((a, b) =>
      b.popularidad - a.popularidad ||
      Number(a.precio) - Number(b.precio),
    )
    .slice(0, 8);
}

function formatGameForPrompt(game) {
  const price = Number(game.precio) === 0 ? "Gratis" : `${game.precio} EUR`;
  return [
    `- ID: ${game.id}`,
    `  Nombre: ${game.nombre}`,
    `  Descripcion: ${game.descripcion}`,
    `  Fecha: ${game.fecha_lanzamiento || "sin fecha"}`,
    `  Compania: ${game.compania}`,
    `  Plataformas: ${(game.plataformas ?? []).join(", ") || "sin plataforma"}`,
    `  Categorias: ${(game.categorias ?? []).join(", ") || "sin categoria"}`,
    `  Precio: ${price}`,
    `  Popularidad: ${game.popularidad} (likes ${game.likes}, dislikes ${game.dislikes})`,
    `  Reportes: ${game.reportes}`,
    `  Subido por: ${game.usuarioNombre}`,
  ].join("\n");
}

export const ASSISTANT_BEHAVIOR_INSTRUCTIONS = [
  "Eres un asistente de videojuegos dentro de una aplicacion web.",
  "Responde siempre en espanol con tono claro y breve.",
  "Solo puedes usar los videojuegos del catalogo que se te pasa.",
  "No inventes videojuegos, datos, precios ni plataformas.",
  `Si te preguntan algo fuera de este catalogo responde exactamente: "${OUT_OF_SCOPE_REPLY}"`,
  "Cuando recomiendes, sugiere como maximo 3 videojuegos y explica por que con datos del catalogo.",
  "Si no hay datos suficientes para responder, dilo de forma explicita.",
].join("\n");

export function createAssistantContext(data, message) {
  const games = mapGameCatalog(data);
  const selectedGames = selectRelevantGames(games, data, message);

  const categories = (data.categorias ?? []).map((item) => item.nombre ?? item.id);
  const platforms = (data.plataformas ?? []).map((item) => item.nombre ?? item.id);

  const systemPrompt = [
    ASSISTANT_BEHAVIOR_INSTRUCTIONS,
    "",
    `Categorias disponibles: ${categories.join(", ") || "sin categorias"}.`,
    `Plataformas disponibles: ${platforms.join(", ") || "sin plataformas"}.`,
    "Videojuegos en contexto:",
    selectedGames.map((game) => formatGameForPrompt(game)).join("\n"),
  ].join("\n");

  return {
    systemPrompt,
    selectedGames,
  };
}

export function sanitizeConversationHistory(history) {
  if (!Array.isArray(history)) return [];

  return history
    .filter((item) => item && (item.role === "user" || item.role === "assistant"))
    .map((item) => ({
      role: item.role,
      content: String(item.content ?? "").slice(0, 1200),
    }))
    .filter((item) => item.content.trim().length > 0)
    .slice(-8);
}

export function isInScopeMessage(data, message) {
  const normalized = normalizeText(message);
  if (!normalized) return false;

  if (containsAny(normalized, GREETING_KEYWORDS)) return true;
  if (containsAny(normalized, DOMAIN_KEYWORDS)) return true;

  const categories = (data.categorias ?? []).map((item) => normalizeText(item.nombre ?? item.id));
  const platforms = (data.plataformas ?? []).map((item) => normalizeText(item.nombre ?? item.id));
  if (containsAny(normalized, categories) || containsAny(normalized, platforms)) return true;

  const names = (data.videojuegos ?? []).map((item) => normalizeText(item.nombre));
  return containsAny(normalized, names);
}

export function buildLocalFallbackReply(message, selectedGames) {
  const normalized = normalizeText(message);
  if (selectedGames.length === 0) {
    return "No hay videojuegos en la base de datos para responder ahora mismo.";
  }

  if (normalized.includes("recomiend")) {
    const top = [...selectedGames]
      .sort((a, b) =>
        b.popularidad - a.popularidad ||
        Number(a.precio) - Number(b.precio),
      )
      .slice(0, 3);

    return [
      "Te recomiendo estos videojuegos del catalogo actual:",
      ...top.map((game, index) => {
        const price = Number(game.precio) === 0 ? "Gratis" : `${game.precio} EUR`;
        return `${index + 1}. ${game.nombre} (${price}) - ${game.compania}. Plataformas: ${(game.plataformas ?? []).join(", ")}. Popularidad: ${game.popularidad}.`;
      }),
    ].join("\n");
  }

  const matches = selectedGames.slice(0, 3);
  return [
    "Estos son los videojuegos mas relacionados que tengo en la base de datos:",
    ...matches.map((game) => `- ${game.nombre}: ${(game.descripcion ?? "").slice(0, 140)}.`),
  ].join("\n");
}

export function getOutOfScopeReply() {
  return OUT_OF_SCOPE_REPLY;
}

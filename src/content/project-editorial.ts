import type { ProjectEditorialRegistry } from "../types/project-editorial";

const REPOSITORY_NAME_PATTERN = /^[a-z\d._-]{1,100}$/u;
const EDITORIAL_KEYS = new Set([
  "status",
  "featured",
  "overview",
  "motivation",
  "context",
  "audience",
  "features",
  "lessonsLearned",
  "media",
  "installation",
  "roadmap",
  "knownIssues",
  "relatedRepositories",
  "demoUrl",
  "documentationUrl",
  "excluded",
  "noIndex",
  "aliases",
]);

function fail(path: string, message: string): never {
  throw new Error(`Contenu éditorial invalide (${path}) : ${message}`);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return fail(path, "un objet est attendu.");
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, path: string): void {
  if (typeof value !== "string" || !value.trim()) {
    fail(path, "un texte non vide est attendu.");
  }
}

function boolean(value: unknown, path: string): void {
  if (typeof value !== "boolean") fail(path, "un booléen est attendu.");
}

function httpsUrl(value: unknown, path: string): void {
  text(value, path);
  try {
    const url = new URL(value as string);
    if (url.protocol !== "https:" || url.username || url.password) {
      fail(path, "une URL HTTPS sans identifiants est attendue.");
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Contenu éditorial")) {
      throw error;
    }
    fail(path, "une URL HTTPS absolue est attendue.");
  }
}

function exactKeys(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  path: string,
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) fail(`${path}.${key}`, "propriété inconnue.");
  }
}

function array(value: unknown, path: string, allowEmpty = false): readonly unknown[] {
  if (!Array.isArray(value)) return fail(path, "un tableau est attendu.");
  if (!allowEmpty && value.length === 0) {
    fail(path, "le champ doit être omis plutôt que laissé vide.");
  }
  return value;
}

function uniqueTextArray(
  value: unknown,
  path: string,
  repositoryNames = false,
  allowEmpty = false,
): void {
  const items = array(value, path, allowEmpty);
  const unique = new Set<string>();
  items.forEach((item, index) => {
    const itemPath = `${path}[${index.toString()}]`;
    text(item, itemPath);
    const normalized = (item as string).toLocaleLowerCase("en");
    if (repositoryNames && !REPOSITORY_NAME_PATTERN.test(normalized)) {
      fail(itemPath, "un nom de dépôt GitHub valide est attendu.");
    }
    if (unique.has(normalized)) fail(itemPath, "valeur dupliquée.");
    unique.add(normalized);
  });
}

function validateFeatures(value: unknown, path: string): void {
  array(value, path).forEach((item, index) => {
    const itemPath = `${path}[${index.toString()}]`;
    const feature = record(item, itemPath);
    exactKeys(feature, new Set(["title", "description"]), itemPath);
    text(feature.title, `${itemPath}.title`);
    text(feature.description, `${itemPath}.description`);
  });
}

function validateMedia(value: unknown, path: string): void {
  array(value, path).forEach((item, index) => {
    const itemPath = `${path}[${index.toString()}]`;
    const media = record(item, itemPath);
    if (media.kind === "image") {
      exactKeys(media, new Set(["kind", "url", "alt", "caption"]), itemPath);
      httpsUrl(media.url, `${itemPath}.url`);
      text(media.alt, `${itemPath}.alt`);
      if (media.caption !== undefined) text(media.caption, `${itemPath}.caption`);
      return;
    }
    if (media.kind === "video") {
      exactKeys(
        media,
        new Set(["kind", "url", "title", "captionsUrl", "posterUrl"]),
        itemPath,
      );
      httpsUrl(media.url, `${itemPath}.url`);
      text(media.title, `${itemPath}.title`);
      httpsUrl(media.captionsUrl, `${itemPath}.captionsUrl`);
      if (media.posterUrl !== undefined) {
        httpsUrl(media.posterUrl, `${itemPath}.posterUrl`);
      }
      return;
    }
    fail(`${itemPath}.kind`, 'la valeur "image" ou "video" est attendue.');
  });
}

function validateInstallation(value: unknown, path: string): void {
  const installation = record(value, path);
  exactKeys(installation, new Set(["command", "steps", "compatibility"]), path);
  if (installation.command !== undefined) text(installation.command, `${path}.command`);
  uniqueTextArray(installation.steps, `${path}.steps`, false, true);
  uniqueTextArray(installation.compatibility, `${path}.compatibility`, false, true);
  if (
    installation.command === undefined &&
    (installation.steps as readonly unknown[]).length === 0 &&
    (installation.compatibility as readonly unknown[]).length === 0
  ) {
    fail(path, "au moins une information d’installation est attendue.");
  }
}

function validateRoadmap(value: unknown, path: string): void {
  array(value, path).forEach((item, index) => {
    const itemPath = `${path}[${index.toString()}]`;
    const roadmapItem = record(item, itemPath);
    exactKeys(roadmapItem, new Set(["title", "status"]), itemPath);
    text(roadmapItem.title, `${itemPath}.title`);
    if (!new Set(["prévu", "en cours", "terminé"]).has(String(roadmapItem.status))) {
      fail(`${itemPath}.status`, "statut de feuille de route inconnu.");
    }
  });
}

function validateKnownIssues(value: unknown, path: string): void {
  array(value, path).forEach((item, index) => {
    const itemPath = `${path}[${index.toString()}]`;
    const issue = record(item, itemPath);
    exactKeys(issue, new Set(["title", "url"]), itemPath);
    text(issue.title, `${itemPath}.title`);
    if (issue.url !== undefined) httpsUrl(issue.url, `${itemPath}.url`);
  });
}

function validateEntry(repositoryName: string, value: unknown): void {
  const path = repositoryName;
  const entry = record(value, path);
  exactKeys(entry, EDITORIAL_KEYS, path);
  for (const key of ["overview", "motivation", "context", "audience"] as const) {
    if (entry[key] !== undefined) text(entry[key], `${path}.${key}`);
  }
  for (const key of ["featured", "excluded", "noIndex"] as const) {
    if (entry[key] !== undefined) boolean(entry[key], `${path}.${key}`);
  }
  if (
    entry.status !== undefined &&
    entry.status !== "en cours" &&
    entry.status !== "disponible"
  ) {
    fail(`${path}.status`, "le statut doit être « en cours » ou « disponible ».");
  }
  if (entry.features !== undefined) validateFeatures(entry.features, `${path}.features`);
  if (entry.lessonsLearned !== undefined) {
    uniqueTextArray(entry.lessonsLearned, `${path}.lessonsLearned`);
  }
  if (entry.media !== undefined) validateMedia(entry.media, `${path}.media`);
  if (entry.installation !== undefined) {
    validateInstallation(entry.installation, `${path}.installation`);
  }
  if (entry.roadmap !== undefined) validateRoadmap(entry.roadmap, `${path}.roadmap`);
  if (entry.knownIssues !== undefined) {
    validateKnownIssues(entry.knownIssues, `${path}.knownIssues`);
  }
  if (entry.relatedRepositories !== undefined) {
    uniqueTextArray(entry.relatedRepositories, `${path}.relatedRepositories`, true);
  }
  if (entry.aliases !== undefined) {
    uniqueTextArray(entry.aliases, `${path}.aliases`, true);
  }
  if (entry.demoUrl !== undefined) httpsUrl(entry.demoUrl, `${path}.demoUrl`);
  if (entry.documentationUrl !== undefined) {
    httpsUrl(entry.documentationUrl, `${path}.documentationUrl`);
  }
  if (entry.excluded === true && entry.featured === true) {
    fail(path, "un projet exclu ne peut pas être mis en avant.");
  }
}

export function createProjectEditorialRegistry(value: unknown): ProjectEditorialRegistry {
  const entries = record(value, "racine");
  const repositoryNames = new Set<string>();
  const aliases = new Set<string>();
  for (const [repositoryName, entry] of Object.entries(entries)) {
    if (
      repositoryName !== repositoryName.toLocaleLowerCase("en") ||
      !REPOSITORY_NAME_PATTERN.test(repositoryName)
    ) {
      fail(repositoryName, "la clé doit être un nom de dépôt GitHub en minuscules.");
    }
    repositoryNames.add(repositoryName);
    validateEntry(repositoryName, entry);
  }

  for (const [repositoryName, entryValue] of Object.entries(entries)) {
    const entry = entryValue as Record<string, unknown>;
    for (const alias of (entry.aliases as readonly string[] | undefined) ?? []) {
      const normalizedAlias = alias.toLocaleLowerCase("en");
      if (
        normalizedAlias === repositoryName ||
        repositoryNames.has(normalizedAlias) ||
        aliases.has(normalizedAlias)
      ) {
        fail(`${repositoryName}.aliases`, `l’alias « ${alias} » entre en conflit.`);
      }
      aliases.add(normalizedAlias);
    }
  }
  return entries as ProjectEditorialRegistry;
}

// Les clés sont les noms de dépôts publics en minuscules. Une entrée reste
// facultative : tout nouveau dépôt conserve automatiquement une fiche GitHub.
const editorialEntries = {
  "site-projet-anthony": {
    status: "en cours",
    featured: true,
    overview:
      "Le portfolio public d’Anthony Viani relie une présentation personnelle à un catalogue vivant de ses dépôts GitHub publics.",
    motivation:
      "Présenter des réalisations concrètes, suivre leur évolution et partager progressivement des retours d’expérience autour de la création numérique et de l’intelligence artificielle.",
    context:
      "Le catalogue et les fiches projet sont générés depuis GitHub afin que chaque nouveau dépôt public éligible dispose automatiquement d’une page.",
    audience:
      "Les entreprises, professionnels, créateurs et développeurs qui souhaitent comprendre le travail d’Anthony ou suivre ses projets.",
    features: [
      {
        title: "Catalogue synchronisé",
        description:
          "Les dépôts publics éligibles, leurs langages et leur activité sont récupérés depuis GitHub.",
      },
      {
        title: "Fiches projet évolutives",
        description:
          "Chaque dépôt dispose d’une page exploitable, complétée par du contenu éditorial lorsqu’il existe.",
      },
    ],
    demoUrl: "https://aviani.powernode.fr/",
    documentationUrl: "https://github.com/N0thyTVOff/site-projet-anthony#readme",
    noIndex: false,
  },
} as const satisfies ProjectEditorialRegistry;

export const projectEditorialRegistry = createProjectEditorialRegistry(editorialEntries);

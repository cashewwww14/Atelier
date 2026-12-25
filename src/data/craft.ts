import { profile } from "./profile";
import { projects, type Project } from "./projects";

export const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Every group with its most used first, which is the order the piles are built in. */
export const STACK = profile.stack.map((group) => ({
  group: group.group,
  items: [...group.items].sort((a, b) => b.weight - a.weight),
}));

/**
 * What to look for when asking where a tool has been used. Matched against the
 * stack of every project and against what the record says about each job, so
 * nothing here can claim more than those do.
 */
const SPOTTED_BY: Record<string, RegExp> = {
  n8n: /n8n/i,
  "Docker / Compose": /docker/i,
  "Google Cloud": /firebase|vertex/i,
  "Linux / VM": /\bVM\b/,
  Turborepo: /turborepo/i,
  Python: /python|flask|fastapi|scikit/i,
  "Laravel / PHP": /laravel|\bphp\b/i,
  FastAPI: /fastapi/i,
  "MySQL · PostgreSQL": /mysql|postgres/i,
  "Machine Learning": /lightgbm|scikit/i,
  "Next.js / React": /next\.js|react/i,
  TypeScript: /typescript/i,
  Tailwind: /tailwind/i,
  "Three.js / R3F": /three\.js|r3f/i,
  GLSL: /glsl/i,
  Grafana: /grafana/i,
  Tableau: /tableau/i,
  Pandas: /pandas/i,
};

/** Known by a shorter name than the one on the contract. */
const SHORT: Record<string, string> = { "Perum Peruri (Persero)": "Peruri", "PT Indosat Tbk": "Indosat" };

/** What this site itself is made with; see package.json and `src/world`. */
const HERE = new Set(["Next.js / React", "TypeScript", "Tailwind", "Three.js / R3F", "GLSL"]);

export interface Where {
  title: string;
  href: string;
  external: boolean;
}

export interface Use {
  projects: Where[];
  jobs: string[];
  here: boolean;
}

const where = (p: Project): Where => ({ title: p.title, href: p.externalUrl ?? `/work/${p.id}`, external: Boolean(p.externalUrl) });

export function usesOf(name: string): Use {
  const pattern = SPOTTED_BY[name];
  const here = HERE.has(name);
  if (!pattern) return { projects: [], jobs: [], here };
  return {
    projects: projects
      // The highlights of the one that has no page of its own say how it was deployed.
      .filter((p) => p.stack.some((t) => pattern.test(t.name)) || p.highlights.some((h) => pattern.test(h)))
      .map(where),
    jobs: profile.experience.filter((e) => e.points.some((point) => pattern.test(point))).map((e) => SHORT[e.org] ?? e.org),
    here,
  };
}

/** Every tool named in any project's stack, A to Z, and the projects it was used on. */
export const INDEX: { name: string; found: Where[] }[] = (() => {
  const found = new Map<string, Where[]>();
  for (const project of projects) {
    // "React + Vite" is two entries, and "Next.js 16" goes under Next.js.
    for (const name of project.stack.flatMap((t) => t.name.split(" + ")).map((n) => n.replace(/ \d+$/, ""))) {
      const list = found.get(name) ?? [];
      list.push(where(project));
      found.set(name, list);
    }
  }
  return [...found].map(([name, list]) => ({ name, found: list })).sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
})();

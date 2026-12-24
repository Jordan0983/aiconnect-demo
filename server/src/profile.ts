import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export interface Project {
  id: string;
  name: string;
  kind: string;
  summary: string;
  results: string[];
  stack: string[];
  proof: string;
}

export interface Profile {
  name: string;
  brand: string;
  headline: string;
  location: string;
  availability: string;
  freelance_since: string;
  education: string;
  links: { portfolio: string; github: string; email: string };
  projects: Project[];
  training_projects: string[];
  skills: Record<string, string[]>;
  gaps: string[];
  experience: { role: string; period: string; notes: string }[];
}

const here = dirname(fileURLToPath(import.meta.url));

export function loadProfile(path = join(here, "..", "..", "data", "profile.json")): Profile {
  return JSON.parse(readFileSync(path, "utf8")) as Profile;
}

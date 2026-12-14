import { experience } from "./experience";
import { project } from "./projects";

export const GITHUB = "https://github.com/joelwongjy";
export const jobs = experience.experiences.filter((e) => e.isShown !== false);
export const projects = [...project.favoriteProjects.projects, ...project.otherProjects.projects];

const NAMES: Record<string, string> = {
  tiktok: "TikTok",
  kisi: "Kisi",
  propel: "Propel",
  shopee: "Shopee",
  bantu: "Bantu",
  gdsc: "GDSC NUS",
  nus: "NUS",
};

export const orgName = (organisation: string) =>
  NAMES[organisation] ?? organisation.charAt(0).toUpperCase() + organisation.slice(1);

import { experience } from "./experience";
import { teachingExperience } from "./teachingExperience";
import { project } from "./projects";

export const GITHUB = "https://github.com/joelwongjy";
// Overlapping roles are ordered by their last month, with ongoing work first.
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const month = (date: string) => {
  if (date === "Present") return Infinity;
  const [name, year] = date.split(" ");
  return Number(year) * 12 + months.indexOf(name);
};
export const jobs = [...experience.experiences.filter((e) => e.isShown !== false), teachingExperience].sort(
  (a, b) => month(b.end) - month(a.end) || month(b.start) - month(a.start)
);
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

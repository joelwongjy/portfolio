import { Skills } from "@/constants/technologies";

export interface TeachingExperience {
  start: string;
  end: string;
  title: string;
  organisation: string;
  organisationLink: string;
  description: string;
  points: string[];
  modules: { [year: string]: string[] }[];
  stacks: {
    title: string;
    skills: Skills[];
  }[];
}

export const teachingExperience: TeachingExperience = {
  start: "Aug 2021",
  end: "May 2022",
  title: "Teaching Assistant",
  organisation: "nus",
  organisationLink: "http://www.nus.edu.sg/",
  description:
    "Java tutorials for CS2030S and CS2030",
  points: [
    "I taught Java in CS2030S and CS2030 and made the NUS Honour List of Tutors.",
  ],
  modules: [
    { "Year 2 Semester 1": ["CS2030S"] },
    { "Year 2 Semester 2": ["CS2030"] },
  ],
  stacks: [
    {
      title: "Tech Stack",
      skills: [Skills.JAVA],
    },
  ],
};

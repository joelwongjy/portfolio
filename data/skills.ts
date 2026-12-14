import { Skills } from "@/constants/technologies";

export const skills = {
  title: "Skills",
  sections: [
    {
      title: "Frontend",
      skills: [
        Skills.REACT,
        Skills.VUE,
        Skills.NEXT_JS,
        Skills.REDUX,
        Skills.REACT_QUERY,
        Skills.SWIFT,
        Skills.SASS,
        Skills.TAILWIND,
        Skills.CHAKRA_UI,
      ],
    },
    {
      title: "Backend",
      skills: [
        Skills.NODE_JS,
        Skills.EXPRESS,
        Skills.POSTGRES,
        Skills.SOCKET_IO,
        Skills.FIREBASE,
        Skills.AWS,
        Skills.DOCKER,
      ],
    },
    {
      title: "Languages",
      skills: [Skills.TYPESCRIPT, Skills.JAVASCRIPT, Skills.JAVA, Skills.PYTHON, Skills.C, Skills.GIT],
    },
    {
      title: "Creative",
      skills: [Skills.FIGMA, Skills.FINALCUTPRO],
    },
  ],
};

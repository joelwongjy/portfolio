import { Skills } from "@/constants/technologies";

export interface Project {
  title: string;
  description: string;
  primaryMessage?: string;
  primaryLink?: string;
  secondaryMessage?: string;
  secondaryLink?: string;
  skills: Skills[];
  image: string;
  tagline: string;
}

export interface ProjectSection {
  title: string;
  projects: Project[];
}

export const project: {
  favoriteProjects: ProjectSection;
  otherProjects: ProjectSection;
} = {
  favoriteProjects: {
    title: "Projects",
    projects: [
      {
        title: "PeerPrep",
        tagline: "Mock interviews in a shared code editor",
        description:
          "Practice for technical interviews: PeerPrep pulls questions from LeetCode and pairs you with someone in a live, shared code editor. Built for CS3219, Software Engineering Principles and Patterns.",
        skills: [
          Skills.REACT,
          Skills.REACT_QUERY,
          Skills.CHAKRA_UI,
          Skills.CODEMIRROR,
          Skills.NODE_JS,
          Skills.EXPRESS,
          Skills.MONGODB,
          Skills.SOCKET_IO,
          Skills.PRISMA,
          Skills.DOCKER,
          Skills.AWS,
        ],
        secondaryMessage: "Source code",
        secondaryLink:
          "https://github.com/CS3219-AY2324S1/ay2324s1-course-assessment-g03",
        image: "/projects/peerprep.jpg",
      },
      {
        title: "Wadio",
        tagline: "iOS countdown to the end of National Service",
        description:
          "An iOS countdown to the end of National Service. It's the first thing I ever coded, built from scratch in four months, and it has been downloaded more than 10,000 times.",
        skills: [Skills.SWIFT],
        primaryMessage: "App Store",
        primaryLink:
          "https://apps.apple.com/sg/app/wadio-an-ord-countdown-app/id1509665634",
        secondaryMessage: "Source code",
        secondaryLink: "https://github.com/joelwongjy/wadio",
        image: "/projects/wadio.jpg",
      },
    ],
  },
  otherProjects: {
    title: "Other Projects",
    projects: [
      {
        title: "OpenJio",
        tagline: "Open invites for supper orders",
        description:
          "Start an open invite for a late-night supper order and let friends join in. A progressive web app built for NUS Orbital.",
        skills: [
          Skills.REACT,
          Skills.NODE_JS,
          Skills.POSTGRES,
          Skills.EXPRESS,
          Skills.TYPESCRIPT,
          Skills.TAILWIND,
        ],
        primaryMessage: "Open the app",
        primaryLink: "https://openjio.netlify.app",
        secondaryMessage: "Source code",
        secondaryLink: "https://github.com/joelwongjy/openjio",
        image: "/projects/openjio.jpg",
      },
      {
        title: "YouTube Channel",
        tagline: "Vlogs about NUS and after",
        description:
          "Vlogs about student life at NUS and what came after. More than 5,100 subscribers.",
        skills: [Skills.FINALCUTPRO],
        primaryMessage: "Watch on YouTube",
        primaryLink: "https://youtube.com/joelwongjy",
        image: "/projects/youtube.jpg",
      },
    ],
  },
};

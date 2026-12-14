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
          "For CS3219 at NUS, we built a mock interview app. PeerPrep pairs you with another student so you can work on a LeetCode question in the same editor.",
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
          "My first app. Put in your ORD date and it tells you how many days of National Service you have left.",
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
          "“Anyone ordering supper?” was the idea behind my NUS Orbital project. One person opens an order and friends add what they want.",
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
          "More than 5,100 people subscribed to my vlogs. If you’re curious about NUS, start with “Day in the Life of the Laziest Students in NUS”.",
        skills: [Skills.FINALCUTPRO],
        primaryMessage: "Watch on YouTube",
        primaryLink: "https://youtube.com/joelwongjy",
        image: "/projects/youtube.jpg",
      },
    ],
  },
};

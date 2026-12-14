import { Skills } from "@/constants/technologies";

export interface Experience {
  start: string;
  end: string;
  title: string;
  organisation: string;
  organisationLink: string;
  description: string;
  points: string[];
  stacks: {
    title: string;
    skills: Skills[];
  }[];
  isShown?: boolean; // Shown by default, set to false to hide
}

export const experience: {
  title: string;
  experiences: Experience[];
} = {
  title: "Experience",
  experiences: [
    {
      start: "Jul 2024",
      end: "Present",
      title: "Frontend Engineer",
      organisation: "tiktok",
      organisationLink: "https://www.tiktok.com/about?lang=en",
      description: "Short-form video and social commerce",
      points: ["I work on the frontend of TikTok Shop."],
      stacks: [
        {
          title: "Tech Stack",
          skills: [Skills.REACT],
        },
      ],
    },
    {
      start: "Dec 2023",
      end: "Mar 2024",
      title: "Full Stack Developer",
      organisation: "kisi",
      organisationLink: "https://www.getkisi.com/",
      description: "Cloud-based access control",
      points: ["I connected Kisi’s door locks to other apps through their APIs."],
      stacks: [
        {
          title: "Tech Stack",
          skills: [Skills.REACT, Skills.REACT_QUERY, Skills.FIREBASE],
        },
      ],
    },
    {
      start: "Aug 2022",
      end: "Dec 2023",
      title: "Software Engineer Intern",
      organisation: "propel",
      organisationLink: "https://www.propelsoftware.com/",
      description: "Product lifecycle management (PLM) software",
      points: [
        "I worked on Propel’s product information platform in Salesforce, using Lightning Web Components and Apex.",
        "I moved views from React and Redux to Lightning and sped up page loads by waiting to render components until they were needed.",
      ],
      stacks: [
        {
          title: "Tech Stack",
          skills: [Skills.SALESFORCE, Skills.REACT, Skills.REDUX],
        },
      ],
    },
    {
      start: "May 2022",
      end: "Aug 2022",
      title: "Software Engineer Intern",
      organisation: "shopee",
      organisationLink: "https://shopee.sg/",
      description: "Southeast Asia's largest e-commerce platform",
      points: [
        "On the Orders team, I worked on the product page you see when you open a listing on the web.",
        "I also helped split the web app into micro-frontends.",
      ],
      stacks: [
        {
          title: "Tech Stack",
          skills: [Skills.REACT, Skills.REDUX, Skills.SASS],
        },
      ],
    },
    {
      start: "May 2021",
      end: "Sep 2021",
      title: "Frontend Engineer Intern",
      organisation: "bantu",
      organisationLink: "https://bantu.life/",
      description: "Volunteer management for social enterprises",
      points: [
        "I redesigned and rebuilt bantu.life, a site for managing volunteers, on my own in a month.",
      ],
      stacks: [
        {
          title: "Tech Stack",
          skills: [Skills.REACT, Skills.VUE, Skills.LARAVEL, Skills.TAILWIND],
        },
      ],
    },
    {
      start: "Aug 2021",
      end: "Jun 2022",
      title: "Lead (President)",
      organisation: "gdsc",
      organisationLink:
        "https://gdsc.community.dev/national-university-of-singapore/",
      description: "A tech-for-good student club supported by Google Developers",
      points: [
        "I led a club of 74 students at NUS. We started three projects for local non-profits.",
        "I also ran programming workshops and a student hackathon.",
      ],
      stacks: [],
    },
    {
      start: "Sep 2020",
      end: "Nov 2021",
      title: "Software Engineer",
      organisation: "gdsc",
      organisationLink:
        "https://gdsc.community.dev/national-university-of-singapore/",
      description: "Building apps for non-profits in Singapore",
      points: [
        "Six of us spent a year on a web app for CampusImpact. Teachers could send out a questionnaire and see how their students responded.",
      ],
      stacks: [
        {
          title: "Tech Stack",
          skills: [
            Skills.REACT,
            Skills.NODE_JS,
            Skills.EXPRESS,
            Skills.POSTGRES,
            Skills.DOCKER,
            Skills.MATERIAL_UI,
          ],
        },
      ],
    },
  ],
};

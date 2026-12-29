export type Link = [label: string, url: string];
export type Job = { from: string; to: string; role: string; at: string; url: string; about: string; did: string[]; tools: string[] };
export type Work = { name: string; line: string; about: string; tools: string[]; links: Link[] };

export const ME = {
  name: "Joel Wong",
  role: "Frontend Engineer at TikTok",
  about: [
    "My first app was Wadio. It counted down the days to the end of National Service. I spent four months on it and it’s had over 10,000 downloads.",
    "These days I work on TikTok Shop in Singapore. I like figuring out why a page takes so long to load.",
    "Outside work I play the drums and dance hip-hop.",
  ],
  github: "https://github.com/joelwongjy",
  youtube: "https://youtube.com/joelwongjy",
  resume: "https://drive.google.com/file/d/1Br9VwspQIDhsu8iRKalhVOo68yk4uuEn/view?usp=share_link",
};

export const JOBS: Record<string, Job> = {
  tiktok: { from: "Jul 2024", to: "Present", role: "Frontend Engineer", at: "TikTok", url: "https://www.tiktok.com/about?lang=en", about: "Short-form video and social commerce", did: ["I work on the frontend of TikTok Shop."], tools: ["React"] },
  kisi: { from: "Dec 2023", to: "Mar 2024", role: "Full Stack Developer", at: "Kisi", url: "https://www.getkisi.com/", about: "Cloud-based access control", did: ["I connected Kisi’s door locks to other apps through their APIs."], tools: ["React", "React Query", "Firebase"] },
  propel: { from: "Aug 2022", to: "Dec 2023", role: "Software Engineer Intern", at: "Propel", url: "https://www.propelsoftware.com/", about: "Product lifecycle management (PLM) software", did: ["I worked on Propel’s product information platform in Salesforce, using Lightning Web Components and Apex.", "I moved views from React and Redux to Lightning and sped up page loads by waiting to render components until they were needed."], tools: ["Salesforce", "React", "Redux"] },
  shopee: { from: "May 2022", to: "Aug 2022", role: "Software Engineer Intern", at: "Shopee", url: "https://shopee.sg/", about: "Southeast Asia’s largest e-commerce platform", did: ["I worked on Shopee’s product pages for the web as part of the Orders team.", "I also helped split the web app into micro-frontends."], tools: ["React", "Redux", "Sass"] },
  lead: { from: "Aug 2021", to: "Jun 2022", role: "Lead (President)", at: "GDSC NUS", url: "https://gdsc.community.dev/national-university-of-singapore/", about: "A tech-for-good student club supported by Google Developers", did: ["I led a club of 74 students at NUS. We started three projects for local non-profits.", "I also ran programming workshops and a student hackathon."], tools: [] },
  nus: { from: "Aug 2021", to: "May 2022", role: "Teaching Assistant", at: "NUS", url: "http://www.nus.edu.sg/", about: "Java tutorials for CS2030S and CS2030", did: ["I taught Java in CS2030S and CS2030 and made the NUS Honour List of Tutors."], tools: ["Java"] },
  gdsc: { from: "Sep 2020", to: "Nov 2021", role: "Software Engineer", at: "GDSC NUS", url: "https://gdsc.community.dev/national-university-of-singapore/", about: "Building apps for non-profits in Singapore", did: ["Six of us spent a year on a web app for CampusImpact. Teachers could send out a questionnaire and see how their students responded."], tools: ["React", "Node.js", "Express", "PostgreSQL", "Docker", "Material-UI"] },
  bantu: { from: "May 2021", to: "Sep 2021", role: "Frontend Engineer Intern", at: "Bantu", url: "https://bantu.life/", about: "Volunteer management for social enterprises", did: ["I redesigned and rebuilt bantu.life, a site for managing volunteers, on my own in a month."], tools: ["React", "Vue", "Laravel", "Tailwind"] },
};
export const ORDER = ["tiktok", "kisi", "propel", "shopee", "lead", "nus", "gdsc", "bantu"];

export const WORKS: Work[] = [
  { name: "PeerPrep", line: "Mock interviews in a shared code editor", about: "For CS3219 at NUS, we built a mock interview app. PeerPrep pairs you with another student so you can work on a LeetCode question in the same editor.", tools: ["React", "React Query", "Chakra UI", "CodeMirror", "Node.js", "Express", "MongoDB", "Socket.IO", "Prisma", "Docker", "AWS"], links: [["Source code", "https://github.com/CS3219-AY2324S1/ay2324s1-course-assessment-g03"]] },
  { name: "Wadio", line: "iOS countdown to the end of National Service", about: "My first app. Put in your ORD date and it tells you how many days of National Service you have left.", tools: ["Swift"], links: [["App Store", "https://apps.apple.com/sg/app/wadio-an-ord-countdown-app/id1509665634"], ["Source code", "https://github.com/joelwongjy/wadio"]] },
  { name: "OpenJio", line: "Open invites for supper orders", about: "I built OpenJio for NUS Orbital. Whoever’s ordering supper opens a group order and everyone else adds their food.", tools: ["React", "Node.js", "PostgreSQL", "Express", "TypeScript", "Tailwind"], links: [["Open the app", "https://openjio.netlify.app"], ["Source code", "https://github.com/joelwongjy/openjio"]] },
  { name: "YouTube Channel", line: "Vlogs about NUS and after", about: "I filmed student life at NUS, including “Day in the Life of the Laziest Students in NUS”. The channel has over 5,100 subscribers.", tools: ["Final Cut Pro"], links: [["Watch on YouTube", "https://youtube.com/joelwongjy"]] },
];

export const SKILLS: [string, string[]][] = [
  ["Frontend", ["React", "Vue", "Next.js", "Redux", "React Query", "Swift", "Sass", "Tailwind", "Chakra UI"]],
  ["Backend", ["Node.js", "Express", "PostgreSQL", "Socket.IO", "Firebase", "AWS", "Docker"]],
  ["Languages", ["TypeScript", "JavaScript", "Java", "Python", "C", "Git"]],
  ["Creative", ["Figma", "Final Cut Pro"]],
];

export const STOPS: Record<string, { sign: string; name: string }> = {
  about: { sign: "J. Wong", name: "About Joel" },
  propel: { sign: "Pattern & Parts", name: "Propel" },
  projects: { sign: "Picture House", name: "Projects" },
  school: { sign: "Night School", name: "Teaching and clubs" },
  resume: { sign: "Post Office", name: "Résumé" },
  tiktok: { sign: "General Store", name: "TikTok" },
  skills: { sign: "The Arcade", name: "Skills" },
  kisi: { sign: "Locksmith", name: "Kisi" },
  shopee: { sign: "Parcel Office", name: "Shopee" },
  castle: { sign: "Larkmere Castle", name: "Links" },
  peerprep: { sign: "Comet Line", name: "PeerPrep" },
  openjio: { sign: "Meridian Terrace", name: "OpenJio" },
  youtube: { sign: "Wide Lens Theater", name: "YouTube" },
  wadio: { sign: "Starlight Dome", name: "Wadio" },
};
export const ROUND = ["about", "propel", "projects", "school", "resume", "shopee", "kisi", "skills", "tiktok"];
export const LATER = ["peerprep", "openjio", "youtube", "wadio"];

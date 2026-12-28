import type { ProjectCaseStudy } from "@/types/project.types";

/**
 * Drafts for project fields that are still empty in the database, keyed by project id.
 * A value saved in admin always wins. Once `npm run migrate:projects -- --write` has run,
 * this file can be deleted.
 *
 * Every sentence comes from the project descriptions, the resume or the public repos.
 * TODO(kinesh) marks a gap. Gaps are left out of the page.
 */
export const caseStudyDrafts: Record<string, ProjectCaseStudy> = {
  "694e115852a347bffc4bcb9c": {
    slug: "immarsify",
    featured: true,
    order: 1,
    kind: "client",
    // TODO(kinesh): which years did you work on Immarsify?
    summary:
      "Immarsify lets people see a flat that is not built yet, or a sofa they have not bought, in their own space through AR on their phone.",
    role: "I coordinated the frontend, backend, DevOps and testing work, and built access control, Razorpay payments and analytics for the product.",
    problem:
      "Property and furniture buyers are asked to commit to things they have only seen in a brochure. The brands selling to them need to know what those buyers looked at.",
    decisions: [
      "Role-based access control decides what each kind of user can see and change.",
      "MongoDB aggregations turn activity into the figures on the analytics dashboard.",
      "Razorpay handles both subscriptions and single orders.",
    ],
    // TODO(kinesh): one confirmed result. The saved description stops at "achieving up to 20".
  },
  "6ac62768b691f8aa1a942ef5": {
    slug: "eventflow",
    featured: true,
    order: 2,
    kind: "original",
    year: 2026,
    summary:
      "EventFlow is the backend of a ticketing service: organisers publish events, visitors buy tickets, and the emails take care of themselves.",
    role: "I designed the services, the Kafka events that connect them and the PostgreSQL data model.",
    problem:
      "Selling one ticket involves accounts, event capacity and email. The sale should not have to wait for the email.",
    decisions: [
      "An API gateway is the single entrance. It passes requests to the auth, events and tickets services over HTTP.",
      "Buying or cancelling a ticket publishes a Kafka event. The notifications service picks it up and sends the email separately.",
      "Each sale is checked against the tickets already confirmed for that event.",
      "Only the organiser of an event can check in its tickets.",
    ],
    result:
      "The whole system runs on one machine with Docker Compose, including Kafka, PostgreSQL and a test mailbox.",
  },
  "68988665fd6f591b47c19e62": {
    slug: "ai-pdf-chatbot",
    featured: true,
    order: 3,
    kind: "original",
    year: 2025,
    summary:
      "Upload a PDF, ask it a question, and get an answer that names the page it came from.",
    role: "I built the retrieval pipeline and the chat, which sits beside a preview of the PDF.",
    problem:
      "Finding one fact in a long PDF is slow, and a general chatbot may answer without having read it.",
    decisions: [
      "LlamaParse extracts the text page by page, so every piece keeps its page number.",
      "Text is split at the end of sentences into pieces of about 200 words, embedded with OpenAI and stored in Weaviate.",
      "Each question fetches the four closest pieces, and only from that PDF.",
      "The model may answer only from those pieces, and must list the pages it used.",
    ],
    // TODO(kinesh): a result, for example the longest PDF you tested or how often the page was right.
  },
  "6832e6a7c31f2f440e884ac1": {
    slug: "ai-interview-analysis",
    featured: true,
    order: 4,
    // TODO(kinesh): was this client work or your own project, and in which year?
    summary:
      "A recruitment platform that studies facial expression, tone of voice and spoken answers in an interview, then writes a report for the recruiter.",
    role: "I built the web app, and the Express and Flask services behind its interviews, sign-in and AI models.",
    problem:
      "Recruiters have to review every interview by hand before they can compare candidates.",
    decisions: [
      "Express serves the app, while a separate Flask service runs the Python models.",
      "Facial expression and speech emotion are analysed by separate models.",
      "Each answer is transcribed and compared with the expected response.",
    ],
    // TODO(kinesh): a result, for example how many interviews it has processed.
  },
  "6a75e6eba0b0b14253efa064": {
    slug: "project-management",
    order: 5,
    kind: "original",
    year: 2026,
    summary:
      "Workspaces, projects and tasks for teams, with statuses, priorities, assignees and due dates.",
    role: "I built the React and TypeScript interface, and the Express and Prisma API on a Neon PostgreSQL database.",
    problem:
      "People who work with several teams need each team's projects and tasks kept apart.",
    decisions: [
      "Every project belongs to a workspace, so each team has its own space.",
      "Clerk handles sign-in and who can enter a workspace.",
    ],
  },
  "682624a203c95c32ea6900f0": {
    slug: "portfolio",
    order: 6,
    kind: "original",
    year: 2025,
    summary:
      "The site you are reading, with a private admin area for its projects, skills and messages.",
    role: "I designed and built it with Next.js and MongoDB.",
    decisions: [
      "Content is edited in the admin area, so updating the site needs no new code.",
      "Pages are rendered on the server and stay readable without JavaScript.",
    ],
  },
  "6952921170a5eed06ab5f37f": {
    slug: "nike-storefront",
    order: 7,
    kind: "practice",
    year: 2025,
    summary:
      "A Nike-style shop with product variants, filters and a cart that follows you when you sign in.",
    role: "I built it to practise Next.js, TypeScript, Drizzle and PostgreSQL on a realistic shop.",
    decisions: [
      "Product pages are rendered on the server.",
      "A guest's cart is merged into their account when they sign in.",
      "Zustand keeps the cart in step across the whole site.",
    ],
  },
  "68174a261fd4825b8f125457": {
    slug: "discord-clone",
    order: 8,
    kind: "practice",
    year: 2025,
    summary:
      "A Discord clone with servers, channels, live chat, and voice and video calls.",
    role: "I built it to learn real-time features with Socket.io and LiveKit.",
    decisions: [
      "Socket.io carries chat messages, and LiveKit carries voice and video.",
      "Clerk manages accounts, and Prisma with PostgreSQL stores servers and messages.",
    ],
  },
  "696a0720c93a1efaafff7471": {
    slug: "mojito-landing-page",
    order: 9,
    kind: "practice",
    year: 2026,
    summary: "An animated cocktail bar landing page.",
    role: "I built it to learn GSAP with React: scroll-driven motion, split text and masking.",
  },
};

/** Clearer names for titles still saved in their old form. Editing a title in admin replaces these. */
export const titleDrafts: Record<string, string> = {
  "EventFlow Microservices Event Management System": "EventFlow",
  "AI pdf chatbot RAG": "AI PDF Chatbot",
  "AI-Powered Interview Analysis System": "AI-Powered Interview Analysis",
  "Project Management System": "Project management app",
  "Personal Portfolio using Nextjs": "This portfolio",
  "Nike Ecommerce Nextjs Drizzle": "Nike storefront",
  "Discord Clone": "Discord clone",
  "React GSAP Mojito Landing Page": "Mojito landing page",
};

/**
 * Saved thumbnails that must not appear in public, by Cloudinary id.
 * EventFlow has a stock placeholder (its page draws a diagram instead),
 * Immarsify shows a private dashboard (replaced with its public website), and
 * this portfolio shows its old design.
 */
export const replacedThumbnails: Record<string, string | null> = {
  "projects/thumbnails/a4h8eqg7jsogxxjrlcwg": null,
  "projects/thumbnails/bkiovtk2kjvfxjugffj2": "/projects/immarsify.webp",
  "projects/thumbnails/iacrnpwcj6mpzqqm6ke4": "/projects/portfolio.webp",
};

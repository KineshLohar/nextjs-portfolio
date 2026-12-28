import type { SkillRaw } from "@/models/SkillModel";

export type PopulatedProjectSkill = {
  _id: string;
  skill: SkillRaw["skill"];
  logo: {
    public_id: string;
    url: string;
  } | null;
};

export type ProjectKind = "client" | "original" | "practice";

/** Optional details behind a project's own page. */
export type ProjectCaseStudy = {
  slug?: string;
  featured?: boolean;
  order?: number;
  kind?: ProjectKind;
  year?: number;
  /** One sentence on what the project does. */
  summary?: string;
  /** One sentence on what Kinesh did. */
  role?: string;
  problem?: string;
  decisions?: string[];
  result?: string;
};

export type ProjectType = ProjectCaseStudy & {
  _id: string;
  slug: string;
  /** The picture to show in public. Null when there is none worth showing. */
  image: string | null;

  title: string;
  description: string;

  demoLink?: string | null;
  repoLink?: string | null;

  thumbnail: {
    id: string;
    url: string;
  };

  images: {
    public_id: string;
    url: string;
    caption: string;
  }[];

  techs: PopulatedProjectSkill[];
};
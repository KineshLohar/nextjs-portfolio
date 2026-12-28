import type { Metadata } from "next";

import { About } from "@/components/site/home/about";
import { Contact } from "@/components/site/home/contact";
import { Experience } from "@/components/site/home/experience";
import { Hero } from "@/components/site/home/hero";
import { Projects } from "@/components/site/home/projects";
import { Skills } from "@/components/site/home/skills";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Projects />
      <Skills />
      <Experience />
      <Contact />
    </>
  );
}

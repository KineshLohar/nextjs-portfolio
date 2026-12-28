import type { Metadata } from "next";

import { About } from "@/components/site/home/about";
import { Contact } from "@/components/site/home/contact";
import { Experience } from "@/components/site/home/experience";
import { Hero } from "@/components/site/home/hero";
import { Projects } from "@/components/site/home/projects";
import { Skills } from "@/components/site/home/skills";
import { HeroStill } from "@/components/site/scene-still";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** One scene for the whole page. The director reads the texts marked with data-beat, and moves the scene to match. */
export default function Home() {
  return (
    <div className="story">
      <Hero />
      <HeroStill className="story-still" />
      <div data-scene="story" aria-hidden="true" className="story-scene" />
      <div className="story-texts">
        <About />
        <Projects />
        <Skills />
        <Experience />
        <Contact />
      </div>
    </div>
  );
}

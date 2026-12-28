import type { Metadata } from "next";

import { Gallery } from "@/components/site/home/gallery";
import { LivingRoom } from "@/components/site/home/living-room";
import { PlantRoom } from "@/components/site/home/plant-room";
import { Staircase } from "@/components/site/home/staircase";
import { StreetDoor } from "@/components/site/home/street-door";
import { Terrace } from "@/components/site/home/terrace";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <Terrace />
      <LivingRoom />
      <Gallery />
      <PlantRoom />
      <Staircase />
      <StreetDoor />
    </>
  );
}

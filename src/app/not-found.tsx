import type { Metadata } from "next";

import { PageNotFound } from "@/components/site/missing-page";
import MainLayout from "./(main)/layout";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <MainLayout>
      <PageNotFound />
    </MainLayout>
  );
}

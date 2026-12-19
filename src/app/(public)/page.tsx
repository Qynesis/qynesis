import React from "react";
import Banner from "./home/_components/banner";
import AboutSection from "./home/_components/about";
import InfiniteMarqueeBlinds from "@/components/reuseable/InfiniteMarqueeBlinds";
import GallerySection from "./home/_components/GallerySection";
import ServicesSection from "./home/_components/ServicesSection";
// Temporarily hidden — keep for later
// import AiDesignSection from "./home/_components/AiDesignSection";
import QStage from "./home/_components/QStage";
import TeamSection from "./home/_components/TeamSection";
import { getHomeContent, getServices } from "@/lib/cms/content";

// Static page, re-rendered when content is saved in the admin panel; the hourly
// refresh is only a safety net
export const revalidate = 3600;

export default async function HomePage() {
  const [{ homeProjects, storyCards, aiCards, companyMarks }, services] = await Promise.all([
    getHomeContent(),
    getServices(),
  ]);

  return (
    <div className="w-full min-h-screen bg-transparent text-white">
      {/* 3D brand Q stays centred behind the opening sections */}
      <QStage>
        <Banner />
        <AboutSection />
        <ServicesSection services={services} />
        <InfiniteMarqueeBlinds stories={storyCards} companies={companyMarks} />
      </QStage>
      <GallerySection projects={homeProjects} aiModels={aiCards} />
      {/* <TeamSection /> */}
      {/* Temporarily hidden — keep for later */}
      {/* <AiDesignSection /> */}
    </div>
  );
}

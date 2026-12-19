import React from "react";
import PublicNavbar from "@/components/layout/PublicNavbar";
import PublicFooter from "@/components/layout/PublicFooter";
import ContactModalsProvider from "@/components/contact/ContactModals";
import { ServiceOptionsProvider } from "@/components/contact/ServiceOptions";
import { getServiceNames } from "@/lib/cms/content";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <ServiceOptionsProvider services={await getServiceNames()}>
    <ContactModalsProvider>
      <div className="relative z-10 flex flex-col min-h-screen overflow-x-clip">
        <PublicNavbar />
        <main className="relative z-10 flex-1 overflow-x-clip">
          {children}
        </main>
        <PublicFooter />
      </div>
    </ContactModalsProvider>
    </ServiceOptionsProvider>
  );
}

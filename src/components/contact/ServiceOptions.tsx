"use client";

import { createContext, useContext, type ReactNode } from "react";

import { OTHER_SERVICE } from "@/data/contactOptions";

const ServiceOptionsContext = createContext<string[]>([OTHER_SERVICE]);

/** Hands the services from the admin panel to every inquiry form on the page. */
export function ServiceOptionsProvider({ services, children }: { services: string[]; children: ReactNode }) {
  return (
    <ServiceOptionsContext.Provider value={[...services, OTHER_SERVICE]}>{children}</ServiceOptionsContext.Provider>
  );
}

export const useServiceOptions = () => useContext(ServiceOptionsContext);

import React from "react";
import { HeroUIProvider } from "@heroui/system";

interface HeroProviderProps {
  children: React.ReactNode;
}

const HeroProvider: React.FC<HeroProviderProps> = ({ children }) => {
  return (
    <>
      <HeroUIProvider>{children}</HeroUIProvider>
    </>
  );
};

export default HeroProvider;

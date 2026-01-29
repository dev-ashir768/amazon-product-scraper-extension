import React from "react";
import HeroProvider from "./HeroProvider";
import QueryProvider from "./QueryProvider";

interface ProvidersProps {
  children: React.ReactNode;
}

const Providers: React.FC<ProvidersProps> = ({ children }) => {
  return (
    <>
      <QueryProvider>
        <HeroProvider>{children}</HeroProvider>
      </QueryProvider>
    </>
  );
};

export default Providers;

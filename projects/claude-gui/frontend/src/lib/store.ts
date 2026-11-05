import React from "react";
import { api, Status } from "./api";

interface StoreState {
  status: Status | null;
  setStatus: (s: Status | null) => void;
}

const StoreContext = React.createContext<StoreState>(null as any);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = React.useState<Status | null>(null);

  React.useEffect(() => {
    api.status().then(setStatus).catch(() => {});
    const id = setInterval(() => {
      api.status().then(setStatus).catch(() => {});
    }, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <StoreContext.Provider value={{ status, setStatus }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStatus() {
  const ctx = React.useContext(StoreContext);
  if (!ctx) throw new Error("useStatus must be used within StoreProvider");
  return [ctx.status, ctx.setStatus] as const;
}

export function useApi() {
  return api;
}
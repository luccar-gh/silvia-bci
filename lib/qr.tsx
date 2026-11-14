"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * The live address and QR codes, rendered on the server (app/page.tsx) and handed to
 * the client sections that show them. `site` opens the page, `join` the early-access form.
 */
export type Qr = { host: string; site: ReactNode; join: ReactNode };

const QrContext = createContext<Qr | null>(null);

export const QrProvider = ({ value, children }: { value: Qr; children: ReactNode }) => (
  <QrContext.Provider value={value}>{children}</QrContext.Provider>
);

export const useQr = () => useContext(QrContext);

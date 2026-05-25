import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agent Core Life Coach",
  description: "Private daily execution coach powered by Agent Core."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

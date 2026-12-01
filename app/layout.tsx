import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Furniture Sourcing MCP",
  description:
    "A demo remote MCP server that lets Claude or ChatGPT search a furniture catalog, shortlist pieces for a room brief and track project budgets.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

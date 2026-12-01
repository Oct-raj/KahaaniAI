import type { Metadata } from "next";
import type { ReactNode } from "react";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "KahaaniAI — interactive stories",
  description: "Discover AI characters, chat in English, Hindi and Hinglish, and watch the story change with every choice.",
};

const themeScript = `try{var s=JSON.parse(localStorage.getItem("kahaani-ai-v1")||"null");document.documentElement.dataset.theme=(s&&s.profile&&s.profile.theme)||"dark";}catch(e){document.documentElement.dataset.theme="dark";}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="shell">
          <Nav />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}

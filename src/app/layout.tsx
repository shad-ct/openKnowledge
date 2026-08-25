import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Knowledge Library — Discover Scholarly Works & Classics",
  description: "A premium discovery engine for scientific papers, preprints, and classic literature. Access free full-text copies, explore citation networks, and read AI-powered summaries.",
  keywords: ["Scholarly search", "Open access tracker", "AI paper summaries", "Project Gutenberg", "OpenAlex", "ArXiv preprints"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white">
        {/* Navigation Bar */}
        <header className="sticky top-0 z-40 border-b border-slate-900 bg-slate-950/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 text-white font-bold text-lg shadow-lg shadow-indigo-500/20">
                  K
                </div>
                <span className="font-semibold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                  Knowledge Library
                </span>
              </Link>
              <nav className="hidden md:flex items-center gap-6">
                <Link
                  href="/"
                  className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
                >
                  Discover
                </Link>
                <Link
                  href="/library"
                  className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
                >
                  My Library
                </Link>
              </nav>
            </div>
            
            <div className="flex items-center gap-4">
              <Link
                href="/library"
                className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-4 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:bg-slate-800 transition-all hover:text-white shadow-inner"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                </span>
                Demo Account
              </Link>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-grow flex flex-col">
          {children}
        </main>

        {/* Global Footer */}
        <footer className="border-t border-slate-900 bg-slate-950 py-8">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <p className="text-xs text-slate-600">
              &copy; {new Date().getFullYear()} Knowledge Library. Powered by OpenAlex, Unpaywall, arXiv, Crossref, and Project Gutenberg.
            </p>
            <p className="mt-1 text-[10px] text-slate-700">
              AI summaries are generated dynamically and labeled accordingly. Ensure legal compliance before redistribution.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

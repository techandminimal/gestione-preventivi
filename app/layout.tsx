import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { QueryProvider } from "@/lib/query/provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tech&Minimal — Gestione Preventivi",
  description: "Piattaforma di gestione preventivi, clienti e fatturato",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="it"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--bg-base)] text-[var(--text-primary)] relative overflow-x-clip">
        {/* Ambient fintech dark glassmorphism background */}
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
        >
          {/* Radial glow top-left (blue) */}
          <div
            className="absolute -top-36 -left-32 h-[520px] w-[520px] rounded-full opacity-40 blur-[140px]"
            style={{
              background:
                "radial-gradient(circle, var(--glow-blue) 0%, transparent 70%)",
            }}
          />
          {/* Radial glow top-right (purple) */}
          <div
            className="absolute -top-24 right-[-10%] h-[540px] w-[540px] rounded-full opacity-45 blur-[150px]"
            style={{
              background:
                "radial-gradient(circle, var(--glow-purple) 0%, transparent 70%)",
            }}
          />
          {/* Radial glow bottom-center (blue/indigo) */}
          <div
            className="absolute -bottom-44 left-[28%] h-[480px] w-[620px] rounded-full opacity-35 blur-[150px]"
            style={{
              background:
                "radial-gradient(circle, var(--glow-blue) 0%, var(--glow-purple) 45%, transparent 75%)",
            }}
          />

          {/* Subtle circuit-line geometric overlay */}
          <svg
            className="absolute inset-0 h-full w-full opacity-[0.05]"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id="fintech-circuit"
                width="320"
                height="320"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 64 H96 L128 96 H224 M256 0 V80 L288 112 V240 M48 320 V224 L80 192 H176 L208 224 V320 M160 0 V48 L192 80"
                  fill="none"
                  stroke="#93B4FF"
                  strokeWidth="1"
                />
                <circle cx="96" cy="64" r="2.5" fill="#93B4FF" />
                <circle cx="224" cy="96" r="2.5" fill="#93B4FF" />
                <circle cx="288" cy="240" r="2.5" fill="#93B4FF" />
                <circle cx="80" cy="192" r="2.5" fill="#93B4FF" />
                <circle cx="192" cy="80" r="2.5" fill="#93B4FF" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#fintech-circuit)" />
          </svg>
        </div>

        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}

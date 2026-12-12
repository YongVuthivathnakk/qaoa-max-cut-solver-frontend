import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "QAOA Max-Cut Solver",
  description: "Interactive QAOA vs classical Max-Cut comparison",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-[var(--font-poppins)]">
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border bg-background/95 backdrop-blur">
          <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>QAOA Max-Cut Solver — quantum approximate optimization on graphs</span>
            <span className="flex items-center gap-3">
              <span>COBYLA · Qiskit Aer · PennyLane · NumPy · FastAPI</span>
              <span className="opacity-40">|</span>
              <span>CADT Year 4 Quantum Computing Project</span>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}

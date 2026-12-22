import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
export const metadata:Metadata={title:"Orizon Finance",description:"Gestão financeira pessoal"};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="pt-BR">
    <body>
      <Script id="theme-preference" strategy="beforeInteractive">
        {`try { const saved = localStorage.getItem("orizon-finance-theme"); if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved; } catch {}`}
      </Script>
      {children}
    </body>
  </html>;
}

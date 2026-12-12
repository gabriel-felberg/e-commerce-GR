import type { Metadata } from "next";
import { ToastProvider } from "../components/toast-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "GR Açaí | Sabor que une e acolhe",
  description:
    "Monte seu copo de açaí geladinho com seus adicionais favoritos. GR Açaí: sabor que une e acolhe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

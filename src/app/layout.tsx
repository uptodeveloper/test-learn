import ModalProvider from "@/components/modal/modal-provider";
import "./globals.css";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="">
        {children}
        <ModalProvider />
      </body>
    </html>
  );
}

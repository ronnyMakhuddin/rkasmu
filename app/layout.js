import "./globals.css";

export const metadata = {
  title: "RKAS SMK Mambaul Ulum",
  description: "Aplikasi perencanaan, penatausahaan, SPJ, aset, dan pelaporan Dana BOSP/BPOPP SMK Mambaul Ulum",
  icons: { icon: "/api/logo" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}

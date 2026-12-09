import { AccountProvider } from "@/components/account/account-provider";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FavoritesProvider } from "@/components/favorites/favorites-provider";
import "@/styles/globals.css";

const deploymentDomain =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.SITE_URL ||
      (deploymentDomain
        ? `https://${deploymentDomain}`
        : "http://localhost:3000"),
  ),
  title: {
    default: "XưởngPhim · Một bộ phim, một thế giới",
    template: "%s · XưởngPhim",
  },
  description:
    "XưởngPhim — khám phá phim, tìm kiếm và lưu những bộ phim bạn yêu thích.",
  applicationName: "XưởngPhim",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>
        <a className="skip-link" href="#main">
          Đến nội dung chính
        </a>
        <AccountProvider><FavoritesProvider>
          <Suspense fallback={<header className="bar">XưởngPhim</header>}>
            <Header />
          </Suspense>
          {process.env.MOVIE_DEMO_MODE === "true" && (
            <div className="demo-notice">Chế độ xem thử · Nội dung mẫu</div>
          )}
          <main id="main" className="shell" tabIndex={-1}>
            {children}
          </main>
          <Footer />
        </FavoritesProvider></AccountProvider>
      </body>
    </html>
  );
}

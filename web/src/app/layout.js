import "./globals.css";

export const metadata = {
  title: "Crochet by Chandu | Little things, made with love",
  description:
    "Handmade crochet hair accessories, keepsakes, baby knits, and custom creations by Crochet by Chandu.",
  icons: {
    icon: "/images/crochet-by-chandu-logo.jpg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "./style.css";
export const metadata = {
  title: "Élan Dining | Paris",
  description:
    "Discover a contemporary French dinner menu in the heart of Saint-Germain. A restaurant concept by WALI.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

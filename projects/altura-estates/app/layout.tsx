import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "./style.css";
export const metadata = {
  title: "Altura Estates | Mediterranean Homes",
  description:
    "Explore villas, penthouses and country homes across Marbella, Ibiza and Mallorca. A portfolio concept by WALI.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

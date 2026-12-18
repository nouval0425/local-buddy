import "@fontsource-variable/mulish";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@fontsource/spline-sans-mono/500.css";
import "material-symbols/outlined.css";
import "./globals.css";
import { Navigation } from "./navigation";
export const metadata = { title: "Local-Buddy | Central Java" };
export const viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body antialiased">
        <div className="shell">
          <Navigation />
          {children}
        </div>
      </body>
    </html>
  );
}

import "@fontsource-variable/mulish";
import "@fontsource-variable/playfair-display";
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
      <body className="font-body bg-light-surface text-light-on-surface antialiased">
        <div className="max-w-[390px] mx-auto pb-dock-clearance">
          <Navigation />
          {children}
        </div>
      </body>
    </html>
  );
}

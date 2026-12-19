import { lazy, Suspense, type ReactNode } from "react";
import { Route, Routes } from "react-router";
import { LoginPage } from "../features/account/LoginPage";
import { SignUpPage } from "../features/account/SignUpPage";
import { DashboardPage } from "../features/analytics/DashboardPage";
import { RecoveryPage } from "../features/batch/RecoveryPage";
import { RecyclingPage } from "../features/match/RecyclingPage";
import { VisionModelPage } from "../features/classification/VisionModelPage";
import { ReportPage } from "../features/incident/ReportPage";
import { WasteReportsProvider } from "../features/incident/WasteReportsContext";
import { SiteLayout } from "../layout/SiteLayout";
import { AboutPage } from "../pages/about/AboutPage";
import { ContactPage } from "../pages/contact/ContactPage";
import { HomePage } from "../pages/home/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { SectionPage } from "../pages/SectionPage";
import { SyncPlusPage } from "../pages/sync-plus/SyncPlusPage";
import { allNavLinks, MAP_PATH, syncPlusPage } from "./navigation";

// The map pulls in MapLibre (about 1 MB), so it loads only when someone opens it.
const MapPage = lazy(() => import("../features/map/MapPage").then((module) => ({ default: module.MapPage })));

/** Sections that have their own page. Every other navigation link shows the "coming soon" section page. */
const builtPages: Record<string, ReactNode> = {
  "/dashboard": <DashboardPage />,
  "/vision-model": <VisionModelPage />,
  "/report": <ReportPage />,
  "/recovery": <RecoveryPage />,
  "/recycling": <RecyclingPage />,
  "/about": <AboutPage />,
  "/contact": <ContactPage />,
  [MAP_PATH]: (
    <Suspense fallback={<p className="px-4 py-24 text-center text-ink-muted">Loading the map…</p>}>
      <MapPage />
    </Suspense>
  ),
};

export function AppRoutes() {
  return (
    // Waste reports live for the browser session and are shared by the Report page and the map.
    <WasteReportsProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignUpPage />} />
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          {allNavLinks.map((link) => (
            <Route key={link.path} path={link.path} element={builtPages[link.path] ?? <SectionPage section={link} />} />
          ))}
          <Route path={syncPlusPage.path} element={<SyncPlusPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </WasteReportsProvider>
  );
}

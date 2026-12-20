import { lazy, Suspense, type ReactNode } from "react";
import { Route, Routes } from "react-router";
import { LoginPage, RESET_PASSWORD_PATH } from "../features/account/LoginPage";
import { RequireSignIn } from "../features/account/RequireSignIn";
import { ResetPasswordPage } from "../features/account/ResetPasswordPage";
import { SignUpPage } from "../features/account/SignUpPage";
import { DashboardPage } from "../features/analytics/DashboardPage";
import { RecoveryPage } from "../features/batch/RecoveryPage";
import { RecyclingPage } from "../features/match/RecyclingPage";
import { VisionModelPage } from "../features/classification/VisionModelPage";
import { ReportDetailPage } from "../features/incident/ReportDetailPage";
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
// The 3D twin pulls in three.js, so it also loads only when someone opens it.
const TwinSection = lazy(() => import("../features/twin/TwinSection").then((module) => ({ default: module.TwinSection })));

/** Sections that have their own page. Every other navigation link shows the "coming soon" section page. */
const builtPages: Record<string, ReactNode> = {
  // Reports are private, so these pages ask for sign-in first. The backend refuses them without a session anyway.
  "/dashboard": (
    <RequireSignIn>
      <DashboardPage />
    </RequireSignIn>
  ),
  "/vision-model": <VisionModelPage />,
  "/report": (
    <RequireSignIn>
      <ReportPage />
    </RequireSignIn>
  ),
  "/recovery": <RecoveryPage />,
  "/recycling": <RecyclingPage />,
  "/about": <AboutPage />,
  "/contact": <ContactPage />,
  "/twin": (
    <Suspense fallback={<p className="px-4 py-24 text-center text-ink-muted">Loading the 3D view…</p>}>
      <TwinSection />
    </Suspense>
  ),
  [MAP_PATH]: (
    <Suspense fallback={<p className="px-4 py-24 text-center text-ink-muted">Loading the map…</p>}>
      <MapPage />
    </Suspense>
  ),
};

/** Built pages that aren't in the navigation still need a route, since other pages link to them (such as /report). */
const pagesOutsideNav = Object.keys(builtPages).filter((path) => !allNavLinks.some((link) => link.path === path));

export function AppRoutes() {
  return (
    // The signed-in user's waste reports, shared by the Report page and the map.
    <WasteReportsProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignUpPage />} />
        <Route path={RESET_PASSWORD_PATH.slice(1)} element={<ResetPasswordPage />} />
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          {allNavLinks.map((link) => (
            <Route key={link.path} path={link.path} element={builtPages[link.path] ?? <SectionPage section={link} />} />
          ))}
          {pagesOutsideNav.map((path) => (
            <Route key={path} path={path} element={builtPages[path]} />
          ))}
          <Route path={syncPlusPage.path} element={<SyncPlusPage />} />
          <Route
            path="reports/:incidentId"
            element={
              <RequireSignIn>
                <ReportDetailPage />
              </RequireSignIn>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </WasteReportsProvider>
  );
}

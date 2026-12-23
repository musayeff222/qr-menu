import { useState, useEffect, lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useParams, useSearchParams } from "react-router-dom";
import { I18nBundleContext } from "./i18n/bundleContext";
import { UI_TRANSLATIONS } from "./i18n/uiBuiltIn";
import { DEMO_QR_PUBLIC_SLUG } from "./demoMenuSlug";

const RestaurantLoginPage = lazy(() => import("./RestaurantPanel").then(m => ({ default: m.RestaurantLoginPage })));
const RestaurantPanel = lazy(() => import("./RestaurantPanel").then(m => ({ default: m.RestaurantPanel })));
const AdminLoginPage = lazy(() => import("./admin/AdminLoginPage"));
const RestaurantOnboarding = lazy(() => import("./RestaurantOnboarding"));
const LandingPage = lazy(() => import("./landing/LandingPage"));
const RegisterPage = lazy(() => import("./auth/RegisterPage"));
const CustomerMenuView = lazy(() => import("./CustomerMenuView"));
const DemoQrMenuPage = lazy(() => import("./demo/DemoQrMenuPage"));
const AdminApp = lazy(() => import("./admin/AdminApp"));

const CustomerMenu = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const preview = searchParams.get("preview") === "true";
  const previewTemplateId = searchParams.get("previewTemplate") ?? "";
  const studioPreview = searchParams.get("studioPreview") === "1";
  if (!slug) return <div className="p-10 text-center text-gray-500">{UI_TRANSLATIONS.az.menu_not_found}</div>;
  return (
    <CustomerMenuView
      key={slug}
      slug={slug}
      preview={preview}
      previewTemplateId={previewTemplateId}
      demoMode={studioPreview}
    />
  );
};

export default function App() {
  const [bundle, setBundle] = useState(UI_TRANSLATIONS);

  useEffect(() => {
    fetch("/api/ui-translations")
      .then((r) => r.json())
      .then((remote: Record<string, Record<string, string>>) => {
        const merged: Record<string, Record<string, string>> = {};
        const locales = new Set([
          ...Object.keys(UI_TRANSLATIONS),
          ...Object.keys(remote),
        ]);
        for (const loc of locales) {
          merged[loc] = {
            ...remote[loc],
            ...(UI_TRANSLATIONS as Record<string, Record<string, string>>)[loc],
          };
        }
        setBundle(merged as typeof UI_TRANSLATIONS);
      })
      .catch(() => {});
  }, []);

  return (
    <I18nBundleContext.Provider value={bundle}>
      <Router>
        <Suspense fallback={<div className="p-10 text-center">{UI_TRANSLATIONS.az.loading}</div>}>
          <Routes>
          <Route path="/" element={document.getElementById("root")?.dataset.site ? <CustomerMenuView slug={document.getElementById("root")!.dataset.site!} preview={false} previewTemplateId="" demoMode={false}/> : <LandingPage/>}/>
          <Route path="/ru" element={<LandingPage/>}/>
          <Route path="/en" element={<LandingPage/>}/>
          <Route path="/tr" element={<LandingPage/>}/>
            <Route path="/admin-login-page" element={<AdminLoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/admin/*" element={<AdminApp />} />
            <Route path="/panel" element={<RestaurantLoginPage />} />
            <Route path="/restaurant/:id/onboarding" element={<RestaurantOnboarding />} />
            <Route path="/restaurant/:id/*" element={<RestaurantPanel />} />
            <Route path="/demo/:demoSlug" element={<DemoQrMenuPage />} />
            <Route path="/demo" element={<Navigate to={`/demo/${DEMO_QR_PUBLIC_SLUG}`} replace />} />
            <Route path="/demoMENU" element={<Navigate to={`/demo/${DEMO_QR_PUBLIC_SLUG}`} replace />} />
            <Route path="/demomenu" element={<Navigate to={`/demo/${DEMO_QR_PUBLIC_SLUG}`} replace />} />
            <Route path="/r/:slug" element={<CustomerMenu />} />
            <Route path="/menu/:slug" element={<CustomerMenu />} />
          </Routes>
        </Suspense>
      </Router>
    </I18nBundleContext.Provider>
  );
}

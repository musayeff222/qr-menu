import { RestaurantShowcase } from "./RestaurantShowcase";
import {copy,locale,home,guides} from "../../siteCopy";
import {SiteDesigner,draftSite} from "../SiteDesigner";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  X,
  Globe,
  LayoutDashboard,
  Menu as MenuIcon,
  MessageSquare,
  Pencil,
  QrCode,
  Smartphone,
  Sparkles,
  Store,
  ChevronDown,
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { MENU_TEMPLATES } from "../menu-templates";
import { DEMO_MENU_PREVIEW_SLUG, DEMO_QR_PUBLIC_SLUG } from "../demoMenuSlug";
import { useI18nBundle } from "../i18n/bundleContext";
import type { LandingCms, LandingCmsCopy, LandingCmsFaqItem } from "../lib/landingCms";
import {
  CMS_COPY_I18N_KEYS,
  DEFAULT_FAQ,
  parseLandingCms,
  sectionEnabled,
} from "../lib/landingCms";
import { BrandMark, BrandWordmark } from "../ui/BrandMark";

function cn(...i: (string | boolean | undefined)[]) {
  return twMerge(clsx(i));
}

function useT(lang: string) {
  const bundle = useI18nBundle();
  return (key: string) => bundle[lang]?.[key] || bundle.en?.[key] || bundle.az?.[key] || key;
}



const FaqRow: React.FC<{ item: LandingCmsFaqItem; defaultOpen?: boolean }> = ({ item, defaultOpen }) => {
  const [open, setOpen] = useState(!!defaultOpen);
  const id = `faq-${item.q.slice(0, 24).replace(/\s+/g, "-")}`;
  return (
    <div className="border-b border-[var(--mg-border)] last:border-b-0">
      <button
        type="button"
        id={id}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-12 w-full items-start justify-between gap-4 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mg-brand-strong)]"
      >
        <span className="text-base font-semibold text-[var(--mg-ink)] sm:text-lg">{item.q}</span>
        <span
          className={cn(
            "mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--mg-border)] text-[var(--mg-muted)] transition",
            open && "rotate-180 border-[var(--mg-brand)] bg-[var(--mg-brand)] text-[var(--mg-ink)]"
          )}
        >
          <ChevronDown size={16} />
        </span>
      </button>
      <div id={`${id}-panel`} role="region" hidden={!open} className={open ? "pb-5" : ""}>
        {open ? <p className="pr-11 text-sm leading-relaxed text-[var(--mg-muted)]">{item.a}</p> : null}
      </div>
    </div>
  );
};

type PlanRow = {
  id: number;
  name: string;
  slug: string;
  price_monthly: string | number;
  max_products: number;
  max_categories: number;
  max_templates: number;
  whatsapp_order_enabled: number | boolean;
  analytics_enabled: number | boolean;
};

export default function LandingPage() {
  const bundle = useI18nBundle();
  const reduced = useReducedMotion();
  const lang=locale(window.location.pathname);
  const labels = {
    az: { demo: "Qeydiyyatsız sına", recommended: "Tövsiyə olunan", analytics: "Statistika", unlimited: "Limitsiz" },
    tr: { demo: "Kayıt olmadan dene", recommended: "Önerilen", analytics: "İstatistikler", unlimited: "Sınırsız" },
    en: { demo: "Try without signing up", recommended: "Recommended", analytics: "Analytics", unlimited: "Unlimited" },
    ru: { demo: "Попробовать без регистрации", recommended: "Рекомендуем", analytics: "Статистика", unlimited: "Без ограничений" },
  }[lang];
  const c=copy[lang];
  const setLang=(l:string)=>window.location.assign(home(l)+location.search+location.hash);
  const [site,setSite]=useState(draftSite);
  const [support,setSupport]=useState("");
  useEffect(()=>{fetch("/api/public/settings").then(r=>r.json()).then(d=>{if(/^[1-9]\d{7,14}$/.test(d.support_whatsapp))setSupport(d.support_whatsapp)}).catch(()=>{})},[]);
  const signup="/register?lang="+lang;
  function saveDraft(v:typeof site){setSite(v);try{sessionStorage.setItem("siteDraft",JSON.stringify(v))}catch{}}
  const [cms, setCms] = useState<LandingCms>(() => parseLandingCms(null));
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [plansError, setPlansError] = useState(false);
  const [plansLoading, setPlansLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);



  useEffect(() => {
    fetch("/api/public/landing-cms")
      .then((r) => r.json())
      .then((data: unknown) => setCms(parseLandingCms(JSON.stringify(data))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/public/analytics/ping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: "/",source:new URLSearchParams(location.search).get("utm_source") }),
    }).catch(() => {});
  }, []);

  const loadPlans = () => {
    setPlansLoading(true);
    setPlansError(false);
    fetch("/api/public/plans")
      .then((r) => r.json())
      .then((rows) => {
        setPlans(Array.isArray(rows) ? rows : []);
        setPlansError(false);
      })
      .catch(() => {
        setPlans([]);
        setPlansError(true);
      })
      .finally(() => setPlansLoading(false));
  };

  useEffect(() => {
    loadPlans();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileNavOpen]);

  const t = useT(lang);
  const tc = (k: keyof LandingCmsCopy) => {
    const raw = cms.copy?.[k];
    if (raw != null && String(raw).trim()) return String(raw).trim();
    const defaults:Record<string,string>={hero_badge:"MenuGo • Web + QR",hero_title:c[0],hero_sub:c[1],cta_primary:c[2],cta_demo:labels.demo,hero_trust:c[11],footer_tagline:c[4]};
    if(defaults[k]) return defaults[k];
    return t(CMS_COPY_I18N_KEYS[k]);
  };
  const sec = (k: Parameters<typeof sectionEnabled>[1]) => sectionEnabled(cms, k);

  useEffect(() => {
    const pickCopy = (key: keyof LandingCmsCopy) => {
      const raw = cms.copy?.[key];
      if (raw != null && String(raw).trim()) return String(raw).trim();
      const ik = CMS_COPY_I18N_KEYS[key];
      return bundle[lang]?.[ik] || bundle.en?.[ik] || bundle.az?.[ik] || "";
    };
    const title = cms.copy?.meta_title || c[0]+" | MenuGo";
    const desc = cms.copy?.meta_description || c[1];
    document.title = title;
    const setMeta = (name: string, content: string, attr: "name" | "property" = "name") => {
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };
    if (desc) {
      setMeta("description", desc);
      setMeta("og:description", desc, "property");
      setMeta("twitter:description", desc);
    }
    setMeta("og:title", title, "property");
    setMeta("twitter:title", title);
    setMeta("og:url","https://menugo.az"+home(lang),"property");
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href","https://menugo.az"+home(lang));
    document.documentElement.setAttribute("lang", lang);
  }, [lang, bundle, cms.copy]);

  const lim = (n: number) => (n < 0 ? labels.unlimited : String(n));
  const brand = tc("brand_name") || "MenuGo";
  const demoLeadUrl = `/demo/${DEMO_QR_PUBLIC_SLUG}`;
  const demoBase = `/r/${DEMO_MENU_PREVIEW_SLUG}?preview=true&studioPreview=1`;
  const showcaseTemplates = MENU_TEMPLATES.slice(0, 6);
  const localizedFaq={
    az:[{q:"Bu sayt yalnız QR kodla açılır?",a:"Xeyr. Restoranınızın linkini sosial şəbəkələrdə paylaşa bilərsiniz. Müştəri linkdən menyuya baxıb sifariş verə bilər."},{q:"Öz domenimi qoşa bilərəm?",a:c[7]},...DEFAULT_FAQ],
    en:[{q:"Do guests need a QR code?",a:"No. Share your site link online so guests can browse and order directly."},{q:"Can I use my own domain?",a:c[7]},{q:"Can I start for free?",a:c[12]}],
    tr:[{q:"QR kod gerekli mi?",a:"Hayır. Site bağlantısını paylaşın, müşteriler doğrudan sipariş verebilir."},{q:"Kendi alan adımı kullanabilir miyim?",a:c[7]},{q:"Ücretsiz başlayabilir miyim?",a:c[12]}],
    ru:[{q:"Обязательно ли сканировать QR-код?",a:"Нет. Гости могут открыть сайт по ссылке и сделать заказ."},{q:"Можно подключить свой домен?",a:c[7]},{q:"Можно начать бесплатно?",a:c[12]}]
  };
  const faq: LandingCmsFaqItem[]=cms.faq?.length && JSON.stringify(cms.faq)!==JSON.stringify(DEFAULT_FAQ)?cms.faq:localizedFaq[lang];
  const verifiedTestimonials = (cms.testimonials || []).filter((r) => r.quote && r.name);
  const popularIx = plans.findIndex(p => p.slug.toLowerCase() === "premium");
  const popularPlanIndex = popularIx;

  const fade = reduced
    ? { hidden: { opacity: 1 }, show: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

  const navItems = [
    { href: "#how", label: t("landing_nav_how") },
    { href: "#features", label: t("landing_nav_features") },
    { href: "#templates", label: t("landing_nav_templates") },
    { href: "#pricing", label: t("landing_nav_pricing") },
  ];

  const benefits = [
    { icon: Pencil, t: "landing_benefit_save_t", d: "landing_benefit_save_d" },
    { icon: Sparkles, t: "landing_benefit_templates_t", d: "landing_benefit_templates_d" },
    { icon: QrCode, t: "landing_benefit_qr_t", d: "landing_benefit_qr_d" },
    { icon: Store, t: "landing_benefit_panel_t", d: "landing_benefit_panel_d" },
    { icon: Smartphone, t: "landing_benefit_mobile_t", d: "landing_benefit_mobile_d" },
    { icon: LayoutDashboard, t: "landing_benefit_speed_t", d: "landing_benefit_speed_d" },
  ] as const;

  return (
    <div className="mg-home min-h-screen text-[var(--mg-ink)] antialiased">
      <header className="sticky top-0 z-50 bg-[var(--mg-paper)]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1230px] items-center justify-between gap-4 px-4 sm:h-[88px] sm:px-6 lg:px-8">
          <Link reloadDocument to={home(lang)} className="flex min-w-0 items-center gap-2.5" aria-label={`${brand} ana səhifə`}>
            <BrandMark className="h-9 w-9 shrink-0 rounded-[14px] sm:h-10 sm:w-10" />
            <BrandWordmark className="hidden text-[1.2rem] font-extrabold tracking-tight min-[380px]:inline sm:text-[1.35rem]" ink />
          </Link>
          <nav className="hidden items-center gap-7 text-[13px] font-semibold text-[#45535c] md:flex" aria-label="Əsas menyu">
            {navItems.map((n) => (
              <a key={n.href} href={n.href} className="hover:text-[var(--mg-brand-strong)]">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="hidden min-h-11 rounded-xl border border-[var(--mg-border)] bg-white px-2.5 text-xs font-semibold sm:inline-flex"
              aria-label={t("language")}
            >
              <option value="az">AZ</option>
              <option value="en">EN</option>
              <option value="ru">RU</option>
              <option value="tr">TR</option>
            </select>
            <Link reloadDocument to="/panel" className="hidden text-sm font-bold md:inline-flex">
              {t("restaurant_staff_login")}
            </Link>
            {sec("navRegisterLink") ? (
              <Link reloadDocument
                to={signup}
                className="inline-flex min-h-11 max-w-[46vw] items-center gap-1 truncate rounded-[13px] bg-[var(--mg-ink)] px-3 text-xs font-extrabold text-white sm:min-h-12 sm:max-w-none sm:px-4 sm:text-sm"
              >
                {tc("cta_primary")}
                <ArrowRight size={15} />
              </Link>
            ) : null}
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-white md:hidden"
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? "Menyunu bağla" : "Menyunu aç"}
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              {mobileNavOpen ? <X size={18} /> : <MenuIcon size={18} />}
            </button>
          </div>
        </div>
        {mobileNavOpen ? (
          <div className="border-t border-[var(--mg-border)] bg-white px-4 py-3 md:hidden">
            {navItems.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="block min-h-12 px-2 py-3 font-semibold"
                onClick={() => setMobileNavOpen(false)}
              >
                {n.label}
              </a>
            ))}
            <div className="mt-2 flex gap-2">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="min-h-12 flex-1 rounded-xl border border-[var(--mg-border)] px-3"
              >
                <option value="az">Azərbaycan</option>
                <option value="en">English</option>
                <option value="ru">Русский</option>
                <option value="tr">Türkçe</option>
              </select>
              <Link reloadDocument
                to="/panel"
                className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-[var(--mg-paper)] font-semibold"
                onClick={() => setMobileNavOpen(false)}
              >
                {t("restaurant_staff_login")}
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      <main>
        {sec("hero") ? (
        <section className="px-2 pb-8 sm:px-5">
          <div className="hero-shell mx-auto max-w-[1320px] overflow-hidden rounded-[28px] px-5 py-8 text-white sm:p-12 lg:px-14 xl:px-20">
            <div className="grid items-center gap-7 lg:grid-cols-[1fr_0.94fr] lg:gap-12">
              <motion.div className="z-10 min-w-0" initial="hidden" animate="show" variants={fade}>
                <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.13em] text-[#8fefca]">
                  <QrCode size={18}/>{tc("hero_badge")}
                </p>
                <a href="#site" className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/25 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/15">
                  <Globe size={14} className="shrink-0 text-[#8fefca]"/>{c[6]}<ArrowRight size={13}/>
                </a>
                </div>
                <h1 className="text-balance text-[clamp(2.7rem,4.45vw,4rem)] font-semibold leading-[1.07] tracking-[-0.045em]">
                    {tc("hero_title")}
                  </h1>
                  <p className="mt-5 max-w-[530px] text-base leading-relaxed text-[#c4d6d4]">{tc("hero_sub")}</p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <Link reloadDocument
                to={signup}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[13px] bg-[#19d6a3] px-6 text-base font-extrabold text-[var(--mg-ink)]"
                    >
                      {tc("cta_primary")} <ArrowRight size={16} />
                    </Link>
                    <a
                      href={demoLeadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[13px] border border-[#58737a] px-6 text-base font-bold text-white"
                    >
                      <Globe size={16} /> {tc("cta_demo")}
                    </a>
                  </div>
                <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-[#cae6de]"><Check size={16} className="shrink-0 text-emerald-300"/>{tc("hero_trust")}</p>
                </motion.div>
              <div className="mx-auto w-full min-w-0 max-w-[530px]"><RestaurantShowcase lang={lang} value={site} showcase={cms.showcase}/></div>
              </div>
            </div>
          </section>
        ) : null}
      {sec("hero") && <section id="site" className="scroll-mt-24 mx-auto grid max-w-[1230px] items-center gap-7 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-800"><Globe size={16}/> {c[15]}</p>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{c[4]}</h2>
          <div className="mt-6 rounded-2xl bg-[#e8f8f2] p-5 text-[#0a3731]">
            <p className="font-bold">{c[6]}</p>
            <p className="my-3 break-all rounded-xl bg-white px-3 py-2.5 font-mono text-sm">menyu.restoran.az</p>
            <p className="text-sm leading-6">{c[7]}</p>
          </div>
        </div>
        <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <SiteDesigner lang={lang} value={site} onChange={saveDraft} max={plans.find(p=>p.slug==="free")?.max_templates}/>
          <Link reloadDocument to={signup} className="mt-4 flex min-h-12 items-center justify-center rounded-xl bg-[#0a2227] px-3 text-center font-bold text-white">{c[2]} →</Link>
        </div>
      </section>}
        {sec("howItWorks") ? (
          <section id="how" className="scroll-mt-24 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="mx-auto max-w-[1230px]">

              <h2 className="mt-3 text-center text-[clamp(1.8rem,3vw,2.7rem)] font-semibold tracking-tight">
                {tc("how_title")}
              </h2>
              <div className="mt-10 grid gap-5 md:grid-cols-3">
                {[
                  { n: "01", title: "landing_how_short_1", desc: "landing_how_1" },
                  { n: "02", title: "landing_how_short_2", desc: "landing_how_2" },
                  { n: "03", title: "landing_how_short_3", desc: "landing_how_3" },
                ].map((step) => (
                  <article
                    key={step.n}
                    className="rounded-[23px] border border-[var(--mg-border)] bg-white p-8"
                  >
                    <span className="inline-grid place-items-center rounded-xl bg-[#e1f8ee] px-3 py-2 text-sm font-extrabold text-[var(--mg-brand-strong)]">
                      {step.n}
                    </span>
                    <h3 className="mt-6 text-xl font-bold">{t(step.title)}</h3>
                    <p className="mt-2 text-sm text-[var(--mg-muted)]">{t(step.desc)}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {sec("benefits") ? (
          <section id="features" className="scroll-mt-24 px-4 pb-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1230px] rounded-[36px] bg-white px-5 py-12 sm:px-9 sm:py-16">
              <h2 className="text-center text-[clamp(1.8rem,3vw,2.7rem)] font-semibold">{tc("benefits_title")}</h2>
              <p className="mx-auto mt-3 max-w-xl text-center text-[var(--mg-muted)]">{tc("benefits_sub")}</p>
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {benefits.map((b) => (
                  <article key={b.t} className="rounded-[20px] border border-[#e8efeb] bg-[#fbfdfc] p-7">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#daf9e9] text-[var(--mg-brand-strong)]">
                      <b.icon size={20} />
                    </div>
                    <h3 className="mt-4 text-lg font-bold">{t(b.t)}</h3>
                    <p className="mt-2 text-sm text-[var(--mg-muted)]">{t(b.d)}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {sec("templates") ? (
          <section id="templates" className="scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-[1230px]">
              <h2 className="text-[clamp(1.8rem,3vw,2.7rem)] font-semibold">{tc("templates_title")}</h2>
              <p className="mt-3 max-w-xl text-[var(--mg-muted)]">{tc("templates_sub")}</p>
              <p className="mt-2 text-xs text-[var(--mg-muted)]">{t("landing_demo_disclaimer")}</p>
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {showcaseTemplates.map((tpl) => (
                  <article key={tpl.id} className="overflow-hidden rounded-[23px] border border-[var(--mg-border)] bg-white">
                    <a className="template-link" href={`${demoBase}&previewTemplate=${encodeURIComponent(tpl.id)}`}
                      target="_blank" rel="noopener noreferrer">
                      <div className="preview-stage" style={{backgroundColor:tpl.theme.background}}>
                        <div className="preview-phone">
                          <img src={`/previews/${tpl.id}.svg`} alt="" loading="lazy" width={375} height={680}/>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 p-5">
                        <h3 className="text-lg font-bold">{tpl.name}</h3>
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-800">
                          {t("landing_preview_live")} <ArrowRight size={16} />
                        </span>
                      </div>
                    </a>
                  </article>
                ))}
              </div>
              <a
                href={demoLeadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-[13px] bg-[var(--mg-ink)] px-5 text-sm font-bold text-white"
              >
                {tc("cta_demo")} <ArrowRight size={15} />
              </a>
            </div>
          </section>
        ) : null}

        {sec("comparison") ? (
          <section className="px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">
              <h2 className="text-center text-[clamp(1.8rem,3vw,2.7rem)] font-semibold">{tc("comparison_title")}</h2>
              <p className="mx-auto mt-3 max-w-xl text-center text-[var(--mg-muted)]">{tc("comparison_sub")}</p>
              <div className="mt-10 overflow-hidden rounded-[22px] border border-[var(--mg-border)] bg-white">
                {[
                  ["landing_comparison_row_update", "landing_comparison_paper_update", "landing_comparison_us_update"],
                  ["landing_comparison_row_print", "landing_comparison_paper_print", "landing_comparison_us_print"],
                  ["landing_comparison_row_lang", "landing_comparison_paper_lang", "landing_comparison_us_lang"],
                  ["landing_comparison_row_order", "landing_comparison_paper_order", "landing_comparison_us_order"],
                ].map(([label, paper, us]) => (
                  <div key={label} className="grid grid-cols-[1.2fr_1fr_1fr] items-center border-b border-[var(--mg-border)] last:border-b-0">
                    <div className="px-4 py-4 text-sm font-semibold sm:px-6">{t(label)}</div>
                    <div className="px-3 py-4 text-center text-sm text-[var(--mg-muted)]">
                      <X size={14} className="mr-1 inline text-neutral-400" /> {t(paper)}
                    </div>
                    <div className="bg-[#f4fbf7] px-3 py-4 text-center text-sm font-semibold">
                      <Check size={14} className="mr-1 inline text-[var(--mg-brand-strong)]" /> {t(us)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {sec("pricing") ? (
          <section id="pricing" className="scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-[1230px]">
              <h2 className="text-center text-[clamp(1.8rem,3vw,2.7rem)] font-semibold">{tc("pricing_title")}</h2>
              <p className="mx-auto mt-3 max-w-xl text-center text-[var(--mg-muted)]">{tc("pricing_sub")}</p>
              {plansLoading ? (
                <p className="mt-10 text-center text-sm text-[var(--mg-muted)]">{t("loading")}</p>
              ) : plansError ? (
                <div className="mt-10 text-center">
                  <p className="text-sm text-[var(--mg-danger)]">{t("register_network_error")}</p>
                  <button
                    type="button"
                    onClick={loadPlans}
                    className="mt-3 min-h-12 rounded-xl bg-[var(--mg-ink)] px-5 text-sm font-bold text-white"
                  >
                    {t("btn_continue")}
                  </button>
                </div>
              ) : (
                <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {plans.map((p, idx) => {
                    const popular = idx === popularPlanIndex;
                    return (
                      <article
                        key={p.id}
                        className={cn(
                    "flex min-w-0 flex-col rounded-[26px] border p-6 sm:p-8",
                          popular
                            ? "border-[#0a2227] bg-[#0a2227] text-white"
                            : "border-[var(--mg-border)] bg-white"
                        )}
                      >
                  <div className="flex items-center justify-between gap-2 flex-wrap"><h3 className="break-words text-2xl font-bold">{p.name}</h3>{popular?<span className="inline-flex items-center gap-1.5 rounded-full bg-[#bdf9e7] px-3 py-1.5 text-xs font-bold text-[#0a302a]"><Sparkles size={14}/>{labels.recommended}</span>:<Store size={22} className="text-emerald-700"/>}</div>
                        <p className="mt-4 text-4xl font-semibold">
                          ₼{Number(p.price_monthly).toLocaleString(lang,{maximumFractionDigits:2})}
                          <span className={cn("text-base font-normal", popular ? "text-[#b9d2c8]" : "text-[var(--mg-muted)]")}>
                            {t("plan_price_month_suffix")}
                          </span>
                        </p>
                  <ul className="mt-5 flex-1 text-sm">
                    <li>{t("products")} <strong>{lim(Number(p.max_products))}</strong></li>
                    <li>{t("categories")} <strong>{lim(Number(p.max_categories))}</strong></li>
                    <li>{t("plan_max_templates")} <strong>{lim(Number(p.max_templates))}</strong></li>
                    {p.analytics_enabled != null && <li>{labels.analytics} <strong>{Number(p.analytics_enabled) ? <Check size={19} aria-label="✓"/> : "—"}</strong></li>}
                    <li>WhatsApp <strong>{Number(p.whatsapp_order_enabled) ? <Check aria-label={t("landing_comparison_us_order")} size={19}/> : "—"}</strong></li>
                        </ul>
                        <Link reloadDocument
                    to={signup+"&plan="+encodeURIComponent(p.slug)}
                          className={cn(
                            "mt-8 inline-flex min-h-12 items-center justify-center rounded-[13px] text-sm font-extrabold",
                            popular ? "bg-[#19d6a3] text-[var(--mg-ink)]" : "bg-[var(--mg-ink)] text-white"
                          )}
                        >
                          {Number(p.price_monthly) === 0 ? tc("cta_primary") : t("landing_buy")}
                        </Link>
                      </article>
                    );
                  })}
                </div>
              )}
              <p className="mx-auto mt-8 max-w-2xl text-center text-xs text-[var(--mg-muted)]">{t("landing_pricing_note")}</p>
            </div>
          </section>
        ) : null}

        {sec("testimonials") && verifiedTestimonials.length > 0 ? (
          <section className="px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1230px]">
              <h2 className="text-[clamp(1.8rem,3vw,2.7rem)] font-semibold">{tc("testimonials_title")}</h2>
              <div className="mt-8 grid gap-5 lg:grid-cols-3">
                {verifiedTestimonials.map((r, i) => (
                  <figure key={i} className="rounded-[22px] border border-[var(--mg-border)] bg-white p-6">
                    <blockquote className="text-sm leading-relaxed">“{r.quote}”</blockquote>
                    <figcaption className="mt-4 text-sm font-bold">
                      {r.name}
                      {r.role ? <span className="block text-xs font-normal text-[var(--mg-muted)]">{r.role}</span> : null}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {sec("faq") ? (
          <section id="faq" className="scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.9fr_1.1fr]">
              <div>
                <h2 className="text-[clamp(1.8rem,3vw,2.7rem)] font-semibold">{tc("faq_title")}</h2>
                <p className="mt-3 text-[var(--mg-muted)]">{support || cms.copy?.faq_sub ? tc("faq_sub") : <a className="underline" href="mailto:info@menugo.az">info@menugo.az</a>}</p>
              </div>
              <div className="rounded-[22px] border border-[var(--mg-border)] bg-white px-6 sm:px-8">
                {faq.map((item, i) => (
                  <FaqRow key={item.q} item={item} defaultOpen={i === 0} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {sec("finalCta") ? (
          <section className="px-4 pb-16 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1230px] flex-col items-start justify-between gap-6 rounded-[31px] bg-[#0a2129] px-7 py-12 text-white sm:flex-row sm:items-center sm:px-16 sm:py-16">
              <h2 className="max-w-[660px] text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-tight">
                {tc("final_cta_title")}
              </h2>
              <Link reloadDocument
                to={signup}
                className="inline-flex min-h-12 items-center gap-2 rounded-[13px] bg-[#19d6a3] px-6 text-sm font-extrabold text-[var(--mg-ink)]"
              >
                {tc("cta_primary")} <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        ) : null}
      </main>

      {sec("footer") ? (
        <footer className="border-t border-[var(--mg-border)] px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1230px] flex-col justify-between gap-4 text-sm text-[var(--mg-muted)] sm:flex-row">
            <div className="flex items-center gap-2 text-[var(--mg-ink)]">
              <BrandMark className="h-8 w-8" />
              <BrandWordmark ink className="text-lg font-extrabold" />
            </div>
            <p>{tc("footer_tagline")}</p>
            <a href="mailto:info@menugo.az" className="text-[var(--mg-brand-strong)] hover:underline">
              info@menugo.az
            </a>
          </div>
          <nav className="mx-auto mt-6 flex max-w-[1230px] flex-wrap gap-x-5 gap-y-3 text-sm">{Object.entries(guides).map(([path,[name]])=><a key={path} href={"/"+path} hrefLang="az" className="hover:underline">{name}</a>)}</nav>
          <p className="mx-auto mt-6 max-w-[1230px] text-xs text-[var(--mg-muted)]">© 2026 {brand}</p>
        </footer>
      ) : null}

      {support && <a target="_blank" rel="noopener noreferrer" href={"https://wa.me/"+support} className="fixed bottom-24 right-4 z-30 rounded-full bg-emerald-800 px-4 py-3 font-semibold text-white shadow-lg sm:bottom-6">WhatsApp ↗</a>}
      {sec("stickyBar") && scrolled ? (
        <div className="fixed bottom-3 left-3 right-3 z-40 rounded-[15px] bg-[var(--mg-ink)] p-1.5 shadow-lg sm:hidden">
          <Link reloadDocument
                to={signup}
            className="flex min-h-12 items-center justify-center rounded-[11px] bg-[#19d6a3] text-sm font-extrabold text-[var(--mg-ink)]"
          >
            {tc("sticky_bar")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

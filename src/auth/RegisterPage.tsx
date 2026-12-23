import { RestaurantShowcase } from "../landing/RestaurantShowcase";
import { Check, ImagePlus, X } from "lucide-react";
import { SKIN_CATALOG } from "../menu-templates/skinCatalog";
import { copy,locale } from "../../siteCopy";
import { SiteDesigner,draftSite } from "../SiteDesigner";
import { validPhone } from "../../orderContact";
import React, { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Store } from "lucide-react";
import { useI18nBundle } from "../i18n/bundleContext";
import { AuthSplitLayout } from "./AuthSplitLayout";

const USERNAME_TAKEN = "Bu login artıq götürülüb";

export default function RegisterPage() {
  const bundle = useI18nBundle();
  const [logo,setLogo]=useState<File|null>(null);
  const [logoUrl,setLogoUrl]=useState("");
  useEffect(()=>{
    if(!logo){setLogoUrl("");return}
    const url=URL.createObjectURL(logo);
    setLogoUrl(url);
    return ()=>URL.revokeObjectURL(url);
  },[logo]);
  const navigate = useNavigate();
  const params=new URLSearchParams(location.search);
  const [lang,setLang]=useState<string>(locale("/"+params.get("lang")));
  const [site,setSite]=useState(draftSite);
  const c=copy[locale("/"+lang)];
  const [plans,setPlans]=useState<{slug:string,name:string,price_monthly:number,max_templates:number}[]>([]);
  const [intent,setIntent]=useState(params.get("plan")||"free");
  const plan=plans.find(p=>p.slug===intent);
  useEffect(()=>{
    fetch("/api/public/plans").then(r=>r.json()).then(p=>{if(Array.isArray(p)) setPlans(p)}).catch(()=>{});
    fetch("/api/public/analytics/ping",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event:"signup_start"})}).catch(()=>{});
  },[]);
  const [demoAllowed, setDemoAllowed] = useState(false);
  const [demo, setDemo] = useState(false);
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [createdFallback, setCreatedFallback] = useState<string | null>(null);

  const nameId = useId();
  const userId = useId();
  const phoneId = useId();
  const passId = useId();
  const errorRef = useRef<HTMLParagraphElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const userRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/public/settings")
      .then((r) => r.json())
      .then((s: { default_language?: string; seed_demo_on_create?: string }) => {
        setDemoAllowed(s.seed_demo_on_create !== "false");
      if (!params.has("lang") && s.default_language) setLang(s.default_language);
      })
      .catch(() => {});
  }, []);

  const t = (key: string) => bundle[lang]?.[key] || bundle.az?.[key] || key;

  const showError = (msg: string, focus?: HTMLInputElement | null) => {
    setError(msg);
    window.requestAnimationFrame(() => {
      focus?.focus();
      errorRef.current?.focus();
    });
  };

  const goNext = () => {
    setError("");
    if (step === 1) {
      if (!fullName.trim()) {
        showError(t("full_name_label"), nameRef.current);
        return;
      }
      if (!username.trim()) {
        showError(t("username"), userRef.current);
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!validPhone(phone)) {
        showError(t("invalid_phone"), phoneRef.current);
        return;
      }
      if (!password) {
        showError(t("password"), passRef.current);
        return;
      }
      setStep(3);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (step < 3) {
      goNext();
      return;
    }
    if(!site.name.trim()) return showError(c[5]);
    if(intent!=="free" && !plan) return showError(t("register_network_error"));
    setError("");
    setBusy(true);
    const uname = username.trim().toLowerCase();
    try {
      const res = await fetch("/api/public/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          username: uname,
          password,
          phone: phone.trim(),
          restaurant_name:site.name.trim(),menu_template:site.design,primary_color:site.color,plan:intent,
          template_colors:SKIN_CATALOG.find(t=>t.id===site.design)?.defaults,
          seed_demo: demoAllowed && demo,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const raw = String(data.error || "");
        setError(raw === USERNAME_TAKEN ? t("register_username_taken") : raw || t("server_error"));
        setBusy(false);
        if (raw === USERNAME_TAKEN) setStep(1);
        return;
      }

      try{sessionStorage.removeItem("siteDraft")}catch{}
      try {
        const loginRes = await fetch("/api/restaurant/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: uname, password }),
        });
        const loginData = await loginRes.json().catch(() => ({}));
        if (loginRes.ok && loginData.success && loginData.token) {
          localStorage.setItem("restaurantSession", loginData.token);
          localStorage.setItem("restaurantId", String(loginData.restaurantId));
          let logoFailed=false;
          if(logo){
            try{
              const headers={Authorization:"Bearer "+loginData.token};
              const form=new FormData();
              form.append("file",logo);
              const upload=await fetch("/api/upload",{method:"POST",headers,body:form});
              if(!upload.ok) throw Error("upload");
              const {path}=await upload.json();
              if(!path) throw Error("path");
              const update=await fetch("/api/admin/restaurants/"+loginData.restaurantId+"/profile",{
                method:"PUT",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({logo_url:path})
              });
              logoFailed=!update.ok;
            }catch{logoFailed=true}
          }
          navigate(`/restaurant/${loginData.restaurantId}/dashboard`, {replace:true,state:{siteCreated:true,logoFailed}});
          return;
        }
      } catch {
        /* auto-login optional */
      }
      setCreatedFallback(uname);
    } catch {
      setError(t("register_network_error"));
    } finally {
      setBusy(false);
    }
  };

  const fieldCls =
    "min-h-[48px] w-full rounded-xl border border-[var(--mg-border)] bg-white px-4 py-3 text-base text-[var(--mg-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--mg-brand)]/35 focus:border-[var(--mg-brand)]";
  const primaryCls =
    "min-h-12 w-full touch-manipulation rounded-xl bg-[#09654f] px-3 py-3 text-base font-semibold text-white hover:bg-[#074b3b] disabled:opacity-60";
  const ghostCls =
    "min-h-[48px] min-w-20 px-3 shrink-0 rounded-xl border border-[var(--mg-border)] bg-white py-3 text-sm font-semibold text-[var(--mg-ink)]";

  if (createdFallback) {
    return (
      <AuthSplitLayout defaultTitle={c[0]} defaultSubtitle={c[1]}>
        <div className="w-full rounded-2xl border border-[var(--mg-border)] bg-white p-6 text-center shadow-xl sm:p-8">
          <p className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--mg-brand-soft)] text-xl font-bold text-[var(--mg-brand-strong)]">
            ✓
          </p>
          <h1 className="text-xl font-bold text-[var(--mg-ink)]">{t("register_success_title")}</h1>
          <p className="mt-2 text-sm text-[var(--mg-muted)]">{t("register_created_login")}</p>
          <Link
            to="/panel"
            state={{ username: createdFallback, registered: true }}
            className={`${primaryCls} mt-6 inline-flex items-center justify-center`}
          >
            {t("login")}
          </Link>
          <Link to="/" className="mt-4 inline-block text-sm text-[var(--mg-brand-strong)] hover:underline">
            ← {t("landing_nav_start")}
          </Link>
        </div>
      </AuthSplitLayout>
    );
  }

  const steps = [
    { n: 1, label: t("register_step_account") },
    { n: 2, label: t("register_step_security") },
    { n: 3, label: c[8] },
  ];

  return (
    <AuthSplitLayout defaultTitle={c[0]} defaultSubtitle={c[1]} preview={<RestaurantShowcase compact lang={lang} value={site} logo={logoUrl}/>}>
      <div className="w-full rounded-[26px] border border-[#dae7e0] bg-white p-4 shadow-[0_18px_56px_-28px_#003d302e] sm:p-8">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#103930]"><Store className="shrink-0" size={22} aria-hidden /> {t("register_title")}</h2>
          <label>
          <span className="sr-only">{t("language")}</span>
          <select
            aria-label={t("language")}
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="rounded-lg border border-[var(--mg-border)] bg-white px-2 py-1 text-xs font-bold"
          >
            <option value="az">AZ</option>
            <option value="en">EN</option>
            <option value="ru">RU</option>
            <option value="tr">TR</option>
          </select>
          </label>
        </div>
        <p className="mb-5 text-sm text-[var(--mg-muted)]">{c[4]}</p>
        {intent!=="free" && <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-950">
          <strong>{plan?plan.name+" · ₼"+Number(plan.price_monthly)+t("plan_price_month_suffix"):t("loading")}</strong>
          <p className="my-2">{c[12]}</p>
          <button type="button" className="underline" onClick={()=>setIntent("free")}>{c[2]}</button>
        </div>}

        <ol className="mb-6 grid grid-cols-3 gap-1.5">
          {steps.map(s=><li key={s.n} aria-current={step===s.n?"step":undefined} className="min-w-0">
            <span className="flex items-center gap-2">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${step>=s.n?"bg-[#0a7058] text-white":"bg-slate-100 text-slate-500"}`}>{step>s.n?<Check size={17}/>:s.n}</span>
              <span className={`h-1 flex-1 rounded-full ${step>s.n?"bg-emerald-600":"bg-slate-100"}`}/>
            </span>
            <span className={`mt-2 block break-words text-xs font-semibold ${step===s.n?"text-emerald-800":"text-slate-500"}`}>{s.label}</span>
          </li>)}
        </ol>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {step === 1 && (
            <>
              <div>
                <label htmlFor={nameId} className="mb-1.5 block text-sm font-medium text-[var(--mg-ink)]">
                  {t("full_name_label")}
                </label>
                <input
                  id={nameId}
                  ref={nameRef}
                  className={fieldCls}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  autoComplete="name"
                  aria-invalid={!!error}
                />
              </div>
              <div>
                <label htmlFor={userId} className="mb-1.5 block text-sm font-medium text-[var(--mg-ink)]">
                  {t("username")}
                </label>
                <input
                  id={userId}
                  ref={userRef}
                  className={fieldCls}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  aria-invalid={!!error}
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <label htmlFor={phoneId} className="mb-1.5 block text-sm font-medium text-[var(--mg-ink)]">
                  {t("phone_label")}
                </label>
                <p className="mb-2 text-xs text-slate-600">{{az:"Bu nömrə saytda əlaqə və WhatsApp sifarişləri üçün görünəcək.",en:"This number will be public for contact and WhatsApp orders.",tr:"Bu numara iletişim ve WhatsApp siparişleri için sitede görünür.",ru:"Номер будет виден на сайте для связи и заказов WhatsApp."}[locale("/"+lang)]}</p>
                <input
                  id={phoneId}
                  ref={phoneRef}
                  className={fieldCls}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  aria-invalid={!!error}
                />
              </div>
              <div>
                <label htmlFor={passId} className="mb-1.5 block text-sm font-medium text-[var(--mg-ink)]">
                  {t("password")}
                </label>
                <div className="relative">
                  <input
                    id={passId}
                    ref={passRef}
                    type={showPassword ? "text" : "password"}
                    className={`${fieldCls} pr-12`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    aria-invalid={!!error}
                    aria-describedby={`${passId}-hint`}
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--mg-muted)] hover:text-[var(--mg-ink)]"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? t("register_hide_password") : t("register_show_password")}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p id={`${passId}-hint`} className="mt-1.5 text-xs text-[var(--mg-muted)]">
                  {t("register_password_hint")}
                </p>
              </div>
            </>
          )}

          {step===3 && <>
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-emerald-700/40 bg-emerald-50/50 p-3">
              <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-sm font-semibold text-emerald-900 focus-within:ring-2">
                {logoUrl?<img src={logoUrl} alt="" className="h-12 w-12 rounded-xl object-cover"/>:<ImagePlus size={24}/>}
                <span className="min-w-0 truncate">{logo?.name||"Logo"}<small className="block text-xs font-normal">PNG, JPG, WebP · 5 MB</small></span>
                <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
                  const f=e.target.files?.[0];e.target.value="";
                  if(!f) return;
                  if(f.size>5*1024*1024 || !["image/png","image/jpeg","image/webp"].includes(f.type)){setError("Logo · PNG, JPG, WebP · 5 MB");return}
                  setError("");setLogo(f);
                }}/>
              </label>
              {logo && <button type="button" aria-label={t("delete")} onClick={()=>setLogo(null)} className="p-2"><X size={18}/></button>}
            </div>
            <SiteDesigner value={site} onChange={setSite} lang={lang} max={plans.find(p=>p.slug==="free")?.max_templates}/>
            <details className="rounded-xl bg-[#f2f7f4] p-3 lg:hidden">
              <summary className="cursor-pointer py-1 text-sm font-semibold">{c[15]}</summary>
              <div className="mx-auto my-5 max-w-[185px]"><RestaurantShowcase compact lang={lang} value={site} logo={logoUrl}/></div>
            </details>
          </>}

          {step === 3 && demoAllowed && (
            <fieldset className="space-y-2 text-sm">
              <legend className="mb-2 font-semibold">{t("start_menu")}</legend>
              {[false, true].map(value => (
                <label key={String(value)} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border p-3 accent-emerald-700 ${demo===value?"border-emerald-600 bg-emerald-50":""}`}>
                  <input type="radio" name="menu-start" checked={demo === value} onChange={() => setDemo(value)} />
                  {t(value ? "sample_menu" : "empty_menu")}
                </label>
              ))}
            </fieldset>
          )}
          {error ? (
            <p ref={errorRef} tabIndex={-1} role="alert" aria-live="assertive" className="text-sm text-[var(--mg-danger)]">
              {error}
            </p>
          ) : null}

          {step < 3 ? (
            <div className="flex gap-2">
              {step > 1 ? (
                <button type="button" className={ghostCls} onClick={() => { setError(""); setStep((s) => s - 1); }}>
                  {t("onboarding_back")}
                </button>
              ) : null}
              <button key="next" type="button" className={primaryCls} onClick={(e) => { e.preventDefault(); goNext(); }}>
                {t("onboarding_next")}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button type="button" className={ghostCls} onClick={() => { setError(""); setStep(2); }}>
                {t("onboarding_back")}
              </button>
              <button key="create" type="submit" disabled={busy} className={primaryCls}>
                {busy ? "…" : t("register_create")}
              </button>
            </div>
          )}
        </form>

        <div className="mt-6 space-y-2 text-center text-sm text-[var(--mg-muted)]">
          <p>
            {t("register_have_account")}{" "}
            <Link to="/panel" className="font-medium text-[var(--mg-brand-strong)] hover:underline">
              {t("login")}
            </Link>
          </p>
          <Link to="/" className="block text-[var(--mg-brand-strong)] hover:underline">
            ← {t("landing_nav_start")}
          </Link>
        </div>
      </div>
    </AuthSplitLayout>
  );
}

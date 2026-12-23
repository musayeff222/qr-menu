import LocationPicker from "./LocationPicker";
import { validPhone, whatsappDigits } from "../orderContact";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  GuestSkinLoader,
  resolveMenuTemplate,
  DEFAULT_TEMPLATE_ID,
  type CartLine,
} from "./menu-templates";
import { CheckoutScreen, type CheckoutPhase } from "./menu-templates/shared/CheckoutScreen";
import { readStudioPreviewTicket } from "./menu-templates/studioPreview";
import { useI18nBundle } from "./i18n/bundleContext";
import { orderStatusBadgeClass, orderStatusLabel } from "./lib/orderStatus";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type CustomerMenuViewProps = {
  slug: string;
  preview?: boolean;
  previewTemplateId?: string;
  demoMode?: boolean;
};

/**
 * Müştəri menyusu (ümumi / demo / önizləmə) — slug + şablon ötürülür.
 */
export default function CustomerMenuView({
  slug,
  preview = false,
  previewTemplateId = "",
  demoMode = false,
}: CustomerMenuViewProps) {
  const bundle = useI18nBundle();
  const [searchParams] = useSearchParams();
  const previewTicket = readStudioPreviewTicket(searchParams);
  const [data, setData] = useState<any>(null);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [currentLang, setCurrentLang] = useState("az");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [addressText, setAddressText] = useState("");
  const [geoUrl, setGeoUrl] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [orderType, setOrderType] = useState<"pickup" | "delivery">("pickup");
  const [orderSource, setOrderSource] = useState<"web" | "whatsapp">("web");
  const [payment, setPayment] = useState<"cash" | "card">("cash");
  const [checkoutErr, setCheckoutErr] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const pending = React.useRef<{ body: string; key: string } | null>(null);
  const submitting = React.useRef(false);
  const [loadError, setLoadError] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutPhase, setCheckoutPhase] = useState<CheckoutPhase>("form");
  const [placedOrderId, setPlacedOrderId] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [ordersHistory, setOrdersHistory] = useState<any[]>([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [menuView, setMenuView] = useState<"browse" | "cart">("browse");

  const getDeviceId = () => {
    const k = `qrmenu-device-${slug}`;
    const ex = localStorage.getItem(k);
    if (ex) return ex;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `d-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(k, id);
    return id;
  };

  const orderAccessKey = () => `qrmenu-order-access-${slug}`;
  const getOrderAccessTokens = (): string[] => {
    const raw = localStorage.getItem(orderAccessKey()) || "";
    if (!raw) return [];
    if (raw.startsWith("v2.")) return [raw];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        return parsed
          .map((item) => (typeof item === "string" ? item : String((item as { token?: string }).token || "")))
          .filter((t) => t.startsWith("v2."))
          .slice(-50);
      }
    } catch {
      /* phase-1 hex tokens are not accepted */
    }
    return [];
  };
  const addOrderAccessToken = (token: string) => {
    const tkn = String(token || "").trim();
    if (!tkn.startsWith("v2.")) return;
    const next = getOrderAccessTokens().filter((x) => x !== tkn);
    next.push(tkn);
    localStorage.setItem(orderAccessKey(), JSON.stringify(next.slice(-50)));
  };

  useEffect(() => {
    fetch("/api/public/settings")
      .then((r) => r.json())
      .then((s: { default_language?: string }) => {
        if (s.default_language) setCurrentLang(s.default_language);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoadError(false);
    const qs = preview ? "?preview=true" : "";
    fetch(`/api/restaurants/${encodeURIComponent(slug)}${qs}`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
    })
      .then((res) => { if (!res.ok) throw Error(); return res.json(); })
      .then((res) => {
        setData(res);
        if (res.categories?.length > 0) setActiveCategory(res.categories[0].id);
      }).catch(() => setLoadError(true));
  }, [slug, preview]);

  const t = (key: string) => bundle[currentLang]?.[key] || key;

  useEffect(() => {
    if (!data?.name) return;
    document.title = data.name+" | "+({az:"Menyu",en:"Menu",tr:"Menü",ru:"Меню"}[currentLang]||"Menu");
    return () => {
      document.title = "MenuGo";
    };
  }, [data, previewTemplateId, currentLang]);

  useEffect(() => {
    if (!data) return;
    const tpl = resolveMenuTemplate(
      previewTemplateId || data.menu_template || DEFAULT_TEMPLATE_ID,
      data.custom_templates
    );
    if (tpl.theme.renderMode === "smartweb") setOrderType("delivery");
  }, [data, previewTemplateId]);

  if (loadError) return <div className="p-10 text-center">
    <p>{t("menu_not_found")}</p>
    <button className="mt-4 rounded-lg border p-3" onClick={() => window.location.reload()}>{t("retry_menu")}</button>
  </div>;
  if (!data) return <div className="p-10 text-center">{t("loading")}</div>;

  const { categories, products, custom_templates, plan_features, orders_allowed, ...restaurantRow } =
    data;
  const template = resolveMenuTemplate(
    previewTemplateId || data.menu_template || DEFAULT_TEMPLATE_ID,
    custom_templates
  );
  const mega2Mode = false;
  const wa = whatsappDigits(String(data.whatsapp_number ?? ""));
  const whatsappEnabled = !!wa && plan_features?.whatsapp_order === true;

  const ordersAllowed = orders_allowed !== false;
  const ordersClosedHint = t("orders_closed_hint");

  const newLineId = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `l-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const addToCart = (item: {
    product: Record<string, unknown>;
    variantId?: number;
    variantLabel?: string;
    unitPrice: number;
    note?: string;
  }) => {
    const key = `${Number(item.product.id)}:${item.variantId ?? 0}:${item.note || ""}`;
    setCart((rows) => {
      const idx = rows.findIndex(
        (r) => `${r.productId}:${r.variantId ?? 0}:${r.note || ""}` === key
      );
      if (idx < 0) {
        const lineId = newLineId();
        return [
          ...rows,
          {
            lineId,
            productId: Number(item.product.id),
            product: item.product,
            variantId: item.variantId,
            variantLabel: item.variantLabel,
            unitPrice: item.unitPrice,
            quantity: 1,
            note: item.note || "",
          },
        ];
      }
      return rows.map((r, i) =>
        i === idx ? { ...r, quantity: Number(r.quantity || 1) + 1 } : r
      );
    });
  };

  const updateCartLineNote = (lineId: string, note: string) => {
    setCart((c) => c.map((l) => (l.lineId === lineId ? { ...l, note } : l)));
  };

  const removeCartLine = (lineId: string) => {
    setCart((c) => c.filter((l) => l.lineId !== lineId));
  };

  const increaseCartLineQty = (lineId: string) => {
    setCart((rows) =>
      rows.map((r) => (r.lineId === lineId ? { ...r, quantity: Number(r.quantity || 1) + 1 } : r))
    );
  };

  const decreaseCartLineQty = (lineId: string) => {
    setCart((rows) =>
      rows
        .map((r) =>
          r.lineId === lineId ? { ...r, quantity: Math.max(0, Number(r.quantity || 1) - 1) } : r
        )
        .filter((r) => Number(r.quantity || 0) > 0)
    );
  };

  const openCheckout = () => {
    if (!whatsappEnabled) setOrderSource("web");
    setCheckoutErr("");
    setWhatsappUrl("");
    setCheckoutPhase("form");
    setPlacedOrderId(null);
    setCheckoutOpen(true);
  };

  const closeCheckoutKeepCart = () => {
    setCheckoutOpen(false);
    setCheckoutErr("");
    setWhatsappUrl("");
    setCheckoutPhase("form");
  };

  const leaveCheckoutToMenu = () => {
    setCheckoutOpen(false);
    setCheckoutErr("");
    setWhatsappUrl("");
    setCheckoutPhase("form");
    setPlacedOrderId(null);
    setMenuView("browse");
  };

  const orderPayload = () => {
    const total = cart.reduce((s, l) => s + Number(l.unitPrice) * Number(l.quantity || 1), 0);
    return {
      device_id: getDeviceId(),
      order_type: orderType,
      payment_method: payment,
      order_source: orderSource,
      customer_name: fullName.trim(),
      customer_phone: phoneNumber.trim(),
      address_text: orderType === "delivery" ? addressText.trim() : "",
      geo_url: orderType === "delivery" ? geoUrl.trim() : "",
      note: customerNote.trim(),
      total_amount: Number(total.toFixed(2)),
      cart: cart.map((line) => {
        const tr = line.product.translations as Record<string, { name?: string }> | undefined;
        const pn = tr?.[currentLang]?.name || String(line.product.name ?? "");
        return {
          line_id: line.lineId,
          product_id: line.productId,
          label: line.variantLabel ? `${line.variantLabel} · ${pn}` : pn,
          variant_id: line.variantId ?? null,
          qty: Number(line.quantity || 1),
          unit_price: Number(line.unitPrice),
          note: line.note || "",
        };
      }),
    };
  };

  const validateCheckout = () => {
    if (!fullName.trim() || !phoneNumber.trim()) {
      setCheckoutErr(t("checkout_contact_required"));
      return false;
    }
    if (!validPhone(phoneNumber)) {
      setCheckoutErr(t("invalid_phone"));
      return false;
    }
    if (orderType === "delivery" && !addressText.trim() && !geoUrl.trim()) {
      setCheckoutErr(t("checkout_address_required"));
      return false;
    }
    return true;
  };

  const fetchOrderHistory = async () => {
    const tokens = getOrderAccessTokens();
    if (tokens.length === 0) {
      setOrdersHistory([]);
      return;
    }
    const r = await fetch(`/api/restaurants/${encodeURIComponent(slug)}/orders`, {
      headers: { "X-Order-Access": tokens.join(",") },
    });
    if (!r.ok) {
      setOrdersHistory([]);
      return;
    }
    const rows = await r.json();
    setOrdersHistory(Array.isArray(rows) ? rows : []);
  };

  const buildWhatsAppOrderText = (confirmedTotal: number) => {
    const addrLines: string[] = [];
    if (orderType === "delivery" && addressText.trim()) addrLines.push(`${t("checkout_address_placeholder")}: ${addressText.trim()}`);
    if (orderType === "delivery" && geoUrl.trim()) addrLines.push(`${t("checkout_geo_prefix")}: ${geoUrl.trim()}`);
    const payLabel = payment === "cash" ? t("checkout_cash") : t("checkout_card");
    const lines = cart.map((line) => {
      const tr = line.product.translations as Record<string, { name?: string }> | undefined;
      const pn = tr?.[currentLang]?.name || String(line.product.name ?? "");
      const label = line.variantLabel ? `${line.variantLabel} · ${pn}` : pn;
      const note = line.note?.trim() ? ` — ${line.note.trim()}` : "";
      return `- ${label} x${Number(line.quantity || 1)}${note} (₼${(Number(line.unitPrice) * Number(line.quantity || 1)).toFixed(2)})`;
    });
    const total = confirmedTotal.toFixed(2);
    return [
      t("whatsapp_order_prefix"),
      "",
      `${t("order_customer")}: ${fullName.trim()}`,
      `${t("phone_label")}: ${phoneNumber.trim()}`,
      `${t("order_type_label")}: ${orderType === "pickup" ? t("checkout_pickup") : t("checkout_delivery")}`,
      "",
      ...lines,
      "",
      `${t("total")}: ₼${total}`,
      "",
      ...addrLines,
      "",
      customerNote.trim() ? `${t("note")}: ${customerNote.trim()}` : "",
      `${t("checkout_payment")}: ${payLabel}`,
    ].join("\n");
  };

  const submitOrder = async () => {
    if (submitting.current || !validateCheckout()) return;
    if (demoMode || previewTicket || preview) return setCheckoutErr(t("checkout_preview_blocked"));
    if (!ordersAllowed) return setCheckoutErr(ordersClosedHint);
    const viaWhatsApp = orderSource === "whatsapp";
    if (viaWhatsApp && !whatsappEnabled) return setCheckoutErr(t("wa_unavailable"));
    submitting.current = true;
    setCheckoutBusy(true);
    setCheckoutErr("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    try {
      const body = orderPayload();
      const serialized = JSON.stringify(body);
      if (pending.current?.body !== serialized) {
        const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
        pending.current = { body: serialized, key };
      }
      const response = await fetch(`/api/restaurants/${encodeURIComponent(slug)}/orders`, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ ...body, request_id: pending.current.key }),
      });
      const result = await response.json();
      if (!response.ok) {
        const error = result.error;
        setCheckoutErr(error === "Orders closed" ? ordersClosedHint :
          error === "WhatsApp unavailable" ? t("wa_unavailable") : String(error || t("server_error")));
        return;
      }
      const id = Number(result.order?.id);
      if (!result.success || !(id > 0)) throw new Error("Invalid order response");
      pending.current = null;
      setPlacedOrderId(id);
      setCheckoutPhase("success");
      setCart([]);
      setMenuView("browse");
      if (viaWhatsApp) {
        const message = "#" + id + "\n" + buildWhatsAppOrderText(Number(result.order.total_amount));
        const url = "https://wa.me/" + wa + "?text=" + encodeURIComponent(message);
        setWhatsappUrl(url);
        try { window.open(url, "_blank", "noopener,noreferrer"); } catch { /* The success screen keeps the link. */ }
      }
      if (result.access_token) {
        try { addOrderAccessToken(result.access_token); } catch { /* Storage may be disabled. */ }
      }
      void fetchOrderHistory().catch(() => {});
    } catch {
      setCheckoutErr(t("order_retry"));
    } finally {
      window.clearTimeout(timer);
      submitting.current = false;
      setCheckoutBusy(false);
    }
  };

  return (
    <>
      <GuestSkinLoader
        template={template}
        restaurant={restaurantRow}
        categories={categories}
        products={products}
        activeCategory={activeCategory}
        setActiveCategory={(id) => setActiveCategory(id)}
        currentLang={currentLang}
        setCurrentLang={setCurrentLang}
        cart={cart}
        addToCart={addToCart}
        updateCartLineNote={updateCartLineNote}
        increaseCartLineQty={increaseCartLineQty}
        decreaseCartLineQty={decreaseCartLineQty}
        removeCartLine={removeCartLine}
        onCheckout={openCheckout}
        onOpenOrders={() => {
          void fetchOrderHistory().catch(() => {});
          setHistoryOpen(true);
        }}
        ordersAllowed={ordersAllowed}
        ordersClosedHint={ordersClosedHint}
        menuView={menuView}
        onMenuViewChange={setMenuView}
        demoMode={demoMode}
        t={t}
        planFeatures={{
          whatsapp_order: plan_features?.whatsapp_order !== false,
          reservation: plan_features?.reservation !== false,
        }}
      />
      <AnimatePresence>
        {checkoutOpen ? (
          <CheckoutScreen
            templateId={template.id}
            restaurant={restaurantRow}
            cart={cart}
            lang={currentLang}
            t={t}
            phase={checkoutPhase}
            placedOrderId={placedOrderId}
            fullName={fullName}
            setFullName={(v) => {
              setFullName(v);
              setCheckoutErr("");
            }}
            phoneNumber={phoneNumber}
            setPhoneNumber={(v) => {
              setPhoneNumber(v);
              setCheckoutErr("");
            }}
            addressText={addressText}
            setAddressText={(v) => {
              setAddressText(v);
              setCheckoutErr("");
            }}
            customerNote={customerNote}
            setCustomerNote={setCustomerNote}
            orderType={orderType}
            setOrderType={setOrderType}
            payment={payment}
            setPayment={setPayment}
            whatsappEnabled={whatsappEnabled}
          whatsappUrl={whatsappUrl}
          orderSource={orderSource}
            setOrderSource={setOrderSource}
            geoUrl={geoUrl}
            onPickLocation={() => {
              setCheckoutErr("");
              setMapOpen(true);
            }}
            checkoutErr={checkoutErr}
            checkoutBusy={checkoutBusy}
            onBack={closeCheckoutKeepCart}
            onSubmit={() => void submitOrder()}
            onOpenOrders={() => {
              void fetchOrderHistory().catch(() => {});
              setHistoryOpen(true);
            }}
            onBackToMenu={leaveCheckoutToMenu}
          />
        ) : null}
      </AnimatePresence>
      {mapOpen && <LocationPicker value={geoUrl} t={t} close={() => setMapOpen(false)}
        choose={url => { setGeoUrl(url); setMapOpen(false); setCheckoutErr(""); }} />}
      <AnimatePresence>
        {historyOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[210] bg-black/60 flex items-end sm:items-center justify-center p-4"
            onClick={() => setHistoryOpen(false)}
          >
            <motion.div
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              className={cn(
                "w-full max-h-[90vh] overflow-y-auto text-gray-900 shadow-2xl",
                mega2Mode ? "max-w-lg rounded-[2rem] bg-[#f9f6f5] p-0" : "max-w-md rounded-2xl bg-white p-5"
              )}
              onClick={(e) => e.stopPropagation()}
            >
              {mega2Mode ? (
                <div className="sticky top-0 z-10 rounded-t-[2rem] bg-[#f9f6f5]/95 px-5 pb-4 pt-5 backdrop-blur-xl">
                  <h2 className="text-2xl font-black tracking-tight">Sifariş Tarixçəsi</h2>
                  <p className="text-xs text-gray-500">Bu cihazdan verilən sifarişlər</p>
                </div>
              ) : (
                <h2 className="text-lg font-bold mb-3">{t("my_orders")}</h2>
              )}
              {ordersHistory.length === 0 ? (
                <p className={cn("text-sm text-gray-500", mega2Mode && "px-5 pb-5")}>{t("empty_history")}</p>
              ) : (
                <ul className={cn("space-y-2", mega2Mode && "px-5 pb-5 space-y-4")}>
                  {ordersHistory.map((o) => (
                    <li
                      key={o.id}
                      className={cn(
                        "text-sm",
                        mega2Mode
                          ? "rounded-[1.5rem] bg-white p-4 shadow-[0_18px_35px_rgba(156,63,0,0.06)]"
                          : "rounded-xl border p-3"
                      )}
                    >
                      <div className="flex justify-between gap-2 items-start">
                        <div>
                          <span className="font-semibold">{t("order_label")} #{o.id}</span>
                          <p className="mt-1 text-xs text-gray-500">
                            {(o.payload?.items || [])
                              .slice(0, 2)
                              .map((it: { name?: string; qty?: number }) => `${Number(it.qty || 1)}x ${it.name || "Məhsul"}`)
                              .join(", ") || "Məhsul məlumatı yoxdur"}
                          </p>
                        </div>
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${orderStatusBadgeClass(o.status)}`}>
                          {orderStatusLabel(o.status, currentLang)}
                        </span>
                      </div>
                      <p className={cn("text-xs mt-2", mega2Mode ? "font-bold text-[var(--mt-primary)]" : "text-gray-500")}>
                        {t("total")}: ₼{Number(o.total_amount || o.payload?.total_amount || 0).toFixed(2)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType, type FormEvent } from "react";
import {
  AlertIcon,
  ArrowRightIcon,
  ChatIcon,
  CheckIcon,
  ExternalIcon,
  HeadsetIcon,
  LockIcon,
  MailIcon,
  MegaphoneIcon,
  PhoneIcon,
  SettingsIcon,
  ShieldIcon,
  type IconProps,
} from "../PageIcons";
import { Collapsible } from "../shared/Collapsible";
import { PageHero } from "../shared/PageHero";
import { btnOutline, btnPrimary } from "../shared/ui";

type ChannelKey = "email" | "sms" | "phone";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://user-api.sidra.gold";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const directToken =
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("sidra_token");
    if (directToken) return directToken;

    const currentUserRaw = localStorage.getItem("sidra_current_user");
    if (currentUserRaw) {
      const parsed = JSON.parse(currentUserRaw);
      return parsed?.token || parsed?.accessToken || null;
    }
  } catch {
    return null;
  }
  return null;
}

const channels: { key: ChannelKey; title: string; desc: string; Icon: ComponentType<IconProps> }[] = [
  { key: "email", title: "E-posta", desc: "Kampanyalar, yeni koleksiyon, özel teklifler", Icon: MailIcon },
  { key: "sms", title: "SMS", desc: "Özel indirimler ve önemli duyurular", Icon: ChatIcon },
  { key: "phone", title: "Telefon Araması", desc: "Özel teklif ve hizmet bilgilendirmeleri", Icon: PhoneIcon },
];

function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 disabled:opacity-60 ${
          checked ? "bg-ink" : "bg-line"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
      <span className="w-10 text-xs text-ink">{checked ? "Aktif" : "Kapalı"}</span>
    </div>
  );
}

export function CommunicationPreferences() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [prefs, setPrefs] = useState<Record<ChannelKey, boolean>>({
    email: true,
    sms: false,
    phone: false,
  });
  const [consentVersion, setConsentVersion] = useState("v1");
  const [emailOrderUpdates, setEmailOrderUpdates] = useState(true);
  const [smsOrderUpdates, setSmsOrderUpdates] = useState(true);
  const [prefsLoading, setPrefsLoading] = useState(false);
  const [prefsNotice, setPrefsNotice] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Mövcud əlaqə seçimlərini gətir (GET /api/v1/consent)
  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;

    let cancelled = false;
    setPrefsLoading(true);

    fetch(`${API_BASE_URL}/api/v1/consent`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (cancelled || !data) return;
        setPrefs({
          email: Boolean(data.emailMarketing),
          sms: Boolean(data.smsMarketing),
          phone: Boolean(data.phoneMarketing),
        });
        if (typeof data.consentVersion === "string") setConsentVersion(data.consentVersion);
        if (typeof data.emailOrderUpdates === "boolean") setEmailOrderUpdates(data.emailOrderUpdates);
        if (typeof data.smsOrderUpdates === "boolean") setSmsOrderUpdates(data.smsOrderUpdates);
      })
      .catch(() => {
        // Şəbəkə xətası olarsa mövcud dəyərlər qalır
      })
      .finally(() => {
        if (!cancelled) setPrefsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Bültənə Abunə Ol (POST /api/v1/home/newsletter/subscribe)
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setDone(false);

    if (!emailRe.test(email.trim())) {
      setErrorText("Lütfen geçerli bir e-posta adresi girin.");
      return;
    }
    if (!consent) {
      setErrorText("Devam edebilmek için ticari elektronik ileti onayınızı vermelisiniz.");
      return;
    }

    setErrorText("");
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/home/newsletter/subscribe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || data?.error || "Abonelik işlemi sırasında bir hata oluştu."
        );
      }

      setDone(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Sunucu ile bağlantı kurulamadı. Lütfen tekrar deneyin.";
      setErrorText(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Kanal seçimlərini yenilə (PUT /api/v1/consent)
  const handleChannelChange = async (key: ChannelKey, value: boolean) => {
    const previous = { ...prefs };
    const updated = { ...prefs, [key]: value };
    setPrefs(updated);
    setPrefsNotice(null);

    const token = getAuthToken();
    if (!token) {
      setPrefsNotice({
        type: "success",
        text: "Tercihleriniz güncellendi. Kalıcı kayıt için hesabınıza giriş yapmanız gerekir.",
      });
      return;
    }

    setPrefsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/consent`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          emailMarketing: updated.email,
          smsMarketing: updated.sms,
          phoneMarketing: updated.phone,
          emailOrderUpdates,
          smsOrderUpdates,
          consentVersion,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || data?.error || "Tercihler güncellenirken bir hata oluştu."
        );
      }

      setPrefsNotice({
        type: "success",
        text: "İletişim tercihleriniz başarıyla güncellendi.",
      });
    } catch (err: unknown) {
      setPrefs(previous);
      const msg =
        err instanceof Error
          ? err.message
          : "Tercihler kaydedilemedi. Lütfen tekrar deneyin.";
      setPrefsNotice({ type: "error", text: msg });
    } finally {
      setPrefsLoading(false);
    }
  };

  // Bütün kanallardan çıx (POST /api/v1/consent/unsubscribe)
  const handleUnsubscribeAll = async () => {
    const previous = { ...prefs };
    setPrefs({ email: false, sms: false, phone: false });
    setPrefsNotice(null);

    const token = getAuthToken();
    if (!token) {
      setPrefsNotice({
        type: "success",
        text: "Tüm ticari ileti izinleriniz kapatıldı.",
      });
      return;
    }

    setPrefsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/consent/unsubscribe`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || data?.error || "Abonelik iptali sırasında bir hata oluştu."
        );
      }

      setPrefsNotice({
        type: "success",
        text: "Tüm pazarlama kanallarından başarıyla çıkış yapıldı.",
      });
    } catch (err: unknown) {
      setPrefs(previous);
      const msg =
        err instanceof Error
          ? err.message
          : "İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin.";
      setPrefsNotice({ type: "error", text: msg });
    } finally {
      setPrefsLoading(false);
    }
  };

  return (
    <div className="space-y-4 font-sans text-ink">
      <PageHero
        crumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Hesabım", href: "/hesabim" },
          { label: "İletişim Tercihleri" },
        ]}
        title="İletişim Tercihleri"
        subtitle="Ticari Elektronik İleti Tercihlerinizi Yönetin"
        description="SIDRA’dan kampanya, yeni koleksiyon, özel teklifler ve hizmet duyuruları hakkında bilgilendirme almak için iletişim tercihlerinizi belirleyin. Tercihlerinizi dilediğiniz zaman değiştirebilir veya iptal edebilirsiniz."
      />

      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[1.45fr_1fr] lg:gap-4">
        {/* Bültene Abone Ol */}
        <section className="order-1 rounded-2xl border border-line bg-white/70 p-4 lg:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700 lg:h-11 lg:w-11">
              <MailIcon className="h-5 w-5" />
            </span>
            <h2 className="font-serif text-base text-ink lg:text-xl">Bülten’e Abone Olun</h2>
          </div>
          <p className="mt-3 hidden text-sm text-ink-soft lg:block">
            Yeni koleksiyonlar, özel teklifler ve ilham verici içerikler için e-posta bültenimize abone olun.
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-4 space-y-3">
            <div className="relative">
              <label htmlFor="newsletter-email" className="sr-only">
                E-posta adresiniz
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                disabled={submitting}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorText) setErrorText("");
                }}
                placeholder="E-posta adresiniz"
                autoComplete="email"
                className="h-12 w-full rounded-lg border border-line bg-white px-4 pr-11 text-sm text-ink placeholder:text-ink-soft focus:border-ink focus:outline-none disabled:opacity-60"
              />
              <MailIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            </div>

            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={consent}
                disabled={submitting}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  if (e.target.checked) setErrorText("");
                }}
                className="peer sr-only"
              />
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border border-ink-soft bg-white text-white peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ink/40">
                {consent && <CheckIcon className="h-3.5 w-3.5" />}
              </span>
              <span className="text-xs leading-relaxed text-ink lg:text-sm">
                Kampanya, özel teklif, yeni ürün ve benzeri tanıtım içeriklerinin e-posta yoluyla tarafıma iletilmesini
                kabul ediyorum.
                <span className="mt-1 block text-[11px] text-ink-soft lg:text-xs">
                  Bu onay, ticari elektronik ileti gönderimi için gereklidir.
                </span>
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className={`${btnPrimary} w-full disabled:cursor-not-allowed disabled:opacity-70`}
            >
              {submitting ? (
                "Gönderiliyor..."
              ) : (
                <>
                  Abone Ol <ArrowRightIcon className="h-4 w-4" />
                </>
              )}
            </button>

            {errorText && (
              <p role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 lg:text-sm">
                <AlertIcon className="h-4 w-4 shrink-0" />
                {errorText}
              </p>
            )}
            {done && (
              <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800 lg:text-sm">
                Bültene abone oldunuz. Teşekkür ederiz!
              </p>
            )}
          </form>
        </section>

        {/* Ticari Elektronik İleti Hakkında */}
        <div className="order-3 lg:order-0">
          <Collapsible
            title="Ticari Elektronik İleti Hakkında"
            icon={<MegaphoneIcon className="h-5 w-5" />}
            tone="amber"
            className="h-full"
          >
            <p className="text-xs leading-relaxed text-ink-soft lg:text-sm">
              Türkiye’deki yasal düzenlemeler gereği, tüketicilere kampanya, tanıtım ve benzeri ticari elektronik
              iletiler yalnızca önceden açık onay ile gönderilebilir.
            </p>
            <ul className="mt-3 space-y-2">
              {[
                "Onayınız tamamen isteğe bağlıdır.",
                "Dilediğiniz zaman iptal edebilirsiniz.",
                "Tüm izinler İYS (İleti Yönetim Sistemi) üzerinden yönetilmektedir.",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2 text-xs text-ink lg:text-sm">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  {t}
                </li>
              ))}
            </ul>
            <Link href="/ticari-elektronik-ileti" className={`${btnOutline} mt-5 w-full sm:w-auto`}>
              Daha Fazla Bilgi <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </Collapsible>
        </div>

        {/* İletişim Kanalları */}
        <section className="order-2 rounded-2xl border border-line bg-white/70 p-4 lg:order-0 lg:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700 lg:h-11 lg:w-11">
              <SettingsIcon className="h-5 w-5" />
            </span>
            <h2 className="font-serif text-base text-ink lg:text-xl">İletişim Kanalları</h2>
          </div>
          <p className="mt-3 text-xs text-ink-soft lg:text-sm">Hangi kanallardan bilgilendirilmek istediğinizi seçin.</p>

          <ul className="mt-3 space-y-2">
            {channels.map(({ key, title, desc, Icon }) => (
              <li key={key} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3 lg:px-4">
                <Icon className="h-5 w-5 shrink-0 text-ink" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{title}</p>
                  <p className="text-xs text-ink-soft">{desc}</p>
                </div>
                <Toggle
                  label={`${title} bildirimleri`}
                  checked={prefs[key]}
                  disabled={prefsLoading}
                  onChange={(v) => handleChannelChange(key, v)}
                />
              </li>
            ))}
          </ul>

          {prefsNotice && (
            <p
              role={prefsNotice.type === "error" ? "alert" : "status"}
              className={`mt-3 rounded-lg border px-3 py-2 text-xs lg:text-sm ${
                prefsNotice.type === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {prefsNotice.text}
            </p>
          )}
        </section>

        {/* İYS + Verileriniz Güvende */}
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <div className="order-4 lg:order-0">
            <Collapsible
              title="İYS (İleti Yönetim Sistemi)"
              icon={<ShieldIcon className="h-5 w-5" />}
              iconClassName="bg-sky-100 text-sky-600"
              tone="blue"
            >
              <p className="text-xs leading-relaxed text-ink-soft lg:text-sm">
                Verdiğiniz ticari elektronik iletiler, Ticaret Bakanlığı’nın İYS sistemi üzerinden güvenli şekilde
                kayıt altına alınır. İYS üzerinden tüm izinlerinizi görüntüleyebilir, değiştirebilir veya iptal
                edebilirsiniz.
              </p>
              <a
                href="https://iys.org.tr"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-ink underline underline-offset-4 hover:text-ink-soft lg:text-sm"
              >
                İYS’yi Ziyaret Et <ExternalIcon className="h-3.5 w-3.5" />
              </a>
            </Collapsible>
          </div>

          <div className="order-5 lg:order-0">
            <Collapsible
              title="Verileriniz Güvende"
              icon={<LockIcon className="h-5 w-5" />}
              tone="amber"
            >
              <p className="text-xs leading-relaxed text-ink-soft lg:text-sm">
                Kişisel verileriniz, KVKK kapsamında korunur ve yalnızca verdiğiniz onay doğrultusunda kullanılır.
              </p>
              <Link
                href="/gizlilik-politikasi"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-ink underline underline-offset-4 hover:text-ink-soft lg:text-sm"
              >
                Gizlilik Politikası <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </Collapsible>
          </div>
        </div>
      </div>

      {/* İptal banneri */}
      <section className="flex flex-col gap-4 rounded-2xl bg-amber-100/60 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
        <div className="flex items-start gap-3 lg:items-center">
          <HeadsetIcon className="h-9 w-9 shrink-0 text-amber-700 lg:h-12 lg:w-12" />
          <div>
            <h2 className="font-serif text-base text-ink lg:text-xl">Tercihlerinizi Dilediğiniz Zaman Değiştirebilirsiniz</h2>
            <p className="mt-1 text-xs text-ink-soft lg:text-sm">
              İletişim tercihlerinizi hesabınızdan yönetebilir veya tüm ticari elektronik ileti izinlerinizi tek
              seferde iptal edebilirsiniz.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={prefsLoading}
          onClick={handleUnsubscribeAll}
          className={`${btnOutline} w-full shrink-0 disabled:opacity-60 lg:w-auto lg:min-w-56`}
        >
          Tümünden Çık
        </button>
      </section>
    </div>
  );
}
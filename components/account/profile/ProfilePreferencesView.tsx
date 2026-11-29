"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import type { ChipKey, ObjKey, Prefs } from "./types";
import {
  COUNTRIES, CURRENCIES, GEMSTONES, INITIAL_PREFS, INTERESTS, LANGUAGES, MATERIALS, NECKLACE_LENGTHS, RING_SIZES, STYLES,
} from "./data";
import { ChipGroup, INPUT, SelectField, Section, Switch } from "./controls";
import {
  ArrowRightIcon, BellIcon, CartIcon, GemIcon, GlobeIcon, InfoIcon, PencilIcon, RefreshIcon, ShieldIcon, SparkleIcon, TruckIcon, UserIcon,
} from "./icons";
import { fetchProfileAndPreferences, saveProfileAndPreferences } from "@/lib/api/profile";

const BTN =
  "inline-flex h-12 w-full items-center justify-center rounded-md border px-5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50";

const fmtDob = (iso: string) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not set";
const countOn = (o: Record<string, boolean>) => Object.values(o).filter(Boolean).length;

export function ProfilePreferencesView({ initial = INITIAL_PREFS }: { initial?: Prefs }) {
  const uid = useId();
  const [saved, setSaved] = useState<Prefs>(initial);
  const [draft, setDraft] = useState<Prefs>(initial);
  const [editing, setEditing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const remote = await fetchProfileAndPreferences(initial);
        if (!active) return;
        setSaved(remote);
        setDraft(remote);
      } catch (err) {
        if (!active) return;
        setFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Could not load profile from server.",
        });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initial]);

  const dirty = useMemo(() => JSON.stringify(saved) !== JSON.stringify(draft), [saved, draft]);

  const patch = <K extends ObjKey>(key: K, value: Partial<Prefs[K]>) => {
    setDraft((d) => ({ ...d, [key]: { ...d[key], ...value } }) as Prefs);
    setFeedback(null);
  };
  const toggleChip = (key: ChipKey, value: string) => {
    setDraft((d) => ({ ...d, [key]: d[key].includes(value) ? d[key].filter((x) => x !== value) : [...d[key], value] }));
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !dirty) return;
    setSaving(true);
    setFeedback(null);
    try {
      const { message } = await saveProfileAndPreferences(draft);
      setSaved(draft);
      setEditing(false);
      setFeedback({ type: "success", text: message });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save changes.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(saved);
    setEditing(false);
    setFeedback(null);
  };

  const { profile, region, personal, comms, shopping } = draft;
  const jewellerySummary = [...draft.interests, ...draft.materials, ...draft.gemstones, ...draft.styles].join(", ") || "No preferences selected";
  const id = (n: string) => `${uid}-${n}`;

  return (
    <div className="space-y-6">
      {loading && (
        <p role="status" className="text-xs text-muted">Loading profile preferences...</p>
      )}

      <form onSubmit={handleSave} noValidate>
        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
          <div className="contents lg:flex lg:flex-col lg:gap-6">
            <Section className="order-1 lg:order-none" icon={<UserIcon />} title="Personal Information"
              summary={`${profile.fullName} • ${fmtDob(profile.dob)}`}>
              <dl className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 text-sm">
                <dt><label htmlFor={id("name")} className="text-muted">Full Name</label></dt>
                <dd>{editing
                  ? <input id={id("name")} autoComplete="name" value={profile.fullName} onChange={(e) => patch("profile", { fullName: e.target.value })} className={INPUT} />
                  : <span className="text-ink">{profile.fullName}</span>}</dd>
                <dt><label htmlFor={id("email")} className="text-muted">Email Address</label></dt>
                <dd>{editing
                  ? <input id={id("email")} type="email" autoComplete="email" value={profile.email} onChange={(e) => patch("profile", { email: e.target.value })} className={INPUT} />
                  : <span className="break-all text-ink">{profile.email}</span>}</dd>
                <dt><label htmlFor={id("phone")} className="text-muted">Phone Number</label></dt>
                <dd>{editing
                  ? <input id={id("phone")} type="tel" autoComplete="tel" value={profile.phone} onChange={(e) => patch("profile", { phone: e.target.value })} className={INPUT} />
                  : <span className="text-ink">{profile.phone}</span>}</dd>
                <dt><label htmlFor={id("dob")} className="text-muted">Date of Birth</label></dt>
                <dd>{editing
                  ? <input id={id("dob")} type="date" autoComplete="bday" value={profile.dob} onChange={(e) => patch("profile", { dob: e.target.value })} className={INPUT} />
                  : <span className="text-ink">{fmtDob(profile.dob)} <span className="text-xs text-muted">(Optional)</span></span>}</dd>
              </dl>
              <div className="mt-4 flex justify-end">
                <button type="button" onClick={() => setEditing((v) => !v)} aria-pressed={editing}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-ink/80 bg-white px-4 text-xs font-medium text-ink hover:bg-sand">
                  <PencilIcon width={14} height={14} /> {editing ? "Done" : "Edit Profile"}
                </button>
              </div>
            </Section>

            <Section className="order-3 lg:order-none" icon={<GemIcon />} title="Jewellery Preferences" summary={jewellerySummary}>
              <div className="space-y-4">
                <ChipGroup label="I'm interested in" options={INTERESTS} selected={draft.interests} onToggle={(v) => toggleChip("interests", v)} />
                <ChipGroup label="Preferred Materials" options={MATERIALS} selected={draft.materials} onToggle={(v) => toggleChip("materials", v)} />
                <ChipGroup label="Preferred Gemstones" options={GEMSTONES} selected={draft.gemstones} onToggle={(v) => toggleChip("gemstones", v)} />
                <ChipGroup label="Preferred Styles" options={STYLES} selected={draft.styles} onToggle={(v) => toggleChip("styles", v)} />
              </div>
            </Section>

            <Section className="order-6 lg:order-none" icon={<BellIcon />} title="Communication Preferences" summary={`${countOn(comms)} emails enabled`}>
              <div className="divide-y divide-line/60">
                <Switch label="Email offers and promotions" checked={comms.offers} onChange={(v) => patch("comms", { offers: v })} />
                <Switch label="New arrivals and collections" checked={comms.arrivals} onChange={(v) => patch("comms", { arrivals: v })} />
                <Switch label="Wishlist price drops" checked={comms.priceDrops} onChange={(v) => patch("comms", { priceDrops: v })} />
                <Switch label="Brand updates and stories" checked={comms.brands} onChange={(v) => patch("comms", { brands: v })} />
              </div>
              <Link href="/account/notifications" className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink underline underline-offset-2">
                Manage notifications <ArrowRightIcon width={13} height={13} />
              </Link>
            </Section>
          </div>

          <div className="contents lg:flex lg:flex-col lg:gap-6">
            <Section className="order-2 lg:order-none" icon={<GlobeIcon />} title="Language & Region"
              summary={`${region.language} • ${region.country} • ${region.currency}`}>
              <div className="space-y-3">
                <SelectField label="Language" value={region.language} options={LANGUAGES} onChange={(v) => patch("region", { language: v })} />
                <SelectField label="Country / Region" value={region.country} options={COUNTRIES} onChange={(v) => patch("region", { country: v })} />
                <SelectField label="Currency" value={region.currency} options={CURRENCIES} onChange={(v) => patch("region", { currency: v })} />
              </div>
              <p className="mt-3 flex items-start gap-2 text-xs text-muted">
                <InfoIcon width={14} height={14} className="mt-0.5 shrink-0 text-ink" />
                This helps us show the right prices, availability and content for your region.
              </p>
            </Section>

            <Section className="order-4 lg:order-none" icon={<SparkleIcon />} title="Personalisation"
              summary={`Ring size: ${personal.ringSize} • Necklace: ${personal.necklace} cm`}>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <SelectField className="flex-1" label="Ring Size" value={personal.ringSize} options={RING_SIZES} onChange={(v) => patch("personal", { ringSize: v })} />
                  <Link href="/account/sizes" className="shrink-0 text-xs text-ink underline underline-offset-2">Manage sizes</Link>
                </div>
                <SelectField label="Necklace Length" value={personal.necklace} options={NECKLACE_LENGTHS} onChange={(v) => patch("personal", { necklace: v })} />
                <div className="grid grid-cols-[100px_minmax(0,1fr)] items-start gap-3">
                  <label htmlFor={id("engr")} className="pt-3 text-xs leading-tight text-muted">Engraving Preference <span className="block">(Optional)</span></label>
                  <input id={id("engr")} value={personal.engraving} onChange={(e) => patch("personal", { engraving: e.target.value })}
                    placeholder="e.g. initials, special dates" className={INPUT} />
                </div>
              </div>
            </Section>

            <Section className="order-5 lg:order-none" icon={<CartIcon />} title="Shopping Preferences" summary={`${countOn(shopping)} preferences enabled`}>
              <div className="divide-y divide-line/60">
                <Switch label="Show recently viewed items" checked={shopping.recentlyViewed} onChange={(v) => patch("shopping", { recentlyViewed: v })} />
                <Switch label="Remember my sizes" checked={shopping.rememberSizes} onChange={(v) => patch("shopping", { rememberSizes: v })} />
                <Switch label="Personalised recommendations" helper="Get better suggestions based on your taste and activity."
                  checked={shopping.recommendations} onChange={(v) => patch("shopping", { recommendations: v })} />
              </div>
            </Section>

            <Section className="order-7 lg:order-none" icon={<ShieldIcon />} title="Privacy" summary="Your data is safe with us">
              <p className="text-xs leading-relaxed text-muted">
                Your personal data is safe with us. You can update your preferences anytime, and we never share your information without your consent.
              </p>
              <Link href="/privacy" className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink underline underline-offset-2">
                Read our Privacy Policy <ArrowRightIcon width={13} height={13} />
              </Link>
            </Section>

            <div className="order-8 space-y-3 pt-1 lg:order-none">
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="submit" disabled={!dirty || saving} className={`${BTN} border-ink bg-ink text-white hover:bg-ink/85`}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button type="button" onClick={handleDiscard} disabled={!dirty || saving} className={`${BTN} border-ink/80 bg-white text-ink hover:bg-sand`}>
                  Discard Changes
                </button>
              </div>
              <p
                role="status"
                className={`min-h-5 text-center text-xs ${
                  feedback?.type === "error"
                    ? "text-[#B3261E]"
                    : feedback?.type === "success"
                      ? "text-emerald-800"
                      : "text-muted"
                }`}
              >
                {feedback ? feedback.text : ""}
              </p>
            </div>
          </div>
        </div>
      </form>

      <section aria-labelledby="promo-title"
        className="relative hidden min-h-[130px] items-center overflow-hidden rounded-xl bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] p-6 sm:flex lg:p-8">
        <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right opacity-80" />
        <div className="relative max-w-sm">
          <h2 id="promo-title" className="font-serif text-2xl leading-tight text-ink">Made more personal,<br />just for you.</h2>
          <p className="mt-1 text-xs text-ink/80">Curated jewellery. Thoughtful experiences. A more beautiful tomorrow.</p>
          <Link href="/collections" className="mt-3 inline-flex h-9 items-center gap-2 rounded-md border border-ink/80 bg-white/80 px-4 text-xs font-medium text-ink hover:bg-white">
            Discover Collections <ArrowRightIcon width={13} height={13} />
          </Link>
        </div>
      </section>

      <TrustStrip />
    </div>
  );
}

const TRUST = [
  { icon: ShieldIcon, title: "Secure Payments", text: "Your information is encrypted" },
  { icon: TruckIcon, title: "Insured Global Delivery", text: "To 100+ countries" },
  { icon: RefreshIcon, title: "Easy Returns", text: "Hassle-free within 30 days" },
  { icon: GemIcon, title: "Authenticity Guaranteed", text: "Every piece is verified" },
];

function TrustStrip() {
  return (
    <ul className="hidden grid-cols-4 gap-4 border-t border-line pt-6 sm:grid lg:gap-6">
      {TRUST.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex flex-col items-center gap-2 text-center lg:flex-row lg:text-left">
          <Icon width={26} height={26} strokeWidth={1.3} className="shrink-0 text-ink" />
          <div>
            <p className="text-[11px] font-semibold leading-tight text-ink lg:text-xs">{title}</p>
            <p className="hidden text-xs text-muted lg:block">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
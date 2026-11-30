import type { Address } from "./types";
import { getCountry, SHIPPING_LABEL } from "./data";
import { CardIcon, PencilIcon, PhoneIcon, PinIcon, StarIcon, TrashIcon, TruckIcon } from "./icons";

interface Props {
  address: Address;
  isDefault?: boolean;
  onEdit: () => void;
  onSetDefault?: () => void;
  onSetBilling?: () => void;
  onRemove?: () => void;
}

const action =
  "inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-xs text-ink transition hover:text-ink/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:text-muted/60 disabled:hover:text-muted/60";

export function AddressCard({ address: a, isDefault = false, onEdit, onSetDefault, onSetBilling, onRemove }: Props) {
  const country = getCountry(a.countryCode);
  const line1 = [a.street, a.building ? `Bld ${a.building}` : undefined, a.apartment].filter(Boolean).join(", ");
  const line2 = [a.state, a.city, a.postalCode, country.name].filter(Boolean).join(", ");

  return (
    <article aria-label={`Address of ${a.fullName}`}
      className="rounded-xl border border-line bg-white/80 p-4 shadow-[0_1px_2px_rgba(60,40,20,.04)] sm:p-5">
      {isDefault && (
        <span className="mb-3 inline-block rounded-md bg-sand px-2.5 py-1 text-[11px] font-medium text-[#7A4E20]">Default</span>
      )}

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-8">
        <div className="flex gap-3">
          <PinIcon className="mt-0.5 shrink-0 text-ink" />
          <div className="min-w-0 text-xs leading-relaxed text-muted">
            <p className="text-sm font-semibold text-ink">{a.fullName}</p>
            <p>{line1}</p>
            <p>{line2}</p>
            <p className="mt-2 flex items-center gap-2"><PhoneIcon width={14} height={14} className="text-ink" />{a.phone}</p>
          </div>
        </div>

        <dl className="space-y-3 text-xs sm:border-l sm:border-line sm:pl-8">
          <div className="flex gap-3">
            <TruckIcon width={16} height={16} className="mt-0.5 shrink-0 text-ink" />
            <div><dt className="text-ink">Delivery</dt><dd className="text-muted">{SHIPPING_LABEL[a.shipping]}</dd></div>
          </div>
          <div className="flex gap-3">
            <CardIcon width={16} height={16} className="mt-0.5 shrink-0 text-ink" />
            <div>
              <dt className="text-ink">Billing</dt>
              <dd className="text-muted">{a.billingSameAsDelivery ? "Same as delivery address" : "Different billing address"}</dd>
            </div>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line pt-3">
        <button type="button" onClick={onEdit} className={action}><PencilIcon width={14} height={14} /> Edit</button>
        {isDefault ? (
          <button type="button" onClick={onSetBilling} className={action}><CardIcon width={14} height={14} /> Set as Billing</button>
        ) : (
          <button type="button" onClick={onSetDefault} className={action}><StarIcon width={14} height={14} /> Set as Default</button>
        )}
        <button type="button" onClick={onRemove} disabled={isDefault} aria-disabled={isDefault}
          title={isDefault ? "The default address can't be removed" : undefined}
          className={`${action} ${isDefault ? "" : "!text-[#B3261E] hover:!text-[#8A1C16]"}`}>
          <TrashIcon width={14} height={14} /> Remove
        </button>
      </div>
    </article>
  );
}

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Car, Link2, User, UserCheck, type LucideIcon } from "lucide-react";

export type Tone = "maroon" | "teal" | "amber" | "green" | "red" | "neutral";

/** Section heading with an icon tile. */
export function SectionTitle({
  icon: Icon,
  children,
  aside,
}: {
  icon: LucideIcon;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <h3 className="dx-section-title">
      <span className="dx-section-title__icon" aria-hidden="true">
        <Icon />
      </span>
      <span>{children}</span>
      {aside && <span className="dx-section-title__aside">{aside}</span>}
    </h3>
  );
}

/** Icon + label + value tile. Must be rendered inside a <dl>. */
export function Stat({
  icon: Icon,
  name,
  value,
  detail,
  tone = "maroon",
  large = false,
}: {
  icon: LucideIcon;
  name: string;
  value: string;
  detail?: string;
  tone?: Tone;
  large?: boolean;
}) {
  return (
    <div className={`dx-stat dx-stat--${tone}${large ? " dx-stat--lg" : ""}`}>
      <span className="dx-stat__icon" aria-hidden="true">
        <Icon />
      </span>
      <dt>{name}</dt>
      <dd>
        {value}
        {detail && <small>{detail}</small>}
      </dd>
    </div>
  );
}

/** Driver ↔ Vehicle pair used by the recommendation and the pending review. */
export function ResourcePair({
  driver,
  vehicle,
  eligible = false,
}: {
  driver: { full_name: string; driver_code: string };
  vehicle: { display_name: string; plate_number: string };
  eligible?: boolean;
}) {
  return (
    <div className="dx-pair">
      <article className="dx-person dx-person--driver">
        <span className="dx-avatar" aria-hidden="true">
          <User />
        </span>
        <div>
          <small>Recommended driver</small>
          <strong>{driver.full_name}</strong>
          <span>
            {driver.driver_code}
            {eligible && (
              <em className="dx-ok-chip">
                <UserCheck aria-hidden="true" />
                Eligible
              </em>
            )}
          </span>
        </div>
      </article>
      <span className="dx-pair__link" aria-hidden="true">
        <Link2 />
      </span>
      <article className="dx-person dx-person--vehicle">
        <span className="dx-avatar" aria-hidden="true">
          <Car />
        </span>
        <div>
          <small>Recommended vehicle</small>
          <strong>{vehicle.display_name}</strong>
          <span>{vehicle.plate_number}</span>
        </div>
      </article>
    </div>
  );
}

/**
 * Dimmed backdrop behind a dispatch drawer. It is `position: fixed` and starts
 * below the app topbar (via --app-navbar-height in CSS) and to the right of the
 * sidebar (measured from the `.content` host), so neither is covered.
 */
export function DrawerBackdrop({ onClick }: { onClick: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const host = el?.closest<HTMLElement>(".content");
    if (!el || !host) return;
    const sync = () => {
      el.style.left = `${Math.max(0, host.getBoundingClientRect().left)}px`;
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(host);
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, []);
  return (
    <div
      ref={ref}
      className="dispatch-drawer-backdrop"
      aria-hidden="true"
      onClick={onClick}
    />
  );
}

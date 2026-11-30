"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Bot,
  BrainCircuit,
  BriefcaseBusiness,
  CalendarDays,
  LayoutDashboard,
  Lock,
  PenTool,
  ShieldCheck,
  WalletCards,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";


export type AppSidebarNavIcon =
  | "dashboard"
  | "secretary"
  | "social"
  | "calendar"
  | "conference"
  | "filmmaker"
  | "design"
  | "crm"
  | "finance"
  | "mindmap";


export type AppSidebarNavItem = {
  name: string;
  path: string;
  href: string;
  blocked: boolean;
  icon: AppSidebarNavIcon;
  activePrefixes: string[];
  excludePrefixes?: string[];
  badge?: string;
  groupStart?: boolean;
};


const iconMap: Record<
  AppSidebarNavIcon,
  LucideIcon
> = {
  dashboard: LayoutDashboard,
  secretary: Bot,
  social: Users,
  calendar: CalendarDays,
  conference: ShieldCheck,
  filmmaker: Video,
  design: PenTool,
  crm: BriefcaseBusiness,
  finance: WalletCards,
  mindmap: BrainCircuit,
};


function matchesPrefix(
  pathname: string,
  prefix: string
) {
  return (
    pathname === prefix ||
    pathname.startsWith(
      `${prefix}/`
    )
  );
}


function itemIsActive(
  pathname: string,
  item: Pick<
    AppSidebarNavItem,
    "blocked" | "activePrefixes" | "excludePrefixes"
  >
) {
  if (item.blocked) {
    return false;
  }

  if (
    item.excludePrefixes?.some(
      (prefix) =>
        matchesPrefix(
          pathname,
          prefix
        )
    )
  ) {
    return false;
  }

  return item.activePrefixes.some(
    (prefix) =>
      matchesPrefix(
        pathname,
        prefix
      )
  );
}


function DockItem({
  item,
  active,
}: {
  item: AppSidebarNavItem;
  active: boolean;
}) {
  const Icon =
    iconMap[item.icon];

  return (
    <div className="ap-dock-item">
      {item.groupStart ? (
        <span
          className="ap-dock-separator"
          aria-hidden="true"
        />
      ) : null}

      <Link
        href={item.href}
        aria-current={
          active
            ? "page"
            : undefined
        }
        aria-label={item.name}
        className={[
          "ap-dock-link",
          active
            ? "is-active"
            : "",
          item.blocked
            ? "is-blocked"
            : "",
        ].join(" ")}
      >
        <span className="ap-dock-icon">
          <Icon
            size={19}
            strokeWidth={1.8}
          />
        </span>

        <span className="ap-dock-label">
          {item.name}
        </span>

        {item.blocked ? (
          <span
            className="ap-dock-lock"
            title="Recurso indisponível no plano atual"
          >
            <Lock size={11} />
          </span>
        ) : null}

        {item.badge &&
        !item.blocked ? (
          <span className="ap-dock-badge">
            {item.badge}
          </span>
        ) : null}
      </Link>
    </div>
  );
}


// Lista de modulos do Dock. O <nav> fica no AppSidebar, que pode
// intercalar links proprios (ex.: Conferencia) entre os grupos.
export function AppSidebarNav({
  items,
}: {
  items: AppSidebarNavItem[];
}) {
  const pathname =
    usePathname();

  return (
    <>
      {items.map((item) => (
        <DockItem
          key={item.name}
          item={item}
          active={itemIsActive(
            pathname,
            item
          )}
        />
      ))}
    </>
  );
}


// Link avulso do Dock (mesmo visual e destaque de ativo dos modulos).
export function AppDockLink({
  href,
  name,
  icon,
  activePrefixes,
  groupStart = false,
}: {
  href: string;
  name: string;
  icon: AppSidebarNavIcon;
  activePrefixes: string[];
  groupStart?: boolean;
}) {
  const pathname =
    usePathname();

  const item: AppSidebarNavItem = {
    name,
    path: href,
    href,
    blocked: false,
    icon,
    activePrefixes,
    groupStart,
  };

  return (
    <DockItem
      item={item}
      active={itemIsActive(
        pathname,
        item
      )}
    />
  );
}

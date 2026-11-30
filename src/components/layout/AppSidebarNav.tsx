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
  Send,
  WalletCards,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";


export type AppSidebarNavItem = {
  name: string;
  path: string;
  href: string;
  blocked: boolean;
  icon:
    | "dashboard"
    | "secretary"
    | "social"
    | "calendar"
    | "ready"
    | "filmmaker"
    | "design"
    | "crm"
    | "finance"
    | "mindmap";
  activePrefixes: string[];
  badge?: string;
  groupStart?: boolean;
};


const iconMap: Record<
  AppSidebarNavItem["icon"],
  LucideIcon
> = {
  dashboard: LayoutDashboard,
  secretary: Bot,
  social: Users,
  calendar: CalendarDays,
  ready: Send,
  filmmaker: Video,
  design: PenTool,
  crm: BriefcaseBusiness,
  finance: WalletCards,
  mindmap: BrainCircuit,
};


function itemIsActive(
  pathname: string,
  item: AppSidebarNavItem
) {
  if (item.blocked) {
    return false;
  }

  return item.activePrefixes.some(
    (prefix) =>
      pathname === prefix ||
      pathname.startsWith(
        `${prefix}/`
      )
  );
}


export function AppSidebarNav({
  items,
}: {
  items: AppSidebarNavItem[];
}) {
  const pathname =
    usePathname();

  return (
    <nav className="ap-dock-nav">
      {items.map((item) => {
        const Icon =
          iconMap[item.icon];

        const active =
          itemIsActive(
            pathname,
            item
          );

        return (
          <div
            key={item.name}
            className="ap-dock-item"
          >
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
      })}
    </nav>
  );
}

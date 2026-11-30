import Link from "next/link";

import {
  CalendarDays,
  CreditCard,
  FileText,
  Headphones,
  Palette,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";

import {
  AppDockLink,
  AppSidebarNav,
  type AppSidebarNavItem,
} from "@/components/layout/AppSidebarNav";

import {
  AppDockFrame,
} from "@/components/layout/AppDockFrame";

import {
  requireCurrentUser,
} from "@/lib/auth";

import {
  isCommanderUser,
} from "@/lib/commanderAccess";

import {
  t,
} from "@/lib/i18n";

import {
  getLocale,
} from "@/lib/i18n-server";

import {
  hasPermission,
  type PermissionKey,
} from "@/lib/userAccess";

import {
  canUseFeature,
  getCurrentUserSaasAccess,
  type SaasFeature,
} from "@/lib/saasAccess";


type MenuDefinition = {
  name: string;
  path: string;
  permission: PermissionKey;
  requiredFeature?: SaasFeature;
  icon: AppSidebarNavItem["icon"];
  activePrefixes: string[];
  excludePrefixes?: string[];
  // "primary": antes da Conferencia; "secondary": depois dela.
  zone: "primary" | "secondary";
};


// AprovUp V5.1 Glass: menu lateral flutuante (Dock).
// As regras de permissao e de plano continuam as mesmas da V2.
// V5.1: "Pronto para Postar" saiu do Dock (segue acessivel pelas telas
// de Social Media) e a Conferencia ocupa o lugar dele, logo apos o
// Calendario editorial.
export async function AppSidebar() {
  const locale =
    await getLocale();

  const user =
    await requireCurrentUser();

  const access =
    await getCurrentUserSaasAccess();

  const isSaasAdmin =
    isCommanderUser(
      user
    );


  const definitions: MenuDefinition[] = [
    {
      name:
        t(locale, "nav.dashboard"),
      icon:
        "dashboard",
      path:
        "/operacao",
      permission:
        "dashboard.view",
      zone:
        "primary",
      activePrefixes: [
        "/operacao",
      ],
    },

    {
      name:
        t(locale, "nav.secretary"),
      icon:
        "secretary",
      path:
        hasPermission(
          user,
          "settings.manage"
        )
          ? "/secretaria"
          : "/secretaria/reunioes",
      permission:
        "secretary.use",
      zone:
        "primary",
      activePrefixes: [
        "/secretaria",
      ],
    },

    {
      name:
        t(locale, "nav.socialMedia"),
      icon:
        "social",
      path:
        "/clientes",
      permission:
        "social.view",
      zone:
        "primary",
      activePrefixes: [
        "/clientes",
        "/social-media",
      ],
      excludePrefixes: [
        "/social-media/diretoria",
      ],
    },

    {
      name:
        t(locale, "nav.editorialCalendar"),
      icon:
        "calendar",
      path:
        "/calendario-editorial",
      permission:
        "social.view",
      zone:
        "primary",
      activePrefixes: [
        "/calendario-editorial",
      ],
    },

    {
      name:
        t(locale, "nav.design"),
      icon:
        "design",
      path:
        "/design",
      permission:
        "design.view",
      zone:
        "secondary",
      activePrefixes: [
        "/design",
      ],
    },

    {
      name:
        t(locale, "nav.filmmaker"),
      icon:
        "filmmaker",
      path:
        "/filmmaker",
      permission:
        "filmmaker.view",
      zone:
        "secondary",
      activePrefixes: [
        "/filmmaker",
        "/captacoes",
      ],
    },

    {
      name:
        t(locale, "nav.crm"),
      icon:
        "crm",
      path:
        "/crm",
      permission:
        "crm.view",
      requiredFeature:
        "crm",
      zone:
        "secondary",
      activePrefixes: [
        "/crm",
      ],
    },

    {
      name:
        t(locale, "nav.finance"),
      icon:
        "finance",
      path:
        "/financas",
      permission:
        "settings.manage",
      zone:
        "secondary",
      activePrefixes: [
        "/financas",
      ],
    },

    {
      name:
        t(locale, "nav.mindMap"),
      icon:
        "mindmap",
      path:
        "/mapa-mental",
      permission:
        "mindmap.view",
      zone:
        "secondary",
      activePrefixes: [
        "/mapa-mental",
      ],
    },
  ];


  const allowed =
    definitions
      .filter(
        (item) =>
          hasPermission(
            user,
            item.permission
          )
      )
      .map(
        (item) => {
          const blocked =
            item.requiredFeature
              ? !canUseFeature(
                  access,
                  item.requiredFeature
                )
              : false;

          return {
            name:
              item.name,
            path:
              item.path,
            href:
              blocked
                ? "/acesso-bloqueado"
                : item.path,
            blocked,
            icon:
              item.icon,
            activePrefixes:
              item.activePrefixes,
            excludePrefixes:
              item.excludePrefixes,
            zone:
              item.zone,
          };
        }
      );


  // Separador visual sempre que o grupo muda (inicio, social,
  // producao, gestao), considerando so os modulos visiveis ao usuario.
  const groupOf: Record<
    AppSidebarNavItem["icon"],
    string
  > = {
    dashboard: "home",
    secretary: "home",
    social: "social",
    calendar: "social",
    conference: "social",
    design: "production",
    filmmaker: "production",
    crm: "business",
    finance: "business",
    mindmap: "business",
  };

  const grouped =
    allowed.map(
      (item, index) => ({
        ...item,
        groupStart:
          index > 0 &&
          groupOf[item.icon] !==
            groupOf[allowed[index - 1].icon],
      })
    );


  const primaryItems: AppSidebarNavItem[] =
    grouped.filter(
      (item) =>
        item.zone ===
        "primary"
    );

  const secondaryItems: AppSidebarNavItem[] =
    grouped.filter(
      (item) =>
        item.zone ===
        "secondary"
    );


  const canManageSettings =
    hasPermission(
      user,
      "settings.manage"
    );


  return (
    <AppDockFrame
      expandLabel={t(locale, "nav.expandMenu")}
      collapseLabel={t(locale, "nav.collapseMenu")}
    >
      <Link
        href="/operacao"
        className="ap-dock-brand"
        aria-label="AprovUp"
      >
        <img
          src="/brand/aprovup-mark.png"
          alt=""
          className="ap-dock-brand-mark"
        />

        <span className="ap-dock-label ap-dock-brand-name">
          AprovUp
        </span>
      </Link>


      <nav
        className="ap-dock-body ap-dock-nav"
        aria-label={t(locale, "nav.mainMenu")}
      >
        <AppSidebarNav
          items={primaryItems}
        />

        {(["DIRECTOR", "SOCIAL_MEDIA"].includes(user.role) && hasPermission(user, "social.view")) ? (
          <AppDockLink
            href="/social-media/diretoria"
            name={t(locale, "nav.conference")}
            icon="conference"
            activePrefixes={["/social-media/diretoria"]}
          />
        ) : null}

        <AppSidebarNav
          items={secondaryItems}
        />
      </nav>


      <details className="ap-dock-more">
        <summary
          className="ap-dock-link"
          aria-label={t(locale, "nav.settings")}
        >
          <span className="ap-dock-icon">
            <Settings
              size={19}
              strokeWidth={1.8}
            />
          </span>

          <span className="ap-dock-label">
            {t(locale, "nav.settings")}
          </span>
        </summary>


        <div className="ap-dock-menu">
          <p className="ap-dock-menu-title">
            {t(locale, "nav.settings")}
          </p>

          <Link
            href="/configuracoes/aparencia"
            className="ap-dock-menu-link"
          >
            <Palette size={16} />
            <span>
              {t(locale, "nav.appearance")}
            </span>
          </Link>

          {canManageSettings ? (
            <>
              <Link
                href="/configuracoes/equipe"
                className="ap-dock-menu-link"
              >
                <Users size={16} />
                <span>
                  {t(locale, "nav.teamAccess")}
                </span>
              </Link>

              <Link
                href="/configuracoes/integracoes"
                className="ap-dock-menu-link"
              >
                <CalendarDays size={16} />
                <span>
                  {t(locale, "nav.integrations")}
                </span>
              </Link>

              <Link
                href="/configuracoes/relatorios"
                className="ap-dock-menu-link"
              >
                <FileText size={16} />
                <span>
                  {t(locale, "nav.reportTemplates")}
                </span>
              </Link>

              <Link
                href="/configuracoes/calendario-editorial"
                className="ap-dock-menu-link"
              >
                <CalendarDays size={16} />
                <span>
                  {t(locale, "nav.calendarTemplates")}
                </span>
              </Link>
            </>
          ) : null}

          <span
            className="ap-dock-menu-separator"
            aria-hidden="true"
          />

          <Link
            href="/minha-assinatura"
            className="ap-dock-menu-link"
          >
            <CreditCard size={16} />
            <span>
              {t(locale, "nav.subscription")}
            </span>
          </Link>

          <Link
            href="/ajuda"
            className="ap-dock-menu-link"
          >
            <Headphones size={16} />
            <span>
              {t(locale, "nav.help")}
            </span>
          </Link>

          {isSaasAdmin ? (
            <Link
              href="/central"
              className="ap-dock-menu-link"
            >
              <ShieldCheck size={16} />
              <span>
                {t(locale, "nav.admin")}
              </span>
            </Link>
          ) : null}
        </div>
      </details>
    </AppDockFrame>
  );
}

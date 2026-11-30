import "../aprovup-theme.css";
import "../aprovup-glass.css";
import "@xyflow/react/dist/style.css";

export const dynamic =
  "force-dynamic";

export const revalidate =
  0;

export const fetchCache =
  "force-no-store";


import {
  AppSidebar,
} from "@/components/layout/AppSidebar";

import {
  AppHeader,
} from "@/components/layout/AppHeader";


import {
  DirectorIntegrationAlert,
} from "@/components/layout/DirectorIntegrationAlert";

import {
  RouteScrollReset,
} from "@/components/layout/RouteScrollReset";

import {
  AprovUpBackdrop,
} from "@/components/theme/AprovUpBackdrop";

import {
  APPEARANCE_BOOT_SCRIPT,
} from "@/components/theme/appearance";


export default function DashboardLayout({
  children,
}: {
  children:
    React.ReactNode;
}) {
  return (
    <div className="aprovup-app-shell ap-glass fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full overflow-hidden">
      <script
        dangerouslySetInnerHTML={{
          __html:
            APPEARANCE_BOOT_SCRIPT,
        }}
      />

      <AprovUpBackdrop />

      <AppSidebar />

      <div className="ap-glass-column flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AppHeader />
        <DirectorIntegrationAlert />

        <RouteScrollReset>
          {children}
        </RouteScrollReset>
      </div>
    </div>
  );
}

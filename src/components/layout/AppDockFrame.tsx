"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  usePathname,
} from "next/navigation";

import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  DOCK_STORAGE_KEY,
} from "@/components/theme/appearance";


const DOCK_EVENT =
  "aprovup-dock-change";


function getDockSnapshot() {
  try {
    return (
      window.localStorage.getItem(
        DOCK_STORAGE_KEY
      ) === "true"
    );
  } catch {
    return false;
  }
}


function getDockServerSnapshot() {
  return false;
}


function subscribeDock(
  callback: () => void
) {
  function handleStorage(
    event: StorageEvent
  ) {
    if (
      event.key === null ||
      event.key ===
        DOCK_STORAGE_KEY
    ) {
      callback();
    }
  }

  window.addEventListener(
    "storage",
    handleStorage
  );

  window.addEventListener(
    DOCK_EVENT,
    callback
  );

  return () => {
    window.removeEventListener(
      "storage",
      handleStorage
    );

    window.removeEventListener(
      DOCK_EVENT,
      callback
    );
  };
}


// Moldura do menu lateral flutuante (Dock).
// Guarda apenas a preferencia de expandir/recolher no navegador.
export function AppDockFrame({
  children,
  expandLabel,
  collapseLabel,
}: {
  children: ReactNode;
  expandLabel: string;
  collapseLabel: string;
}) {
  const expanded =
    useSyncExternalStore(
      subscribeDock,
      getDockSnapshot,
      getDockServerSnapshot
    );

  const pathname =
    usePathname();

  const asideRef =
    useRef<HTMLElement>(
      null
    );


  // Fecha o menu de configuracoes ao navegar, ao clicar fora ou com Esc.
  useEffect(
    () => {
      const aside =
        asideRef.current;

      function closeMenus() {
        aside
          ?.querySelectorAll(
            "details[open]"
          )
          .forEach(
            (element) =>
              element.removeAttribute(
                "open"
              )
          );
      }

      closeMenus();

      function handlePointer(
        event: PointerEvent
      ) {
        if (
          aside &&
          event.target instanceof Node &&
          !aside.contains(
            event.target
          )
        ) {
          closeMenus();
        }
      }

      function handleKey(
        event: KeyboardEvent
      ) {
        if (
          event.key ===
          "Escape"
        ) {
          closeMenus();
        }
      }

      document.addEventListener(
        "pointerdown",
        handlePointer
      );

      document.addEventListener(
        "keydown",
        handleKey
      );

      return () => {
        document.removeEventListener(
          "pointerdown",
          handlePointer
        );

        document.removeEventListener(
          "keydown",
          handleKey
        );
      };
    },
    [
      pathname,
    ]
  );


  function toggle() {
    try {
      window.localStorage.setItem(
        DOCK_STORAGE_KEY,
        expanded
          ? "false"
          : "true"
      );
    } catch {
      // Sem armazenamento: mantem o estado atual.
    }

    window.dispatchEvent(
      new Event(
        DOCK_EVENT
      )
    );
  }


  const label =
    expanded
      ? collapseLabel
      : expandLabel;


  return (
    <aside
      ref={asideRef}
      className="ap-dock"
      data-expanded={
        expanded
          ? "true"
          : "false"
      }
    >
      {children}

      <button
        type="button"
        className="ap-dock-toggle"
        onClick={toggle}
        aria-label={label}
        aria-expanded={expanded}
        title={label}
      >
        {expanded ? (
          <ChevronLeft size={16} />
        ) : (
          <ChevronRight size={16} />
        )}
      </button>
    </aside>
  );
}

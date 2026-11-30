"use client";

import {
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

import {
  applyAppearanceToDocument,
  getAppearanceServerSnapshot,
  getAppearanceSnapshot,
  getCustomImageSnapshot,
  parseAppearance,
  subscribeAppearance,
} from "@/components/theme/appearance";


// Plano de fundo da AprovUp V5.0 Glass.
// Fica atras de toda a interface e so e decorativo.
export function AprovUpBackdrop() {
  const raw =
    useSyncExternalStore(
      subscribeAppearance,
      getAppearanceSnapshot,
      getAppearanceServerSnapshot
    );

  const customImage =
    useSyncExternalStore(
      subscribeAppearance,
      getCustomImageSnapshot,
      getAppearanceServerSnapshot
    );

  const appearance =
    useMemo(
      () =>
        parseAppearance(
          raw || null
        ),
      [
        raw,
      ]
    );


  useEffect(
    () => {
      applyAppearanceToDocument(
        appearance
      );
    },
    [
      appearance,
    ]
  );


  const showCustom =
    appearance.background ===
      "custom" &&
    customImage.startsWith(
      "data:image/"
    );


  return (
    <div
      className="ap-backdrop"
      aria-hidden="true"
    >
      {showCustom ? (
        <div
          className="ap-backdrop-image"
          style={{
            backgroundImage:
              `url("${customImage}")`,
          }}
        />
      ) : null}

      <div className="ap-backdrop-dim" />
    </div>
  );
}

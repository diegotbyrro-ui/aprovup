"use client";

import {
  useMemo,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
} from "react";

import {
  ImagePlus,
  RotateCcw,
  Trash2,
} from "lucide-react";

import {
  AprovUpThemeToggle,
} from "@/components/theme/AprovUpThemeToggle";

import {
  BACKGROUND_OPTIONS,
  DEFAULT_APPEARANCE,
  getAppearanceServerSnapshot,
  getAppearanceSnapshot,
  getCustomImageSnapshot,
  parseAppearance,
  saveAppearance,
  saveCustomImage,
  subscribeAppearance,
  type AprovUpAppearance,
  type AprovUpBackground,
  type AprovUpBackgroundOption,
} from "@/components/theme/appearance";


const PHOTO_OPTIONS =
  BACKGROUND_OPTIONS.filter(
    (option) =>
      option.kind !==
      "abstract"
  );

const ABSTRACT_OPTIONS =
  BACKGROUND_OPTIONS.filter(
    (option) =>
      option.kind ===
      "abstract"
  );


function BackgroundChoice({
  option,
  pressed,
  onPick,
}: {
  option: AprovUpBackgroundOption;
  pressed: boolean;
  onPick: (
    background: AprovUpBackground
  ) => void;
}) {
  return (
    <button
      type="button"
      className="ap-bg-option flex flex-col gap-1.5 text-left text-sm font-semibold text-slate-800"
      aria-pressed={pressed}
      title={option.description}
      onClick={() =>
        onPick(
          option.id
        )
      }
    >
      <span
        className="ap-bg-tile"
        data-preset={option.id}
      />

      <span className="mt-0.5">
        {option.label}
      </span>

      {option.credit ? (
        <span className="ap-bg-credit">
          Foto: {option.credit}
        </span>
      ) : null}

      {option.kind ===
      "auto" ? (
        <span className="ap-bg-credit">
          Acompanha o tema
        </span>
      ) : null}
    </button>
  );
}


const MAX_UPLOAD_BYTES =
  15 * 1024 * 1024;

const MAX_STORED_CHARS =
  3_000_000;


async function resizeImageToDataUrl(
  file: File
): Promise<string> {
  const bitmap =
    await createImageBitmap(
      file
    );

  const scale =
    Math.min(
      1,
      2200 / bitmap.width,
      1400 / bitmap.height
    );

  const canvas =
    document.createElement(
      "canvas"
    );

  canvas.width =
    Math.max(
      1,
      Math.round(
        bitmap.width * scale
      )
    );

  canvas.height =
    Math.max(
      1,
      Math.round(
        bitmap.height * scale
      )
    );

  const context =
    canvas.getContext(
      "2d"
    );

  if (!context) {
    throw new Error(
      "canvas"
    );
  }

  context.drawImage(
    bitmap,
    0,
    0,
    canvas.width,
    canvas.height
  );

  bitmap.close();

  let quality =
    0.82;

  let dataUrl =
    canvas.toDataURL(
      "image/jpeg",
      quality
    );

  while (
    dataUrl.length >
      MAX_STORED_CHARS &&
    quality > 0.45
  ) {
    quality -= 0.12;

    dataUrl =
      canvas.toDataURL(
        "image/jpeg",
        quality
      );
  }

  return dataUrl;
}


export function AppearanceSettings() {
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

  const [
    message,
    setMessage,
  ] =
    useState<
      string |
      null
    >(
      null
    );

  const [
    busy,
    setBusy,
  ] =
    useState(
      false
    );


  function update(
    patch: Partial<AprovUpAppearance>
  ) {
    saveAppearance({
      ...appearance,
      ...patch,
    });
  }


  function pickBackground(
    background: AprovUpBackground
  ) {
    setMessage(
      null
    );

    update({
      background,
    });
  }


  async function handleUpload(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    event.target.value =
      "";

    if (!file) {
      return;
    }

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(
        file.type
      )
    ) {
      setMessage(
        "Use uma imagem JPG, PNG ou WebP."
      );
      return;
    }

    if (
      file.size >
      MAX_UPLOAD_BYTES
    ) {
      setMessage(
        "A imagem passa de 15 MB. Escolha uma menor."
      );
      return;
    }

    setBusy(
      true
    );

    setMessage(
      null
    );

    try {
      const dataUrl =
        await resizeImageToDataUrl(
          file
        );

      const saved =
        saveCustomImage(
          dataUrl
        );

      if (!saved) {
        setMessage(
          "Não foi possível guardar a imagem neste navegador. Tente uma imagem menor."
        );
        return;
      }

      update({
        background:
          "custom",
        dim:
          Math.max(
            appearance.dim,
            20
          ),
      });

      setMessage(
        "Imagem aplicada. Ajuste o escurecimento se o texto ficar difícil de ler."
      );
    } catch {
      setMessage(
        "Não foi possível ler esta imagem."
      );
    } finally {
      setBusy(
        false
      );
    }
  }


  function removeImage() {
    saveCustomImage(
      null
    );

    update({
      background:
        DEFAULT_APPEARANCE.background,
    });

    setMessage(
      null
    );
  }


  function resetAll() {
    saveCustomImage(
      null
    );

    saveAppearance(
      DEFAULT_APPEARANCE
    );

    setMessage(
      "Aparência padrão restaurada."
    );
  }


  const hasCustomImage =
    customImage.startsWith(
      "data:image/"
    );


  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-slate-500">
            Configurações › Minha conta
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Aparência
          </h1>

          <p className="mt-1 text-sm text-slate-600">
            Vale só para você, neste navegador. Não muda o que a equipe ou os clientes veem.
          </p>
        </div>

        <button
          type="button"
          onClick={resetAll}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
        >
          <RotateCcw size={16} />
          Restaurar padrão
        </button>
      </header>


      <section
        aria-labelledby="ap-bg-title"
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2
          id="ap-bg-title"
          className="text-base font-bold text-slate-900"
        >
          Plano de fundo
        </h2>

        <p className="mt-1 text-sm text-slate-600">
          Fotos reais em alta resolução. Um véu automático mantém a leitura dos painéis em qualquer foto.
        </p>

        <h3 className="ap-bg-group-title mt-5">
          Fotos
        </h3>

        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {PHOTO_OPTIONS.map(
            (option) => (
              <BackgroundChoice
                key={option.id}
                option={option}
                pressed={
                  appearance.background ===
                  option.id
                }
                onPick={pickBackground}
              />
            )
          )}
        </div>

        <h3 className="ap-bg-group-title mt-6">
          Abstratos e sua imagem
        </h3>

        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {ABSTRACT_OPTIONS.map(
            (option) => (
              <BackgroundChoice
                key={option.id}
                option={option}
                pressed={
                  appearance.background ===
                  option.id
                }
                onPick={pickBackground}
              />
            )
          )}

          <div className="flex flex-col gap-2 text-sm font-semibold text-slate-800">
            {hasCustomImage ? (
              <button
                type="button"
                className="ap-bg-option flex flex-col gap-2 text-left"
                aria-pressed={
                  appearance.background ===
                  "custom"
                }
                onClick={() =>
                  pickBackground(
                    "custom"
                  )
                }
              >
                <span
                  className="ap-bg-tile"
                  style={{
                    backgroundImage:
                      `url("${customImage}")`,
                  }}
                />

                Sua imagem
              </button>
            ) : null}

            <label
              className={[
                "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 px-3 text-center text-sm font-semibold text-slate-700",
                hasCustomImage
                  ? ""
                  : "h-[92px]",
                busy
                  ? "opacity-60"
                  : "",
              ].join(" ")}
            >
              <ImagePlus size={18} />

              {busy
                ? "Processando…"
                : hasCustomImage
                  ? "Trocar imagem"
                  : "Enviar sua imagem"}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={handleUpload}
              />
            </label>

            {hasCustomImage ? (
              <button
                type="button"
                onClick={removeImage}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-slate-600"
              >
                <Trash2 size={16} />
                Remover imagem
              </button>
            ) : (
              <span className="text-xs font-medium text-slate-500">
                JPG, PNG ou WebP, até 15 MB
              </span>
            )}
          </div>
        </div>

        {message ? (
          <p
            role="status"
            className="mt-4 rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-700"
          >
            {message}
          </p>
        ) : null}
      </section>


      <section className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Tema
          </h2>

          <AprovUpThemeToggle />

          <label className="flex flex-col gap-2">
            <span className="flex justify-between text-sm font-semibold text-slate-800">
              <span>
                Intensidade do vidro
              </span>

              <span className="text-slate-500">
                {appearance.blur} px
              </span>
            </span>

            <input
              type="range"
              min={0}
              max={40}
              step={2}
              value={appearance.blur}
              onChange={(event) =>
                update({
                  blur:
                    Number(
                      event.target.value
                    ),
                })
              }
              className="w-full accent-[#2F6DF6]"
            />

            <span className="text-xs text-slate-500">
              Quanto o fundo fica desfocado atrás dos painéis.
            </span>
          </label>

          <label className="flex flex-col gap-2">
            <span className="flex justify-between text-sm font-semibold text-slate-800">
              <span>
                Escurecer o fundo
              </span>

              <span className="text-slate-500">
                {appearance.dim}%
              </span>
            </span>

            <input
              type="range"
              min={0}
              max={70}
              step={5}
              value={appearance.dim}
              onChange={(event) =>
                update({
                  dim:
                    Number(
                      event.target.value
                    ),
                })
              }
              className="w-full accent-[#2F6DF6]"
            />

            <span className="text-xs text-slate-500">
              Garante a leitura sobre fotos claras ou com muitos detalhes.
            </span>
          </label>
        </div>


        <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Conforto visual
          </h2>

          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-2xl bg-slate-100 px-4 py-3">
            <span className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-slate-800">
                Reduzir transparência
              </span>

              <span className="text-xs text-slate-500">
                Painéis sólidos e fundo neutro, para leitura máxima.
              </span>
            </span>

            <input
              type="checkbox"
              role="switch"
              checked={appearance.reduceTransparency}
              onChange={(event) =>
                update({
                  reduceTransparency:
                    event.target.checked,
                })
              }
              className="h-5 w-5 accent-[#2F6DF6]"
            />
          </label>

          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-2xl bg-slate-100 px-4 py-3">
            <span className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-slate-800">
                Reduzir animações
              </span>

              <span className="text-xs text-slate-500">
                Desliga os efeitos de movimento do menu e do cabeçalho.
              </span>
            </span>

            <input
              type="checkbox"
              role="switch"
              checked={appearance.reduceMotion}
              onChange={(event) =>
                update({
                  reduceMotion:
                    event.target.checked,
                })
              }
              className="h-5 w-5 accent-[#2F6DF6]"
            />
          </label>
        </div>
      </section>
    </div>
  );
}

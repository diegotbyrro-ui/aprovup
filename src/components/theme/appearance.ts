// AprovUp V5.0 Glass: preferencias de aparencia do usuario.
// Ficam no navegador (localStorage). Nao alteram banco, permissoes
// nem o que clientes e equipe veem.

export type AprovUpBackground =
  | "neutro"
  | "aurora"
  | "horizonte"
  | "arquitetura"
  | "grafite"
  | "nevoa"
  | "custom";

export type AprovUpAppearance = {
  background: AprovUpBackground;
  blur: number;
  dim: number;
  reduceTransparency: boolean;
  reduceMotion: boolean;
};

export const APPEARANCE_STORAGE_KEY = "aprovup-appearance";
export const APPEARANCE_IMAGE_KEY = "aprovup-bg-image";
export const APPEARANCE_EVENT = "aprovup-appearance-change";
export const DOCK_STORAGE_KEY = "aprovup-dock-expanded";

export const BACKGROUND_OPTIONS: Array<{
  id: AprovUpBackground;
  label: string;
}> = [
  { id: "neutro", label: "Neutro" },
  { id: "aurora", label: "Aurora AprovUp" },
  { id: "horizonte", label: "Horizonte" },
  { id: "arquitetura", label: "Arquitetura" },
  { id: "grafite", label: "Grafite" },
  { id: "nevoa", label: "Névoa" },
];

export const DEFAULT_APPEARANCE: AprovUpAppearance = {
  background: "aurora",
  blur: 20,
  dim: 0,
  reduceTransparency: false,
  reduceMotion: false,
};

const VALID_BACKGROUNDS: AprovUpBackground[] = [
  "neutro",
  "aurora",
  "horizonte",
  "arquitetura",
  "grafite",
  "nevoa",
  "custom",
];

function clamp(value: unknown, min: number, max: number, fallback: number) {
  const number = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(number)));
}

export function parseAppearance(raw: string | null): AprovUpAppearance {
  if (!raw) {
    return DEFAULT_APPEARANCE;
  }

  try {
    const value = JSON.parse(raw) as Partial<AprovUpAppearance>;

    const background = VALID_BACKGROUNDS.includes(
      value.background as AprovUpBackground
    )
      ? (value.background as AprovUpBackground)
      : DEFAULT_APPEARANCE.background;

    return {
      background,
      blur: clamp(value.blur, 0, 40, DEFAULT_APPEARANCE.blur),
      dim: clamp(value.dim, 0, 70, DEFAULT_APPEARANCE.dim),
      reduceTransparency: value.reduceTransparency === true,
      reduceMotion: value.reduceMotion === true,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function getAppearanceSnapshot(): string {
  return safeGet(APPEARANCE_STORAGE_KEY) ?? "";
}

export function getAppearanceServerSnapshot(): string {
  return "";
}

export function getCustomImageSnapshot(): string {
  return safeGet(APPEARANCE_IMAGE_KEY) ?? "";
}

export function subscribeAppearance(callback: () => void) {
  function handleStorage(event: StorageEvent) {
    if (
      event.key === null ||
      event.key === APPEARANCE_STORAGE_KEY ||
      event.key === APPEARANCE_IMAGE_KEY
    ) {
      callback();
    }
  }

  window.addEventListener("storage", handleStorage);
  window.addEventListener(APPEARANCE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(APPEARANCE_EVENT, callback);
  };
}

export function saveAppearance(next: AprovUpAppearance) {
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Navegador sem armazenamento: aplica so nesta sessao.
  }

  applyAppearanceToDocument(next);
  window.dispatchEvent(new Event(APPEARANCE_EVENT));
}

export function saveCustomImage(dataUrl: string | null): boolean {
  try {
    if (dataUrl) {
      window.localStorage.setItem(APPEARANCE_IMAGE_KEY, dataUrl);
    } else {
      window.localStorage.removeItem(APPEARANCE_IMAGE_KEY);
    }

    window.dispatchEvent(new Event(APPEARANCE_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function applyAppearanceToDocument(appearance: AprovUpAppearance) {
  const root = document.documentElement;

  root.dataset.apBg = appearance.background;
  root.dataset.apGlass = appearance.reduceTransparency ? "solid" : "glass";
  root.dataset.apMotion = appearance.reduceMotion ? "reduce" : "full";
  root.style.setProperty("--ap-glass-blur", `${appearance.blur}px`);
  root.style.setProperty("--ap-bg-dim", String(appearance.dim / 100));
}

// Executado antes da pintura da pagina para evitar "piscar" o tema
// e o fundo errados. Apenas le o localStorage e define atributos.
export const APPEARANCE_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem("aprovup-theme");if(t==="light"||t==="dark"){d.dataset.aprovupTheme=t;d.style.colorScheme=t;}var a=JSON.parse(localStorage.getItem("${APPEARANCE_STORAGE_KEY}")||"{}");var bgs=["neutro","aurora","horizonte","arquitetura","grafite","nevoa","custom"];d.dataset.apBg=bgs.indexOf(a.background)>=0?a.background:"aurora";d.dataset.apGlass=a.reduceTransparency===true?"solid":"glass";d.dataset.apMotion=a.reduceMotion===true?"reduce":"full";var b=Number(a.blur);d.style.setProperty("--ap-glass-blur",(isFinite(b)?Math.min(40,Math.max(0,b)):20)+"px");var m=Number(a.dim);d.style.setProperty("--ap-bg-dim",String((isFinite(m)?Math.min(70,Math.max(0,m)):0)/100));}catch(e){}})();`;

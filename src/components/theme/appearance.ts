// AprovUp V5.1 Glass: preferencias de aparencia do usuario.
// Ficam no navegador (localStorage). Nao alteram banco, permissoes
// nem o que clientes e equipe veem.
//
// V5.1: fundos com fotos reais em alta resolucao (public/backgrounds).
// "horizonte" e "arquitetura" mantem o mesmo id da V5.0 e agora sao
// fotos; quem ja tinha escolhido um deles continua com a escolha.

export type AprovUpBackground =
  | "auto"
  | "entardecer"
  | "horizonte"
  | "refugio"
  | "floresta"
  | "cidade"
  | "arquitetura"
  | "aurora"
  | "nevoa"
  | "grafite"
  | "neutro"
  | "custom";

export type AprovUpBackgroundOption = {
  id: Exclude<AprovUpBackground, "custom">;
  label: string;
  kind: "auto" | "photo" | "abstract";
  description?: string;
  credit?: string;
};

export type AprovUpAppearance = {
  background: AprovUpBackground;
  blur: number;
  dim: number;
  reduceTransparency: boolean;
  reduceMotion: boolean;
};

export const APPEARANCE_STORAGE_KEY = "aprovup-appearance";

// Versao do formato salvo. Na V5.0 o padrao era "aurora" e ele ficava
// gravado ao mexer em qualquer ajuste; sem esta versao, quem so mexeu no
// desfoque nunca veria o novo padrao com fotos. Por isso "aurora" salvo
// sem versao vira "auto" uma unica vez; escolhas feitas na V5.1 valem.
export const APPEARANCE_VERSION = 2;
export const APPEARANCE_IMAGE_KEY = "aprovup-bg-image";
export const APPEARANCE_EVENT = "aprovup-appearance-change";
export const DOCK_STORAGE_KEY = "aprovup-dock-expanded";

// Creditos completos (links das fotos) em docs/APROVUP_V5_GLASS.md.
export const BACKGROUND_OPTIONS: AprovUpBackgroundOption[] = [
  {
    id: "auto",
    label: "Automático",
    kind: "auto",
    description: "Foto clara no tema claro e foto escura no tema escuro",
  },
  { id: "entardecer", label: "Entardecer", kind: "photo", credit: "Alex Gruber · Unsplash" },
  { id: "horizonte", label: "Horizonte", kind: "photo", credit: "Pexels" },
  { id: "refugio", label: "Refúgio", kind: "photo", credit: "Clay Banks · Unsplash" },
  { id: "floresta", label: "Floresta", kind: "photo", credit: "Pexels" },
  { id: "cidade", label: "Cidade à noite", kind: "photo", credit: "Pexels" },
  { id: "arquitetura", label: "Arquitetura", kind: "photo", credit: "Ivan Henwood · Unsplash" },
  { id: "aurora", label: "Aurora AprovUp", kind: "abstract" },
  { id: "nevoa", label: "Névoa", kind: "abstract" },
  { id: "grafite", label: "Grafite", kind: "abstract" },
  { id: "neutro", label: "Neutro", kind: "abstract" },
];

export const DEFAULT_APPEARANCE: AprovUpAppearance = {
  background: "auto",
  blur: 20,
  dim: 0,
  reduceTransparency: false,
  reduceMotion: false,
};

const VALID_BACKGROUNDS: AprovUpBackground[] = [
  ...BACKGROUND_OPTIONS.map((option) => option.id),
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
    const value = JSON.parse(raw) as Partial<AprovUpAppearance> & {
      v?: unknown;
    };

    const legacyDefault =
      value.v !== APPEARANCE_VERSION && value.background === "aurora";

    const background =
      !legacyDefault &&
      VALID_BACKGROUNDS.includes(value.background as AprovUpBackground)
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
    window.localStorage.setItem(
      APPEARANCE_STORAGE_KEY,
      JSON.stringify({ ...next, v: APPEARANCE_VERSION })
    );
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
export const APPEARANCE_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem("aprovup-theme");if(t==="light"||t==="dark"){d.dataset.aprovupTheme=t;d.style.colorScheme=t;}var a=JSON.parse(localStorage.getItem("${APPEARANCE_STORAGE_KEY}")||"{}");var bgs=${JSON.stringify(VALID_BACKGROUNDS)};var bg=a.background;if(a.v!==${APPEARANCE_VERSION}&&bg==="aurora"){bg="";}d.dataset.apBg=bgs.indexOf(bg)>=0?bg:"${DEFAULT_APPEARANCE.background}";d.dataset.apGlass=a.reduceTransparency===true?"solid":"glass";d.dataset.apMotion=a.reduceMotion===true?"reduce":"full";var b=Number(a.blur);d.style.setProperty("--ap-glass-blur",(isFinite(b)?Math.min(40,Math.max(0,b)):20)+"px");var m=Number(a.dim);d.style.setProperty("--ap-bg-dim",String((isFinite(m)?Math.min(70,Math.max(0,m)):0)/100));}catch(e){}})();`;

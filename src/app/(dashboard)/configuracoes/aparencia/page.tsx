import type { Metadata } from "next";

import {
  requireCurrentUser,
} from "@/lib/auth";

import {
  AppearanceSettings,
} from "./AppearanceSettings";


export const metadata: Metadata = {
  title: "Aparência",
};


// Preferencias pessoais de aparencia (AprovUp V5.0 Glass).
// Ficam no navegador do usuario: nao alteram banco nem permissoes.
export default async function AparenciaPage() {
  await requireCurrentUser();

  return <AppearanceSettings />;
}

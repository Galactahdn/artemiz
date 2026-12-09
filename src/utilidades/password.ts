export const NivelPassword = {
  DEBIL: 'debil',
  INTERMEDIO: 'intermedio',
  FUERTE: 'fuerte',
} as const;
export type NivelPassword = (typeof NivelPassword)[keyof typeof NivelPassword];

export interface ResultadoFuerzaPassword {
  nivel: NivelPassword;
  etiqueta: string;
  porcentaje: number;
}

export function evaluarFuerzaPassword(password: string): ResultadoFuerzaPassword {
  let puntaje = 0;
  if (password.length >= 8) puntaje += 1;
  if (password.length >= 12) puntaje += 1;
  if (/[a-z]/.test(password)) puntaje += 1;
  if (/[A-Z]/.test(password)) puntaje += 1;
  if (/[0-9]/.test(password)) puntaje += 1;
  if (/[^A-Za-z0-9]/.test(password)) puntaje += 1;

  const porcentaje = Math.round((puntaje / 6) * 100);

  if (puntaje <= 2) {
    return { nivel: NivelPassword.DEBIL, etiqueta: 'Debil', porcentaje };
  }
  if (puntaje <= 4) {
    return { nivel: NivelPassword.INTERMEDIO, etiqueta: 'Intermedia', porcentaje };
  }
  return { nivel: NivelPassword.FUERTE, etiqueta: 'Fuerte', porcentaje };
}

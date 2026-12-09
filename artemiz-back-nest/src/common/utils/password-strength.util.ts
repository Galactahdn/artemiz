//src/common/utils/password-strength.util.ts
export enum NivelSeguridadPassword {
  DEBIL = 'DEBIL',
  INTERMEDIO = 'INTERMEDIO',
  FUERTE = 'FUERTE',
}

export function evaluarFuerzaPassword(password: string): NivelSeguridadPassword {
  let puntaje = 0;
  if (password.length >= 8) puntaje += 1;
  if (password.length >= 12) puntaje += 1;
  if (/[a-z]/.test(password)) puntaje += 1;
  if (/[A-Z]/.test(password)) puntaje += 1;
  if (/[0-9]/.test(password)) puntaje += 1;
  if (/[^A-Za-z0-9]/.test(password)) puntaje += 1;

  if (puntaje <= 2) return NivelSeguridadPassword.DEBIL;
  if (puntaje <= 4) return NivelSeguridadPassword.INTERMEDIO;
  return NivelSeguridadPassword.FUERTE;
}
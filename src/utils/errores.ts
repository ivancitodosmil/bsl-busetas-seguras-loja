const MENSAJES: Record<string, string> = {
  INVITACION_INVALIDA: 'No encontramos ese código. Revisa que esté completo.',
  INVITACION_EXPIRADA: 'Este código venció. Pídele uno nuevo al chofer.',
  INVITACION_USADA: 'Este código ya fue usado por otra persona. Pídele uno nuevo al chofer.',
  SOLO_REPRESENTANTES: 'Los códigos de invitación son para cuentas de representante.',
  NO_AUTORIZADO: 'Tu cuenta no tiene permiso para hacer esto.',
  NO_AUTENTICADO: 'Tu sesión expiró. Vuelve a entrar.',
  CHOFER_NO_VERIFICADO: 'Tu cuenta aún no está verificada. Podrás iniciar recorridos cuando lo esté.',
  SERVICIO_CANCELADO: 'El servicio de hoy está cancelado. Deshaz la cancelación para iniciar.',
  RECORRIDO_YA_FINALIZADO: 'Este recorrido ya se hizo hoy.',
  OTRO_RECORRIDO_EN_CURSO: 'Tienes otro recorrido en curso. Finalízalo antes de iniciar este.',
  RUTA_SIN_PARADAS: 'Esta ruta no tiene paradas activas hoy.',
  PARADAS_FUERA_DE_RANGO: 'Una ruta necesita entre 1 y 50 paradas.',
  RECORRIDO_EN_CURSO: 'No puedes cambiar las paradas con un recorrido en curso.',
  FECHA_PASADA: 'No se puede registrar en una fecha que ya pasó.',
  RECORRIDO_YA_INICIO: 'El recorrido de ese día ya inició. Llama al chofer para avisarle.',
  SUSTITUTO_NO_VERIFICADO: 'Ese chofer todavía no tiene la cuenta verificada.',
  CAMBIO_DE_ESTADO_NO_PERMITIDO: 'Ese cambio no está permitido.',
};

export function esErrorDeRed(e: any): boolean {
  const m = String(e?.message ?? e ?? '').toLowerCase();
  return (
    m.includes('network request failed') || m.includes('failed to fetch') || m.includes('fetch failed') ||
    m.includes('networkerror') || m.includes('tiempo de espera') || m.includes('timeout') || e?.name === 'AbortError'
  );
}

export function mensajeError(e: any, respaldo = 'Algo salió mal. Inténtalo de nuevo.'): string {
  const bruto = String(e?.message ?? e ?? '');
  for (const clave of Object.keys(MENSAJES)) if (bruto.includes(clave)) return MENSAJES[clave];
  if (esErrorDeRed(e)) return 'No hay conexión a internet. Revisa tu señal e inténtalo de nuevo.';
  const m = bruto.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Confirma tu correo con el enlace que te enviamos y vuelve a entrar.';
  if (m.includes('user already registered') || m.includes('already been registered')) return 'Ya existe una cuenta con ese correo. Inicia sesión.';
  if (m.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.';
  if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes')) return 'Demasiados intentos. Espera un minuto y vuelve a probar.';
  if (m.includes('token has expired') || m.includes('otp') && m.includes('invalid')) return 'El código no es válido o ya venció. Pide uno nuevo.';
  if (m.includes('unsupported phone provider') || m.includes('phone provider') || m.includes('sms')) return 'El ingreso por celular aún no está activado. Usa tu correo.';
  if (m.includes('signups not allowed') || m.includes('signup is disabled')) return 'El registro está desactivado en el servidor.';
  if (m.includes('duplicate key') && m.includes('phone')) return 'Ese celular ya está registrado en otra cuenta.';
  if (m.includes('duplicate key')) return 'Ese dato ya está registrado.';
  if (m.includes('row-level security') || m.includes('permission denied')) return 'Tu cuenta no tiene permiso para hacer esto.';
  if (m.includes('jwt') || m.includes('refresh token')) return 'Tu sesión expiró. Vuelve a entrar.';
  if (m.includes('plate_number')) return 'La placa debe tener el formato ABC-1234.';
  return respaldo;
}

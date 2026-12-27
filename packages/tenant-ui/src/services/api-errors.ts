const NETWORK_MESSAGE = 'No pudimos conectar con el servicio. Revisa tu internet e intenta de nuevo.';

const KNOWN_MESSAGES: Readonly<Record<string, string>> = {
  'Barbershop not found': 'No encontramos este negocio en el enlace indicado.',
  'Invalid credentials': 'Correo o contraseña incorrectos.',
  'Requested slot is in the past': 'Esa hora ya pasó. Elige otra.',
  'Requested slot falls outside barber shift hours': 'Esa hora está fuera del turno. Elige otra.',
  'Selected barber is not accepting appointments for this date': 'No hay atención ese día. Elige otra fecha.',
  'Requested time slot overlaps an existing booking or block': 'Esa hora ya está ocupada. Elige otra.',
  'Requested time slot conflicts with an existing booking or block': 'Esa hora ya está ocupada. Elige otra.',
  'Requested time slot overlaps a chair block': 'Esa hora ya está ocupada. Elige otra.',
  'Block overlaps an active appointment': 'Ya hay una cita en ese espacio.',
  'Block overlaps an existing appointment or block': 'Ya hay una cita o un bloqueo en ese espacio.',
  'Wompi checkout is not enabled for this barbershop': 'Este negocio no recibe pagos por Wompi.',
  'Appointment is already closed': 'Esta cita ya está cerrada.',
  'Completed appointments cannot change status': 'Una cita ya cobrada no se puede cambiar.',
  'This appointment was already reviewed': 'Esta visita ya tiene una reseña.',
  'Review link is invalid or expired': 'Este enlace de reseña no existe o ya caducó.',
  'Disposable email domains are not allowed': 'Usa un correo permanente o deja el campo vacío.',
  'Product not found': 'Uno de los productos ya no está a la venta. Quítalo e intenta de nuevo.',
  'Too many products in one booking': 'Son demasiados productos para una sola reserva.',
  'whatsappPhone must have between 10 and 15 digits': 'El WhatsApp debe tener 10 dígitos.',
  'The owner role cannot be changed': 'El permiso del dueño no se puede cambiar.',
  'Invalid email format': 'Revisa el formato de tu correo o déjalo vacío.',
};

const OUT_OF_STOCK = /^Insufficient stock for (.+)$/;

const STATUS_MESSAGES: Readonly<Record<number, string>> = {
  400: 'Revisa los datos e intenta de nuevo.',
  401: 'Tu sesión venció. Ingresa de nuevo.',
  403: 'No tienes permiso para hacer esto.',
  404: 'No encontramos lo que buscas. Actualiza la página.',
  409: 'Ese cambio choca con otro registro. Actualiza e intenta de nuevo.',
  413: 'El archivo es demasiado pesado.',
  429: 'Hiciste muchos intentos seguidos. Espera un momento.',
};

export class ApiNetworkError extends Error {
  constructor() {
    super(NETWORK_MESSAGE);
    this.name = 'ApiNetworkError';
  }
}

export class ApiHttpError extends Error {
  readonly status: number;
  readonly outOfStock: boolean;
  constructor(status: number, serverMessage?: string) {
    super(describeApiError(status, serverMessage));
    this.name = 'ApiHttpError';
    this.status = status;
    this.outOfStock = OUT_OF_STOCK.test(serverMessage ?? '');
  }
}

export function describeApiError(status: number, serverMessage?: string): string {
  const missing = serverMessage?.match(OUT_OF_STOCK)?.[1];
  if (missing) return `Ya no hay suficiente ${missing}. Ajusta la cantidad e intenta de nuevo.`;
  const known = serverMessage ? KNOWN_MESSAGES[serverMessage] : undefined;
  return known ?? STATUS_MESSAGES[status] ?? 'El servicio tuvo un problema. Intenta de nuevo en un momento.';
}

/** True when the business may exist but the service could not answer. */
export function isServiceUnavailable(err: unknown): boolean {
  return err instanceof ApiNetworkError || (err instanceof ApiHttpError && err.status >= 500);
}

export function isOutOfStock(err: unknown): boolean {
  return err instanceof ApiHttpError && err.outOfStock;
}

export function isSessionExpired(err: unknown): boolean {
  return err instanceof ApiHttpError && err.status === 401;
}

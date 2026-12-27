import type { AppointmentDto } from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';

interface ReservedProductsNoteProps {
  readonly appointment: AppointmentDto;
}

/** Products set aside with a confirmed booking and what the whole visit adds up to. */
export function ReservedProductsNote({ appointment }: ReservedProductsNoteProps) {
  const products = appointment.reservedProducts ?? [];
  if (products.length === 0) return null;

  return (
    <section aria-label="Productos apartados" className="space-y-2.5 rounded-2xl border border-linea bg-panel p-4 text-sm">
      <h2 className="text-base font-semibold text-crema">Productos apartados para ti</h2>
      <ul className="space-y-1.5">
        {products.map((line) => (
          <li key={line.productId} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words text-suave">{line.quantity} × {line.name}</span>
            <span className="shrink-0 text-crema tabular-nums">{formatCop(line.unitSaleCents * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="flex items-baseline justify-between gap-3 border-t border-linea pt-2.5 font-semibold text-crema">
        <span>Total con tu cita</span>
        <span className="tabular-nums">{formatCop(appointment.totalCents)}</span>
      </p>
      <p className="text-suave">Los recibes y los pagas en el local el día de tu cita.</p>
    </section>
  );
}

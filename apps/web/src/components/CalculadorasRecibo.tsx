import type { RefObject } from 'react';
import { BRAND_NAME } from '../config/brand.js';

export interface ReceiptLine {
  readonly label: string;
  readonly amount: number;
}

export interface CalculatorSpec {
  readonly id: string;
  readonly brand: string;
  readonly sub: string;
  readonly lines: readonly ReceiptLine[];
  readonly totalLabel: string;
  readonly offset: number;
}

export const CALCULATOR_SPECS: readonly CalculatorSpec[] = [
  {
    id: 'barberia',
    brand: 'BARBERÍA LA ESQUINA',
    sub: 'MENÚ CABALLEROS · COP',
    offset: 0,
    totalLabel: 'TOTAL CAJA',
    lines: [
      { label: 'Fade clásico', amount: 25000 },
      { label: 'Corte + barba', amount: 38000 },
      { label: 'Barba con toalla', amount: 18000 },
      { label: 'Diseño navaja', amount: 35000 },
      { label: 'Cera mate', amount: 24000 },
    ],
  },
  {
    id: 'estetica',
    brand: 'ATELIER LUNA NAILS',
    sub: 'MENÚ SEÑORITAS · COP',
    offset: 0.04,
    totalLabel: 'TOTAL SESIÓN',
    lines: [
      { label: 'Semipermanente', amount: 55000 },
      { label: 'Soft Gel set', amount: 95000 },
      { label: 'Retoque gel', amount: 65000 },
      { label: 'Cejas HD', amount: 45000 },
      { label: 'Lifting pestañas', amount: 110000 },
    ],
  },
  {
    id: 'trazzo',
    brand: BRAND_NAME.toUpperCase(),
    sub: 'COMISIÓN POR VENTA',
    offset: 0.12,
    totalLabel: 'COMISIÓN',
    lines: [
      { label: 'Enlace privado', amount: 0 },
      { label: 'Agenda sin cruces', amount: 0 },
      { label: 'Wompi directo', amount: 0 },
      { label: 'Nequi personal', amount: 0 },
      { label: 'Avisos 24h / 30d', amount: 0 },
    ],
  },
];

const KEYPAD = ['7', '8', '9', 'C', '4', '5', '6', '+', '1', '2', '3', '='] as const;

export function formatReceiptCop(amount: number): string {
  return `$${amount.toLocaleString('es-CO')}`;
}

export function computeCalculatorLcd(spec: CalculatorSpec, printProgress: number): number {
  const count = spec.lines.length;
  if (printProgress >= 0.88) {
    return spec.lines.reduce((acc, item) => acc + item.amount, 0);
  }
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const threshold = 0.24 + (i / count) * 0.58;
    const line = spec.lines[i];
    if (line && printProgress >= threshold) {
      sum += line.amount;
    }
  }
  return sum;
}

interface CalculadorasReciboProps {
  readonly trackRef: RefObject<HTMLElement | null>;
  readonly onGoBook: () => void;
}

export function CalculadorasRecibo({ trackRef, onGoBook }: CalculadorasReciboProps) {
  return (
    <section
      ref={trackRef}
      id="tarifas"
      className="hs-prices-track"
      aria-labelledby="t-tarifas"
    >
      <div className="hs-prices-sticky">
        <div className="hs-prices-head">
          <h2 className="hs-prices-title hs-rev" id="t-tarifas">
            Mira tus números.
          </h2>
          <button type="button" className="hs-btn hs-btn--ink hs-rev" onClick={onGoBook}>
            Crear mi enlace
          </button>
        </div>

        <div className="hs-calc-grid">
          {CALCULATOR_SPECS.map((spec, idx) => {
            const total = spec.lines.reduce((acc, l) => acc + l.amount, 0);
            return (
              <div key={spec.id} className="hs-calc-col" data-calc-col={idx}>
                <div className="hs-calc-body">
                  <div className="hs-calc-lcd" data-calc-lcd={idx}>
                    $0
                  </div>
                  <div className="hs-calc-keys" aria-hidden="true">
                    {KEYPAD.map((k) => (
                      <span key={k} className="hs-key">
                        {k}
                      </span>
                    ))}
                    <span className="hs-key hs-key--total">TOTAL</span>
                  </div>
                  <div className="hs-calc-slot" aria-hidden="true" />
                </div>

                <div className="hs-receipt-wrap">
                  <div className="hs-receipt" data-calc-receipt={idx}>
                    <div className="hs-rec-head">
                      <span className="hs-rec-brand">{spec.brand}</span>
                      <span className="hs-rec-sub">{spec.sub}</span>
                    </div>
                    <hr className="hs-rec-rule" />
                    {spec.lines.map((line) => (
                      <div key={line.label} className="hs-rec-row">
                        <span>{line.label}</span>
                        <span>{formatReceiptCop(line.amount)}</span>
                      </div>
                    ))}
                    <hr className="hs-rec-rule" />
                    <div className="hs-rec-total">
                      <span>{spec.totalLabel}</span>
                      <span>{formatReceiptCop(total)}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import {
  PaymentMethod,
  splitPayment,
  type BarberCommissionLedgerDto,
  type DailyCashSummaryDto,
  type PaymentPart,
} from '@belleza-ya/shared';

export interface CashSettlementBarber {
  readonly id: string;
  readonly fullName: string;
}

export interface CompletedInvoiceSummary {
  readonly workDate: string;
  readonly staffId: string;
  readonly collectedByStaffId: string | null;
  readonly paymentMethod: PaymentMethod;
  readonly totalCents: number;
  readonly depositApplied?: PaymentPart | null;
  readonly tipCents: number;
  readonly servicesCommissionCents: number;
  readonly productsCommissionCents: number;
}

interface MutableLedger {
  readonly staffId: string;
  readonly staffName: string;
  completedCount: number;
  servicesCommissionCents: number;
  productsCommissionCents: number;
  tipsCents: number;
  collectedPersonalNequiCents: number;
}

/**
 * Aggregates daily cash buckets by payment method and computes per-barber net payout.
 * Tips belong entirely to the barber who served the client, whoever received the payment.
 * Personal Nequi collected directly by a barber (tip included) is deducted from their shop payout.
 */
export function computeDailyCashSummary(
  date: string,
  barbers: readonly CashSettlementBarber[],
  completedInvoices: readonly CompletedInvoiceSummary[],
): DailyCashSummaryDto {
  let cashCents = 0;
  let wompiCents = 0;
  let nequiBusinessCents = 0;
  let nequiStaffCents = 0;
  let tipsCents = 0;
  let totalCents = 0;

  const ledgers = new Map<string, MutableLedger>();
  for (const barber of barbers) {
    ledgers.set(barber.id, {
      staffId: barber.id,
      staffName: barber.fullName,
      completedCount: 0,
      servicesCommissionCents: 0,
      productsCommissionCents: 0,
      tipsCents: 0,
      collectedPersonalNequiCents: 0,
    });
  }

  for (const inv of completedInvoices) {
    if (inv.workDate !== date) continue;

    tipsCents += inv.tipCents;
    totalCents += inv.totalCents;

    let toPersonalNequiCents = 0;
    for (const { method, cents } of splitPayment(inv)) {
      if (method === PaymentMethod.CASH) cashCents += cents;
      else if (method === PaymentMethod.WOMPI) wompiCents += cents;
      else if (method === PaymentMethod.NEQUI_BUSINESS) nequiBusinessCents += cents;
      else if (method === PaymentMethod.NEQUI_STAFF) toPersonalNequiCents += cents;
    }
    nequiStaffCents += toPersonalNequiCents;

    const barberLedger = ledgers.get(inv.staffId);
    if (barberLedger) {
      barberLedger.completedCount += 1;
      barberLedger.servicesCommissionCents += inv.servicesCommissionCents;
      barberLedger.productsCommissionCents += inv.productsCommissionCents;
      barberLedger.tipsCents += inv.tipCents;
    }

    if (toPersonalNequiCents > 0) {
      const collectorId = inv.collectedByStaffId ?? inv.staffId;
      const collectorLedger = ledgers.get(collectorId);
      if (collectorLedger) {
        collectorLedger.collectedPersonalNequiCents += toPersonalNequiCents;
      }
    }
  }

  const byBarber: BarberCommissionLedgerDto[] = Array.from(ledgers.values()).map((entry) => ({
    staffId: entry.staffId,
    staffName: entry.staffName,
    completedCount: entry.completedCount,
    servicesCommissionCents: entry.servicesCommissionCents,
    productsCommissionCents: entry.productsCommissionCents,
    tipsCents: entry.tipsCents,
    collectedPersonalNequiCents: entry.collectedPersonalNequiCents,
    netPayoutCents:
      entry.servicesCommissionCents +
      entry.productsCommissionCents +
      entry.tipsCents -
      entry.collectedPersonalNequiCents,
  }));

  return {
    date,
    cashCents,
    wompiCents,
    nequiBusinessCents,
    nequiStaffCents,
    tipsCents,
    totalCents,
    byBarber,
  };
}

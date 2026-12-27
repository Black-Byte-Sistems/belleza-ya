import {
  AppointmentStatus,
  PaymentMethod,
  splitPayment,
  type AppointmentDto,
  type BarberCommissionLedgerDto,
  type BarberRosterDto,
  type DailyCashSummaryDto,
} from '@belleza-ya/shared';
import { toLocalDateKey } from './format.js';

export function computeDailyCashSummary(
  date: string,
  staffList: readonly BarberRosterDto[],
  appointments: readonly AppointmentDto[],
  extraCommissions: Readonly<Record<string, { readonly productsCommissionCents: number }>>,
): DailyCashSummaryDto {
  const completedToday = appointments.filter(
    (a) => a.status === AppointmentStatus.COMPLETED && toLocalDateKey(new Date(a.startIso)) === date,
  );

  let cashCents = 0;
  let wompiCents = 0;
  let nequiBusinessCents = 0;
  let nequiStaffCents = 0;
  let tipsCents = 0;

  const ledgerMap = new Map<
    string,
    {
      staffName: string;
      completedCount: number;
      servicesCommissionCents: number;
      productsCommissionCents: number;
      tipsCents: number;
      collectedPersonalNequiCents: number;
    }
  >();

  for (const s of staffList) {
    if (!s.canAcceptAppointments && !completedToday.some((a) => a.staffId === s.id)) continue;
    ledgerMap.set(s.id, {
      staffName: s.fullName,
      completedCount: 0,
      servicesCommissionCents: 0,
      productsCommissionCents: 0,
      tipsCents: 0,
      collectedPersonalNequiCents: 0,
    });
  }

  for (const appt of completedToday) {
    let toPersonalNequiCents = 0;
    for (const { method, cents } of splitPayment(appt)) {
      if (method === PaymentMethod.CASH) cashCents += cents;
      else if (method === PaymentMethod.WOMPI) wompiCents += cents;
      else if (method === PaymentMethod.NEQUI_BUSINESS) nequiBusinessCents += cents;
      else if (method === PaymentMethod.NEQUI_STAFF) toPersonalNequiCents += cents;
    }
    nequiStaffCents += toPersonalNequiCents;
    tipsCents += appt.tipCents;

    const barber = staffList.find((s) => s.id === appt.staffId);
    const entry = ledgerMap.get(appt.staffId) ?? {
      staffName: appt.staffName,
      completedCount: 0,
      servicesCommissionCents: 0,
      productsCommissionCents: 0,
      tipsCents: 0,
      collectedPersonalNequiCents: 0,
    };

    const serviceBase = appt.freeRewardApplied ? 0 : appt.servicePriceCents;
    const serviceBps = barber?.serviceCommissionBps ?? 5000;
    const productBps = barber?.productCommissionBps ?? 1000;
    const svcComm = Math.round((serviceBase * serviceBps) / 10_000);
    const prodComm =
      extraCommissions[appt.id]?.productsCommissionCents ??
      Math.round((appt.extrasTotalCents * productBps) / 10_000);

    entry.completedCount += 1;
    entry.servicesCommissionCents += svcComm;
    entry.productsCommissionCents += prodComm;
    entry.tipsCents += appt.tipCents;
    entry.collectedPersonalNequiCents += toPersonalNequiCents;
    ledgerMap.set(appt.staffId, entry);
  }

  const byBarber: BarberCommissionLedgerDto[] = Array.from(ledgerMap.entries()).map(([staffId, row]) => ({
    staffId,
    staffName: row.staffName,
    completedCount: row.completedCount,
    servicesCommissionCents: row.servicesCommissionCents,
    productsCommissionCents: row.productsCommissionCents,
    tipsCents: row.tipsCents,
    collectedPersonalNequiCents: row.collectedPersonalNequiCents,
    netPayoutCents:
      row.servicesCommissionCents + row.productsCommissionCents + row.tipsCents - row.collectedPersonalNequiCents,
  }));

  const totalCents = cashCents + wompiCents + nequiBusinessCents + nequiStaffCents;
  return { date, cashCents, wompiCents, nequiBusinessCents, nequiStaffCents, tipsCents, totalCents, byBarber };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PaymentMethod, type LoyaltyState, type TenantReviewsSummaryDto, type TimeSlotDto } from '@belleza-ya/shared';
import { apiClient } from '../services/api-client.js';
import { getNextDays, normalizePhone } from '../services/format.js';
import { applyTenantBrandingToDocument } from '../services/vertical-presets.js';
import { useProductBag } from './useProductBag.js';
import type {
  BookingReceipt,
  BookingStep,
  TenantBootstrapData,
  VerticalCopyPreset,
} from '../types/index.js';

export function useBookingFlow(preset: VerticalCopyPreset, routeSlug: string | null) {
  const days = useMemo(() => getNextDays(7), []);
  const activeSlug = routeSlug ?? preset.defaultTenantSlug;
  const [step, setStep] = useState<BookingStep>(1);
  const [curtainText, setCurtainText] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(days[0]?.dateKey ?? '');
  const [bootstrap, setBootstrap] = useState<TenantBootstrapData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [serviceId, setServiceId] = useState('');
  const [barberId, setBarberId] = useState('');
  const [slots, setSlots] = useState<readonly TimeSlotDto[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotDto | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [reviewsSummary, setReviewsSummary] = useState<TenantReviewsSummaryDto | null>(null);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [loyalty, setLoyalty] = useState<LoyaltyState>({ stampsCount: 0, stampsThreshold: 5, hasFreeReward: false });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);
  useEffect(() => { applyTenantBrandingToDocument(bootstrap?.tenant.branding); }, [bootstrap?.tenant.branding]);

  const loadBootstrap = useCallback(async (slug: string, dateKey: string) => {
    try {
      const data = await apiClient.getTenantBootstrap(slug, dateKey);
      setBootstrap(data);
      setLoadError(null);
      setServiceId((prev) => (data.services.some((s) => s.id === prev) ? prev : data.services[0]?.id ?? ''));
      const active = data.roster.filter((b) => b.canAcceptAppointments && b.isWorkingToday);
      setBarberId((prev) => (active.some((b) => b.id === prev) ? prev : active[0]?.id ?? ''));
      void apiClient.getTenantReviews(slug).then(setReviewsSummary).catch(() => setReviewsSummary(null));
    } catch (err) {
      setBootstrap(null);
      setLoadError(err instanceof Error ? err.message : 'No encontramos este negocio.');
    }
  }, []);

  useEffect(() => {
    void loadBootstrap(activeSlug, selectedDate);
    return apiClient.subscribe(() => { void loadBootstrap(activeSlug, selectedDate); });
  }, [activeSlug, selectedDate, loadBootstrap]);

  const activeStaff = useMemo(
    () => (bootstrap?.roster ?? []).filter((b) => b.canAcceptAppointments && b.isWorkingToday),
    [bootstrap?.roster],
  );
  const selectedBarber = activeStaff.find((b) => b.id === barberId) ?? activeStaff[0] ?? null;
  const selectedService = bootstrap?.services.find((s) => s.id === serviceId) ?? null;
  const productBag = useProductBag(bootstrap?.products ?? []);
  const phoneDigits = normalizePhone(phone);

  useEffect(() => {
    if (!bootstrap || !barberId || !selectedService) {
      setSlots([]);
      setSelectedSlot(null);
      return;
    }
    let alive = true;
    setLoadingSlots(true);
    apiClient
      .getSlots(bootstrap.tenant.id, barberId, selectedDate, selectedService.durationMinutes ?? 30, bootstrap.tenant.slug, selectedService.id)
      .then((res) => {
        if (!alive) return;
        setSlots(res);
        setSelectedSlot((prev) => (prev && res.some((s) => s.startIso === prev.startIso && s.available) ? prev : null));
      })
      .finally(() => { if (alive) setLoadingSlots(false); });
    return () => { alive = false; };
  }, [bootstrap, barberId, selectedDate, selectedService]);

  useEffect(() => {
    if (!bootstrap) return;
    if (!bootstrap.tenant.acceptsWompi && paymentMethod === PaymentMethod.WOMPI) setPaymentMethod(PaymentMethod.CASH);
  }, [bootstrap, paymentMethod]);

  useEffect(() => {
    if (!bootstrap) return;
    const threshold = bootstrap.tenant.loyaltyThreshold;
    if (phoneDigits.length !== 10) {
      setLoyalty({ stampsCount: 0, stampsThreshold: threshold, hasFreeReward: false });
      return;
    }
    let alive = true;
    apiClient.getLoyalty(bootstrap.tenant.id, phoneDigits, bootstrap.tenant.slug)
      .then((res) => { if (alive) setLoyalty(res); })
      .catch(() => { /* silent fallback */ });
    return () => { alive = false; };
  }, [bootstrap, phoneDigits]);

  const advanceWithCurtain = useCallback((label: string, nextStep?: BookingStep): void => {
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      if (nextStep) setStep(nextStep);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setCurtainText(label);
    timerRef.current = window.setTimeout(() => {
      if (nextStep) setStep(nextStep);
      setCurtainText(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 420);
  }, []);

  const submitBooking = useCallback(async (): Promise<void> => {
    if (!bootstrap || !selectedSlot || !selectedService || !selectedBarber) return;
    setFormError(null);
    if (name.trim().length < 2) return setFormError('Escribe tu nombre para la reserva.');
    if (phoneDigits.length !== 10) return setFormError('Escribe un celular colombiano de 10 dígitos.');
    const cleanEmail = email.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return setFormError('Revisa el formato de tu correo o déjalo vacío.');
    }
    if (!consent) return setFormError('Acepta la autorización de datos personales (Ley 1581 de 2012).');

    setSubmitting(true);
    try {
      const done = await apiClient.createBooking({
        tenantSlug: bootstrap.tenant.slug,
        serviceId: selectedService.id,
        staffId: selectedBarber.id,
        startIso: selectedSlot.startIso,
        endIso: selectedSlot.endIso,
        customerName: name.trim(),
        customerPhone: phoneDigits,
        customerEmail: cleanEmail || null,
        paymentMethod,
        consentAccepted: consent,
        _hp_website: honeypot,
      });
      setReceipt(done);
      advanceWithCurtain('¡CITA AGENDADA!');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No pudimos guardar tu cita.');
    } finally {
      setSubmitting(false);
    }
  }, [bootstrap, selectedSlot, selectedService, selectedBarber, name, phoneDigits, email, consent, paymentMethod, honeypot, advanceWithCurtain]);

  const resetBooking = useCallback((): void => {
    setReceipt(null);
    setSelectedSlot(null);
    setFormError(null);
    productBag.clearBag();
    setStep(1);
  }, [productBag]);

  return {
    days, step, setStep, curtainText, bootstrap, loadError, reviewsSummary, activeStaff, selectedBarber,
    selectedService, selectedDate, setSelectedDate, serviceId, setServiceId, barberId, setBarberId,
    slots, selectedSlot, setSelectedSlot, loadingSlots, name, setName, phone, setPhone, phoneDigits,
    email, setEmail, paymentMethod, setPaymentMethod, consent, setConsent, honeypot, setHoneypot,
    loyalty, formError, setFormError, submitting, receipt, productBag, advanceWithCurtain, submitBooking, resetBooking,
  };
}

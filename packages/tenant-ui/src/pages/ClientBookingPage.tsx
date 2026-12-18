import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TenantPublicSummary, TimeSlotDto } from '@belleza-ya/shared';
import { BookingForm } from '../components/client/BookingForm.js';
import { BookingReceiptCard } from '../components/client/BookingReceiptCard.js';
import { BookingServiceAndBarber } from '../components/client/BookingServiceAndBarber.js';
import { SlotPicker } from '../components/client/SlotPicker.js';
import { TenantSelector } from '../components/client/TenantSelector.js';
import { StatusBadge } from '../components/shared/StatusBadge.js';
import { apiClient } from '../services/api-client.js';
import { getNextDays } from '../services/format.js';
import { applyTenantBrandingToDocument } from '../services/vertical-presets.js';
import type { BookingReceipt, DataSourceMode, TenantBootstrapData, VerticalCopyPreset } from '../types/index.js';

interface ClientBookingPageProps {
  readonly preset: VerticalCopyPreset;
  readonly routeSlug: string | null;
  readonly onNavigate: (hash: string) => void;
}

export function ClientBookingPage({ preset, routeSlug, onNavigate }: ClientBookingPageProps) {
  const days = useMemo(() => getNextDays(7), []);
  const [tenants, setTenants] = useState<readonly TenantPublicSummary[]>([]);
  const [selectedSlug, setSelectedSlug] = useState(routeSlug ?? preset.defaultTenantSlug);
  const [selectedDate, setSelectedDate] = useState(days[0]?.dateKey ?? '');
  const [bootstrap, setBootstrap] = useState<TenantBootstrapData | null>(null);
  const [serviceId, setServiceId] = useState('');
  const [barberId, setBarberId] = useState('');
  const [slots, setSlots] = useState<readonly TimeSlotDto[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotDto | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);
  const [mode, setMode] = useState<DataSourceMode>(() => apiClient.getSourceMode());

  useEffect(() => {
    if (routeSlug) setSelectedSlug(routeSlug);
  }, [routeSlug]);

  useEffect(() => {
    applyTenantBrandingToDocument(bootstrap?.tenant.branding);
  }, [bootstrap?.tenant.branding]);

  const loadBootstrap = useCallback(async (slug: string, dateKey: string) => {
    const allTenants = await apiClient.listTenants(preset.vertical);
    const activeSlug = allTenants.some((t) => t.slug === slug) ? slug : (allTenants[0]?.slug ?? slug);
    const data = await apiClient.getTenantBootstrap(activeSlug, dateKey);
    setTenants(allTenants);
    setBootstrap(data);
    setMode(apiClient.getSourceMode());

    setServiceId((prev) => (data.services.some((s) => s.id === prev) ? prev : data.services[0]?.id ?? ''));
    const activeStaff = data.roster.filter((b) => b.canAcceptAppointments && b.isWorkingToday);
    setBarberId((prev) => (activeStaff.some((b) => b.id === prev) ? prev : activeStaff[0]?.id ?? ''));
  }, [preset.vertical]);

  useEffect(() => {
    void loadBootstrap(selectedSlug, selectedDate);
    return apiClient.subscribe(() => {
      void loadBootstrap(selectedSlug, selectedDate);
    });
  }, [selectedSlug, selectedDate, loadBootstrap]);

  const selectedService = bootstrap?.services.find((s) => s.id === serviceId) ?? null;

  useEffect(() => {
    if (!bootstrap || !barberId || !selectedService) {
      setSlots([]);
      setSelectedSlot(null);
      return;
    }
    let active = true;
    setLoadingSlots(true);
    apiClient
      .getSlots(bootstrap.tenant.id, barberId, selectedDate, selectedService.durationMinutes ?? 30, bootstrap.tenant.slug, selectedService.id)
      .then((res) => {
        if (!active) return;
        setSlots(res);
        setSelectedSlot((prev) => (prev && res.some((s) => s.startIso === prev.startIso && s.available) ? prev : null));
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => { active = false; };
  }, [bootstrap, barberId, selectedDate, selectedService]);

  const handleSelectTenant = (slug: string): void => {
    setReceipt(null);
    setSelectedSlug(slug);
    onNavigate(`#/b/${slug}`);
  };

  const customTags = Object.entries(bootstrap?.tenant.branding.customFields ?? {});

  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-4 border-b border-linea pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          {bootstrap?.tenant.branding.logoUrl && (
            <img
              src={bootstrap.tenant.branding.logoUrl}
              alt={`Logo ${bootstrap.tenant.businessName}`}
              className="h-14 w-14 shrink-0 rounded-2xl border border-linea object-cover"
            />
          )}
          <div>
            <p className="font-etiqueta text-xs tracking-widest text-neon-rojo uppercase">{preset.bookingEyebrow}</p>
            <h1 className="mt-1 font-display text-4xl leading-none text-crema uppercase sm:text-5xl">
              {bootstrap?.tenant.businessName ?? preset.bookingDefaultTitle}
            </h1>
            {bootstrap?.tenant.branding.tagline && (
              <p className="mt-1.5 text-sm text-suave">{bootstrap.tenant.branding.tagline}</p>
            )}
            {customTags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {customTags.map(([k, val]) => (
                  <span key={k} className="rounded-full border border-linea bg-panel px-2.5 py-0.5 font-etiqueta text-[11px] text-suave">
                    {val}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <StatusBadge mode={mode} onResetDemo={() => apiClient.resetDemo()} />
      </header>

      <TenantSelector
        preset={preset}
        tenants={tenants}
        selectedSlug={bootstrap?.tenant.slug ?? selectedSlug}
        onSelectTenant={handleSelectTenant}
      />

      {receipt ? (
        <BookingReceiptCard preset={preset} receipt={receipt} onBookAnother={() => setReceipt(null)} />
      ) : (
        bootstrap && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-linea bg-panel p-4 sm:p-6">
              <BookingServiceAndBarber
                preset={preset}
                days={days}
                selectedDate={selectedDate}
                onSelectDate={(d) => { setSelectedDate(d); setSelectedSlot(null); }}
                services={bootstrap.services}
                selectedServiceId={serviceId}
                onSelectService={(id) => { setServiceId(id); setSelectedSlot(null); }}
                roster={bootstrap.roster}
                selectedBarberId={barberId}
                onSelectBarber={(id) => { setBarberId(id); setSelectedSlot(null); }}
              />
              <div className="mt-6 border-t border-linea pt-6">
                <SlotPicker preset={preset} slots={slots} selectedStartIso={selectedSlot?.startIso ?? ''} onSelectSlot={setSelectedSlot} loading={loadingSlots} />
              </div>
            </section>

            <BookingForm
              preset={preset}
              tenant={bootstrap.tenant}
              serviceId={serviceId}
              serviceName={selectedService?.name ?? ''}
              servicePriceCents={selectedService?.salePriceCents ?? 0}
              staffId={barberId}
              selectedSlot={selectedSlot}
              onSuccess={setReceipt}
            />
          </div>
        )
      )}
    </main>
  );
}

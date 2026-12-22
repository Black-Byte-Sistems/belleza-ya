import { BookingSummarySidebar } from '../components/client/BookingSummarySidebar.js';
import { ProductCatalogDrawer } from '../components/client/ProductCatalogDrawer.js';
import { ServiceUnavailable } from '../components/client/ServiceUnavailable.js';
import { TenantProductStorefront } from '../components/client/TenantProductStorefront.js';
import { useBookingFlow } from '../hooks/useBookingFlow.js';
import type { BookingStep, VerticalCopyPreset } from '../types/index.js';
import { AtelierDiamondDivider } from './AtelierOrnament.js';
import { EsteticaConfirmedPass } from './EsteticaConfirmedPass.js';
import { EsteticaPortalShell } from './EsteticaPortalShell.js';
import { EsteticaStepConfirm } from './EsteticaStepConfirm.js';
import { EsteticaStepHeader } from './EsteticaStepHeader.js';
import { EsteticaStepSchedule } from './EsteticaStepSchedule.js';
import { EsteticaStepService } from './EsteticaStepService.js';
import { EsteticaStepSpecialist } from './EsteticaStepSpecialist.js';
import { buildEsteticaCrumbs, getEsteticaStepMeta } from './atelierFormat.js';

export interface EsteticaClientPageProps {
  readonly preset: VerticalCopyPreset;
  readonly routeSlug: string | null;
  readonly onNavigate?: ((hash: string) => void) | undefined;
}

export function EsteticaClientPage({ preset, routeSlug, onNavigate }: EsteticaClientPageProps) {
  const flow = useBookingFlow(preset, routeSlug);
  const tenant = flow.bootstrap?.tenant ?? null;
  const products = flow.bootstrap?.products ?? [];
  const activeDay = flow.days.find((d) => d.dateKey === flow.selectedDate);
  const dayLabel = activeDay ? `${activeDay.shortLabel} · ${activeDay.fullLabel}` : flow.selectedDate;
  const effectiveStep: BookingStep =
    flow.step === 4 && (!flow.selectedSlot || !flow.selectedBarber || !flow.selectedService) ? 3 : flow.step;
  const meta = getEsteticaStepMeta(effectiveStep, preset.specialistSingular);
  const crumbs = buildEsteticaCrumbs(
    effectiveStep,
    preset.specialistSingular,
    flow.selectedBarber?.fullName,
    flow.selectedService?.name,
    activeDay?.fullLabel,
    flow.selectedSlot?.label,
  );

  return (
    <EsteticaPortalShell preset={preset} tenant={tenant} wide={!flow.receipt}>
      {flow.curtainText && (
        <div role="status" aria-live="polite" className="atelier-veil fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center">
          <AtelierDiamondDivider className="w-40" />
          <p className="mt-4 font-display text-3xl font-semibold tracking-wide text-crema sm:text-4xl">{flow.curtainText}</p>
          <AtelierDiamondDivider className="mt-4 w-40" />
        </div>
      )}

      {flow.loadError?.unavailable ? (
        <ServiceUnavailable message={flow.loadError.message} onRetry={flow.retryLoad} />
      ) : flow.loadError ? (
        <div className="atelier-card-deco mx-auto max-w-2xl rounded-3xl p-6 text-center">
          <h2 className="font-display text-2xl font-semibold text-crema">No encontramos este estudio</h2>
          <p className="mt-2 text-sm text-suave">{flow.loadError.message}</p>
          <a href={preset.clientRouteHash} onClick={() => onNavigate?.(preset.clientRouteHash)} className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-acento px-6 text-sm font-semibold text-tinta hover:bg-acento-hover">
            Ir al estudio principal
          </a>
        </div>
      ) : !flow.bootstrap ? (
        <div className="atelier-card-deco rounded-3xl p-8 text-center text-sm text-suave">Preparando la agenda del estudio...</div>
      ) : flow.receipt ? (
        <div className="mx-auto max-w-2xl">
          <EsteticaConfirmedPass preset={preset} tenant={flow.bootstrap.tenant} receipt={flow.receipt} onBookAnother={flow.resetBooking} />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <EsteticaStepHeader step={effectiveStep} title={meta.title} subtitle={meta.subtitle} crumbs={crumbs} onJumpToStep={flow.setStep} />
            </div>

            {products.length > 0 && (
              <button
                type="button"
                onClick={() => flow.productBag.setDrawerOpen(true)}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-full border border-oro-deco/70 sm:self-auto bg-panel px-4 text-sm font-semibold text-crema shadow-xs transition-colors hover:border-acento hover:bg-acento hover:text-tinta"
              >
                <span>Productos</span>
                <span className="rounded-full bg-acento px-2 py-0.5 font-etiqueta text-xs font-bold text-tinta">
                  {flow.productBag.totalCount > 0 ? flow.productBag.totalCount : products.length}
                </span>
              </button>
            )}
          </div>

          {effectiveStep === 1 ? (
            <>
              <EsteticaStepSpecialist
                preset={preset}
                tenant={flow.bootstrap.tenant}
                reviewsSummary={flow.reviewsSummary}
                staff={flow.activeStaff}
                selectedId={flow.barberId}
                onSelect={(id) => { flow.setBarberId(id); flow.setSelectedSlot(null); }}
                onContinue={() => flow.advanceWithCurtain('Elige tu tratamiento', 2)}
              />
              <TenantProductStorefront
                variant="estetica"
                tenant={flow.bootstrap.tenant}
                products={products}
                bagController={flow.productBag}
              />
            </>
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div>
                {effectiveStep === 2 && (
                  <EsteticaStepService
                    services={flow.bootstrap.services}
                    selectedId={flow.serviceId}
                    customFields={flow.bootstrap.tenant.branding.customFields}
                    onSelect={(id) => { flow.setServiceId(id); flow.setSelectedSlot(null); }}
                    onBack={() => flow.setStep(1)}
                    onContinue={() => flow.advanceWithCurtain('Elige fecha y hora', 3)}
                  />
                )}

                {effectiveStep === 3 && (
                  <EsteticaStepSchedule
                    days={flow.days}
                    selectedDate={flow.selectedDate}
                    onSelectDate={(d) => { flow.setSelectedDate(d); flow.setSelectedSlot(null); }}
                    slots={flow.slots}
                    selectedSlot={flow.selectedSlot}
                    onSelectSlot={flow.setSelectedSlot}
                    loadingSlots={flow.loadingSlots}
                    slotsError={flow.slotsError}
                    specialistName={flow.selectedBarber?.fullName ?? preset.specialistSingular}
                    onBack={() => flow.setStep(2)}
                    onContinue={() => flow.advanceWithCurtain('Preparando tu invitación', 4)}
                  />
                )}

                {effectiveStep === 4 && flow.selectedBarber && flow.selectedService && flow.selectedSlot && (
                  <EsteticaStepConfirm
                    preset={preset}
                    tenant={flow.bootstrap.tenant}
                    specialist={flow.selectedBarber}
                    service={flow.selectedService}
                    slot={flow.selectedSlot}
                    dateLabel={dayLabel}
                    name={flow.name}
                    onNameChange={flow.setName}
                    phone={flow.phone}
                    onPhoneChange={flow.setPhone}
                    email={flow.email}
                    onEmailChange={flow.setEmail}
                    phoneDigits={flow.phoneDigits}
                    paymentMethod={flow.paymentMethod}
                    onPaymentChange={flow.setPaymentMethod}
                    consent={flow.consent}
                    onConsentChange={flow.setConsent}
                    honeypot={flow.honeypot}
                    onHoneypotChange={flow.setHoneypot}
                    loyalty={flow.loyalty}
                    formError={flow.formError}
                    submitting={flow.submitting}
                    onBack={() => flow.setStep(3)}
                    onSubmit={() => { void flow.submitBooking(); }}
                  />
                )}
              </div>

              <BookingSummarySidebar
                variant="estetica"
                tenant={flow.bootstrap.tenant}
                specialist={flow.selectedBarber}
                service={flow.selectedService}
                dateLabel={dayLabel}
                slot={flow.selectedSlot}
                productsCount={products.length}
                bagController={flow.productBag}
              />
            </div>
          )}
        </div>
      )}

      {flow.bootstrap && (
        <ProductCatalogDrawer
          open={flow.productBag.drawerOpen}
          variant="estetica"
          tenant={flow.bootstrap.tenant}
          products={products}
          bagController={flow.productBag}
          onClose={() => flow.productBag.setDrawerOpen(false)}
        />
      )}
    </EsteticaPortalShell>
  );
}

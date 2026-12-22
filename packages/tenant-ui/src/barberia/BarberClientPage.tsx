import { BookingSummarySidebar } from '../components/client/BookingSummarySidebar.js';
import { ProductCatalogDrawer } from '../components/client/ProductCatalogDrawer.js';
import { ServiceUnavailable } from '../components/client/ServiceUnavailable.js';
import { TenantProductStorefront } from '../components/client/TenantProductStorefront.js';
import { useBookingFlow } from '../hooks/useBookingFlow.js';
import type { VerticalCopyPreset } from '../types/index.js';
import { BarberConfirmedPass } from './BarberConfirmedPass.js';
import { BarberMissingTenant } from './BarberMissingTenant.js';
import { useSyncBarberShellBrand } from './BarberPortalShell.js';
import { BarberStepConfirm } from './BarberStepConfirm.js';
import { BarberStepHeader } from './BarberStepHeader.js';
import { BarberStepSchedule } from './BarberStepSchedule.js';
import { BarberStepService } from './BarberStepService.js';
import { BarberStepSpecialist } from './BarberStepSpecialist.js';

interface BarberClientPageProps {
  readonly preset: VerticalCopyPreset;
  readonly routeSlug: string | null;
  readonly onNavigate?: ((hash: string) => void) | undefined;
}

export function BarberClientPage({ preset, routeSlug, onNavigate }: BarberClientPageProps) {
  const flow = useBookingFlow(preset, routeSlug);

  useSyncBarberShellBrand(
    flow.bootstrap?.tenant.businessName ?? null,
    flow.bootstrap?.tenant.branding.logoUrl ?? null,
  );

  const navigateHash = (hash: string): void => {
    if (onNavigate) return onNavigate(hash);
    window.location.hash = hash;
  };

  if (flow.loadError?.unavailable) {
    return (
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <ServiceUnavailable message={flow.loadError.message} onRetry={flow.retryLoad} />
      </main>
    );
  }

  if (flow.loadError) {
    return (
      <BarberMissingTenant
        loadError={flow.loadError.message}
        routeSlug={routeSlug}
        defaultRouteHash={preset.clientRouteHash}
        onNavigateHash={navigateHash}
      />
    );
  }

  if (!flow.bootstrap) {
    return (
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <div className="min-h-[380px] animate-pulse rounded-2xl border border-linea bg-panel p-6" aria-busy="true">
          <p className="font-etiqueta text-xs tracking-wider text-suave uppercase">Cargando agenda...</p>
        </div>
      </main>
    );
  }

  const { tenant, services, products } = flow.bootstrap;
  const activeDay = flow.days.find((d) => d.dateKey === flow.selectedDate);
  const dateLabel = (activeDay ? `${activeDay.shortLabel} · ${activeDay.fullLabel}` : flow.selectedDate).toUpperCase();
  const activeStep = flow.step === 4 && (!flow.selectedBarber || !flow.selectedService || !flow.selectedSlot) ? 3 : flow.step;

  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {flow.curtainText && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/95 px-6" role="status" aria-live="polite">
          <div className="street-curtain flex items-center gap-3 border-l-4 border-acento bg-panel px-6 py-4">
            <span className="font-display text-4xl font-black tracking-wider text-crema uppercase sm:text-5xl">
              {flow.curtainText}
            </span>
          </div>
        </div>
      )}

      {flow.receipt ? (
        <div className="mx-auto max-w-2xl">
          <BarberConfirmedPass preset={preset} tenant={tenant} receipt={flow.receipt} onBookAnother={flow.resetBooking} />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <BarberStepHeader
                step={activeStep}
                selectedBarber={flow.selectedBarber}
                selectedService={flow.selectedService}
                selectedDateLabel={dateLabel}
                selectedSlot={flow.selectedSlot}
                onGoToStep={(target) => {
                  flow.setFormError(null);
                  flow.setStep(target);
                }}
              />
            </div>

            {products.length > 0 && (
              <button
                type="button"
                onClick={() => flow.productBag.setDrawerOpen(true)}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 self-start rounded-full border border-acento/70 sm:self-auto bg-panel px-4 text-sm font-semibold text-crema transition-colors hover:bg-acento hover:text-tinta"
              >
                <span>Productos</span>
                <span className="rounded-full bg-acento px-2 py-0.5 text-xs font-bold text-tinta">
                  {flow.productBag.totalCount > 0 ? flow.productBag.totalCount : products.length}
                </span>
              </button>
            )}
          </div>

          {activeStep === 1 ? (
            <>
              <BarberStepSpecialist
                preset={preset} tenant={tenant} reviewsSummary={flow.reviewsSummary} activeStaff={flow.activeStaff} selectedBarber={flow.selectedBarber}
                onSelectBarber={(id) => { flow.setBarberId(id); flow.setSelectedSlot(null); }}
                onContinue={(barber) => flow.advanceWithCurtain(`Con ${barber.fullName.trim().split(/\s+/)[0] ?? barber.fullName}`, 2)}
              />
              <TenantProductStorefront
                variant="barber"
                tenant={tenant}
                products={products}
                bagController={flow.productBag}
              />
            </>
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div>
                {activeStep === 2 && (
                  <BarberStepService
                    services={services} selectedServiceId={flow.serviceId}
                    onSelectService={(id) => { flow.setServiceId(id); flow.setSelectedSlot(null); }}
                    onContinue={() => flow.advanceWithCurtain(flow.selectedService?.name ?? 'Elige hora', 3)}
                  />
                )}

                {activeStep === 3 && (
                  <BarberStepSchedule
                    preset={preset} days={flow.days} selectedDate={flow.selectedDate}
                    onSelectDate={(d) => { flow.setSelectedDate(d); flow.setSelectedSlot(null); }}
                    slots={flow.slots} selectedSlot={flow.selectedSlot} onSelectSlot={flow.setSelectedSlot}
                    loadingSlots={flow.loadingSlots} slotsError={flow.slotsError}
                    onContinue={() => flow.advanceWithCurtain(`Turno ${flow.selectedSlot?.label ?? ''}`, 4)}
                  />
                )}

                {activeStep === 4 && flow.selectedBarber && flow.selectedService && flow.selectedSlot && (
                  <BarberStepConfirm
                    preset={preset} tenant={tenant} selectedBarber={flow.selectedBarber} selectedService={flow.selectedService}
                    selectedDateLabel={dateLabel} selectedSlot={flow.selectedSlot}
                    name={flow.name} onNameChange={flow.setName} phone={flow.phone} onPhoneChange={flow.setPhone}
                    email={flow.email} onEmailChange={flow.setEmail}
                    phoneDigits={flow.phoneDigits} paymentMethod={flow.paymentMethod} onPaymentMethodChange={flow.setPaymentMethod}
                    consent={flow.consent} onConsentChange={flow.setConsent} honeypot={flow.honeypot} onHoneypotChange={flow.setHoneypot}
                    loyalty={flow.loyalty} formError={flow.formError} submitting={flow.submitting} onSubmit={flow.submitBooking}
                  />
                )}
              </div>

              <BookingSummarySidebar
                variant="barber"
                tenant={tenant}
                specialist={flow.selectedBarber}
                service={flow.selectedService}
                dateLabel={dateLabel}
                slot={flow.selectedSlot}
                productsCount={products.length}
                bagController={flow.productBag}
              />
            </div>
          )}
        </>
      )}

      <ProductCatalogDrawer
        open={flow.productBag.drawerOpen}
        variant="barber"
        tenant={tenant}
        products={products}
        bagController={flow.productBag}
        onClose={() => flow.productBag.setDrawerOpen(false)}
      />
    </main>
  );
}

import type {
  AuthSessionDto,
  AutomationSummaryDto,
  BarberRosterDto,
  ClientReviewDto,
  CreateClientReviewPayload,
  ReviewPromptDetailsDto,
  TenantReviewsSummaryDto,
  UpdateStaffProfilePayload,
} from '@belleza-ya/shared';
import {
  fetchApiJson,
  notifyApiListeners,
  previewStore,
  withApiFallback,
} from './api-transport.js';

export const automationsApiMethods = {
  async getTenantReviews(slug: string): Promise<TenantReviewsSummaryDto> {
    return withApiFallback(
      () => fetchApiJson<TenantReviewsSummaryDto>(`/api/v1/tenants/${encodeURIComponent(slug)}/reviews`),
      () => previewStore.getTenantReviews(slug),
    );
  },
  async getReviewPrompt(token: string): Promise<ReviewPromptDetailsDto> {
    return withApiFallback(
      () => fetchApiJson<ReviewPromptDetailsDto>(`/api/v1/reviews/by-token/${encodeURIComponent(token)}`),
      () => previewStore.getReviewPrompt(token),
    );
  },
  async submitReview(token: string, payload: CreateClientReviewPayload): Promise<ClientReviewDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ review: ClientReviewDto }>(`/api/v1/reviews/by-token/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      notifyApiListeners();
      return res.review;
    }, () => previewStore.submitReview(token, payload));
  },
  async runAutomations(session: AuthSessionDto): Promise<AutomationSummaryDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<AutomationSummaryDto>('/api/v1/barber/automations/run', { method: 'POST', body: '{}' }, session.token);
      notifyApiListeners();
      return res;
    }, () => previewStore.runAutomations(session.user.tenantId));
  },
  async updateStaffProfile(session: AuthSessionDto, payload: UpdateStaffProfilePayload): Promise<BarberRosterDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<BarberRosterDto>(
        '/api/v1/barber/staff/profile',
        { method: 'PATCH', body: JSON.stringify(payload) },
        session.token,
      );
      notifyApiListeners();
      return res;
    }, () => {
      previewStore.updateStaffProfile(session.user.tenantId, payload);
      const ws = previewStore.getWorkspace(session.user.tenantId);
      const updated = ws.roster.find((r) => r.id === payload.staffId);
      if (!updated) throw new Error('Especialista no encontrado en esta sesión.');
      return updated;
    });
  },
};

import { apiRequest } from './api';
import { normalizePlace, normalizeReport } from '../utils/crowdHelpers';

export async function submitCrowdReport({ placeId, crowdLevel, waitingTime }) {
  const data = await apiRequest('/reports', {
    method: 'POST',
    requiresAuth: true,
    body: { placeId, crowdLevel, waitingTime },
  });
  return {
    ...data,
    place: normalizePlace(data.place),
    report: normalizeReport(data.report),
  };
}

export async function fetchMyReports() {
  const data = await apiRequest('/reports/my-reports', { requiresAuth: true });
  return (data.reports || []).map(normalizeReport);
}

export async function fetchActivitySummary() {
  const data = await apiRequest('/activity/summary', { requiresAuth: true });
  return {
    summary: data.summary,
    recentReports: (data.recentReports || []).map(normalizeReport),
  };
}

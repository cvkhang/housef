
import apiClient from '../../../lib/apiClient';

const path = (projectId, portal = false) => (portal ? '/portal' : '') + '/projects/' + projectId + '/payments';

export async function fetchPayments(projectId, portal) {
  const { data } = await apiClient.get(path(projectId, portal));
  return data.data;
}

export async function savePlan(projectId, fields) {
  const { data } = await apiClient.put(path(projectId), fields);
  return data.data;
}

export async function decideRevision(projectId, id, portal, action, note) {
  const { data } = await apiClient.post(path(projectId, portal) + '/revisions/' + id + '/' + action, { note });
  return data.data;
}

export async function linkAcceptance(projectId, id, acceptanceId) {
  const { data } = await apiClient.put(path(projectId) + '/' + id + '/acceptance', { acceptanceId });
  return data.data;
}

export async function fetchReceipts(projectId, id, portal, params) {
  const { data } = await apiClient.get(path(projectId, portal) + '/' + id + '/receipts', { params });
  return data.data;
}

export async function cancelReceipt(projectId, id, receiptId, reason) {
  const { data } = await apiClient.post(path(projectId) + '/' + id + '/receipts/' + receiptId + '/cancel', { reason });
  return data.data;
}

export async function recordReceipt(projectId, id, fields) {
  const { data } = await apiClient.post(path(projectId) + '/' + id + '/receipts', fields);
  return data.data;
}

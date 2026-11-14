import { api } from '../axiosInstance';
import type { ApiResponse, PolicyRequest, PolicyResponse, PolicyStatus, PaginatedResponse } from '../../types/api';
export const policyService = {
  getPoliciesByCustomer: async (id: number, page = 0, size = 20) => (await api.get<ApiResponse<PaginatedResponse<PolicyResponse>>>(`/policies/customer/${id}`, { params: { page, size } })).data.data,
  getAllPolicies: async (page = 0, size = 20, search = '', status?: PolicyStatus) => (await api.get<ApiResponse<PaginatedResponse<PolicyResponse>>>('/policies', { params: { page, size, search, status } })).data.data,
  getPolicyById: async (id: number) => (await api.get<ApiResponse<PolicyResponse>>(`/policies/${id}`)).data.data,
  createPolicy: async (body: PolicyRequest) => (await api.post<ApiResponse<PolicyResponse>>('/policies', body)).data.data,
  quote: async (body: PolicyRequest) => (await api.post<ApiResponse<number>>('/policies/quote', body)).data.data,
  updatePolicyStatus: async (id: number, status: PolicyStatus) => (await api.patch<ApiResponse<PolicyResponse>>(`/policies/${id}/status`, null, { params: { status } })).data.data,
};

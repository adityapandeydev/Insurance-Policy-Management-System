import { api } from '../axiosInstance';
import type { ApiResponse, ClaimRequest, ClaimResponse, ClaimStatus, PaginatedResponse } from '../../types/api';
export const claimService = {
  getClaimsByPolicy: async (id: number) => (await api.get<ApiResponse<PaginatedResponse<ClaimResponse>>>(`/claims/policy/${id}`)).data.data,
  getAllClaims: async (page = 0, size = 20, status?: ClaimStatus) => (await api.get<ApiResponse<PaginatedResponse<ClaimResponse>>>('/claims', { params: { page, size, status } })).data.data,
  getClaimById: async (id: number) => (await api.get<ApiResponse<ClaimResponse>>(`/claims/${id}`)).data.data,
  submitClaim: async (body: ClaimRequest) => (await api.post<ApiResponse<ClaimResponse>>('/claims', body)).data.data,
  startReview: async (id: number) => (await api.post<ApiResponse<ClaimResponse>>(`/claims/${id}/review`)).data.data,
  withdraw: async (id: number) => (await api.post<ApiResponse<ClaimResponse>>(`/claims/${id}/withdraw`)).data.data,
  approveClaim: async (id: number, reviewNotes: string) => (await api.post<ApiResponse<ClaimResponse>>(`/claims/${id}/approve`, { reviewNotes })).data.data,
  rejectClaim: async (id: number, reviewNotes: string) => (await api.post<ApiResponse<ClaimResponse>>(`/claims/${id}/reject`, { reviewNotes })).data.data,
};

export type Role = 'ROLE_CUSTOMER' | 'ROLE_AGENT' | 'ROLE_ADMIN';
export type PolicyStatus = 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
export type PolicyType = 'HEALTH' | 'VEHICLE' | 'PROPERTY' | 'LIFE' | 'TRAVEL';
export type ClaimStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  statusCode: number;
}

export interface CustomerResponse {
  id: number;
  phoneNumber: string;
  address: string;
  dateOfBirth: string;
  nationalId: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  occupation: string;
  age: number;
  enabled: boolean;
  agentId: number | null;
  agentName: string | null;
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  totalPolicies: number;
  totalClaims: number;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyResponse {
  id: number;
  policyNumber: string;
  policyName: string;
  policyType: PolicyType;
  description: string;
  coverageAmount: number;
  premiumAmount: number;
  startDate: string;
  endDate: string;
  status: PolicyStatus;
  premiumFrequency: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  totalClaims: number;
  approvedClaims: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimResponse {
  id: number;
  claimNumber: string;
  description: string;
  claimAmount: number;
  status: ClaimStatus;
  reviewNotes: string;
  submittedAt: string;
  reviewedAt: string;
  incidentDate: string;
  policyId: number;
  policyNumber: string;
  policyName: string;
  policyCoverageAmount: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardResponse {
  totalCoverage: number | null;
  totalCustomers: number;
  totalPolicies: number;
  activePolicies: number;
  expiredPolicies: number;
  pendingPolicies: number;
  cancelledPolicies: number;
  totalClaims: number;
  pendingClaims: number;
  claimsUnderReview: number;
  approvedClaims: number;
  rejectedClaims: number;
  lowRiskCustomers: number;
  mediumRiskCustomers: number;
  highRiskCustomers: number;
  totalUsers: number;
  totalAgents: number;
  totalAdmins: number;
  generatedAt: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  pageable: {
    pageNumber: number;
    pageSize: number;
  };
  totalElements: number;
  totalPages: number;
  last: boolean;
  size: number;
  number: number;
  first: boolean;
  numberOfElements: number;
  empty: boolean;
}

export interface PolicyRequest {
  policyName: string;
  policyType: PolicyType;
  description?: string;
  coverageAmount: number;
  startDate: string;
  endDate: string;
  premiumFrequency: 'MONTHLY' | 'QUARTERLY' | 'SEMI_ANNUAL' | 'ANNUAL';
  customerId: number;
}
export interface ClaimRequest { policyId: number; description: string; claimAmount: number; incidentDate: string }
export interface RegisterRequest { firstName: string; lastName: string; email: string; password: string; phoneNumber?: string; dateOfBirth?: string; address?: string }
export interface RiskAssessmentResponse {
  id: number; customerId: number; customerName: string; ageScore: number; coverageScore: number;
  claimHistoryScore: number; totalRiskScore: number; riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  assessmentNotes: string; premiumMultiplier: number; assessedAt: string;
}

export interface TeamMember { id: number; firstName: string; lastName: string; email: string; role: Role; enabled: boolean; assignedCustomers: number }

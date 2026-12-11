/**
 * API client for communicating with the FastAPI backend.
 * Automatically attaches the stored JWT token when available.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || '';
const TOKEN_STORAGE_KEY = 'hireready_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message =
      typeof errorData.detail === 'string'
        ? errorData.detail
        : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return response.json();
}

export function checkBackendHealth() {
  return apiRequest('/api/health');
}

export const authApi = {
  register: (payload) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => apiRequest('/api/auth/me'),
  updateProfile: (payload) =>
    apiRequest('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  checkAdmin: () => apiRequest('/api/auth/admin-check'),
};

export const studentApi = {
  getDashboard: () => apiRequest('/api/student/dashboard'),
  getJourney: () => apiRequest('/api/student/journey'),
  getAnalytics: () => apiRequest('/api/student/analytics'),
};

export const companiesApi = {
  list: () => apiRequest('/api/companies'),
  startDrive: (payload) =>
    apiRequest('/api/drives/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyDrives: () => apiRequest('/api/drives/my'),
  getDrive: (driveId) => apiRequest(`/api/drives/${driveId}`),
};

export const assessmentsApi = {
  getAptitude: (driveId) => apiRequest(`/api/assessments/${driveId}/aptitude`),
  submitAptitude: (driveId, answers) =>
    apiRequest(`/api/assessments/${driveId}/aptitude/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
  getTechnical: (driveId) => apiRequest(`/api/assessments/${driveId}/technical`),
  runCode: (problemId, code) =>
    apiRequest('/api/assessments/code/run', {
      method: 'POST',
      body: JSON.stringify({ problem_id: problemId, code }),
    }),
  submitTechnical: (driveId, mcqAnswers, codingSubmissions) =>
    apiRequest(`/api/assessments/${driveId}/technical/submit`, {
      method: 'POST',
      body: JSON.stringify({
        mcq_answers: mcqAnswers,
        coding_submissions: codingSubmissions,
      }),
    }),
};

export const interviewApi = {
  start: (driveId) =>
    apiRequest(`/api/interview/${driveId}/start`, { method: 'POST' }),
  submitAnswer: (driveId, questionId, answerText) =>
    apiRequest(`/api/interview/${driveId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ question_id: questionId, answer_text: answerText }),
    }),
  complete: (driveId) =>
    apiRequest(`/api/interview/${driveId}/complete`, { method: 'POST' }),
};

export const analyticsApi = {
  getDriveAnalytics: (driveId) => apiRequest(`/api/analytics/drive/${driveId}`),
  getLeaderboard: (companyId = '') =>
    apiRequest(`/api/leaderboard${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ''}`),
};

export const adminApi = {
  getOverview: () => apiRequest('/api/admin/overview'),
  listCompanies: () => apiRequest('/api/admin/companies'),
  createCompany: (payload) =>
    apiRequest('/api/admin/companies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteCompany: (companyId) =>
    apiRequest(`/api/admin/companies/${companyId}`, { method: 'DELETE' }),
  updateTestConfig: (companyId, payload) =>
    apiRequest(`/api/admin/tests/${companyId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listQuestions: () => apiRequest('/api/admin/questions'),
  createMcq: (payload) =>
    apiRequest('/api/admin/questions/mcq', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteMcq: (questionId) =>
    apiRequest(`/api/admin/questions/mcq/${questionId}`, { method: 'DELETE' }),
  createCoding: (payload) =>
    apiRequest('/api/admin/questions/coding', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteCoding: (problemId) =>
    apiRequest(`/api/admin/questions/coding/${problemId}`, { method: 'DELETE' }),
  listResults: (companyId = '', status = '') => {
    const params = new URLSearchParams();
    if (companyId) params.set('company_id', companyId);
    if (status) params.set('status', status);
    const qs = params.toString();
    return apiRequest(`/api/admin/results${qs ? `?${qs}` : ''}`);
  },
};

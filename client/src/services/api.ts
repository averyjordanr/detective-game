import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    if (import.meta.env.DEV) {
      console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - redirect to login
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Type-safe API methods
export const gameApi = {
  // Sessions
  getSessions: () => api.get('/api/v1/sessions'),
  getSession: (id: string) => api.get(`/api/v1/sessions/${id}`),
  createSession: (caseId: string) => api.post('/api/v1/sessions', { caseId }),
  deleteSession: (id: string) => api.delete(`/api/v1/sessions/${id}`),

  // Cases
  generateCase: (params: {
    difficulty: string;
    crimeType?: string;
    era: string;
    duration: string;
  }) => api.post('/api/v1/cases/generate', params),

  startCase: (caseId: string) => api.post(`/api/v1/cases/${caseId}/start`),

  // Locations
  visitLocation: (sessionId: string, locationId: string) =>
    api.post(`/api/v1/sessions/${sessionId}/locations/${locationId}/visit`),

  searchArea: (sessionId: string, locationId: string, areaId: string) =>
    api.post(`/api/v1/sessions/${sessionId}/locations/${locationId}/search/${areaId}`),

  // Evidence
  examineEvidence: (sessionId: string, evidenceId: string) =>
    api.post(`/api/v1/sessions/${sessionId}/evidence/${evidenceId}/examine`),

  analyzeEvidence: (sessionId: string, evidenceId: string, analysisType: string) =>
    api.post(`/api/v1/sessions/${sessionId}/evidence/${evidenceId}/analyze`, { analysisType }),

  // Interrogation
  sendMessage: (sessionId: string, characterId: string, message: string) =>
    api.post(`/api/v1/sessions/${sessionId}/interrogation/${characterId}`, { message }),

  presentEvidence: (sessionId: string, characterId: string, evidenceId: string) =>
    api.post(`/api/v1/sessions/${sessionId}/interrogation/${characterId}/evidence`, { evidenceId }),

  // Notebook
  getNotebook: (sessionId: string) => api.get(`/api/v1/sessions/${sessionId}/notebook`),

  addNote: (sessionId: string, title: string, content: string) =>
    api.post(`/api/v1/sessions/${sessionId}/notebook/notes`, { title, content }),

  deleteNote: (sessionId: string, noteId: string) =>
    api.delete(`/api/v1/sessions/${sessionId}/notebook/notes/${noteId}`),

  markSuspect: (sessionId: string, characterId: string, markedAs: string | null) =>
    api.put(`/api/v1/sessions/${sessionId}/notebook/suspects/${characterId}`, { markedAs }),

  // Deduction
  getDeductions: (sessionId: string) => api.get(`/api/v1/sessions/${sessionId}/deductions`),

  addDeductionNode: (
    sessionId: string,
    node: { type: string; refId?: string; text?: string; x: number; y: number }
  ) => api.post(`/api/v1/sessions/${sessionId}/deductions/nodes`, node),

  connectNodes: (
    sessionId: string,
    fromNodeId: string,
    toNodeId: string,
    connectionType: string
  ) =>
    api.post(`/api/v1/sessions/${sessionId}/deductions/connect`, {
      fromNodeId,
      toNodeId,
      connectionType,
    }),

  deleteConnection: (sessionId: string, connectionId: string) =>
    api.delete(`/api/v1/sessions/${sessionId}/deductions/connection/${connectionId}`),

  // Accusation
  getAccusation: (sessionId: string) => api.get(`/api/v1/sessions/${sessionId}/accusation`),

  updateAccusation: (
    sessionId: string,
    update: {
      accusedId?: string;
      motive?: { type: string; evidence: string[] };
      method?: { type: string; evidence: string[] };
      identityEvidence?: string[];
      opportunityEvidence?: string[];
    }
  ) => api.put(`/api/v1/sessions/${sessionId}/accusation`, update),

  submitAccusation: (sessionId: string) =>
    api.post(`/api/v1/sessions/${sessionId}/accusation/submit`),

  // Hints
  getHint: (sessionId: string, stuckAt?: string) =>
    api.post(`/api/v1/sessions/${sessionId}/hint`, { stuckAt }),
};

export default api;

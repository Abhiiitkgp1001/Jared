import axios from "axios"

// base URL for the FastAPI backend
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

// create axios instance with default config
const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// automatically attach JWT token to every request
// token is stored in localStorage after login
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// if token is expired or invalid, redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token")
      localStorage.removeItem("recruiter_id")
      window.location.href = "/auth/login"
    }
    return Promise.reject(error)
  }
)

// auth
export const authApi = {
  register: (email: string, password: string) =>
    api.post("/auth/register", { email, password }),

  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),

  me: () => api.get("/auth/me"),
}

// sequences
export const sequencesApi = {
  list: () => api.get("/sequences"),

  get: (id: string) => api.get(`/sequences/${id}`),

  create: (name: string) =>
    api.post("/sequences", { name }),

  addSteps: (id: string, steps: { subject: string; html_body: string; delay_minutes: number }[]) =>
    api.post(`/sequences/${id}/steps`, steps),

  start: (id: string) =>
    api.post(`/sequences/${id}/start`),

  delete: (id: string) =>
    api.delete(`/sequences/${id}`),
}

// candidates
export const candidatesApi = {
  upload: (sequenceId: string, file: File) => {
    const formData = new FormData()
    formData.append("file", file)
    return api.post(`/sequences/${sequenceId}/upload`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  },

  list: (sequenceId: string, filters?: { replied?: boolean; state?: string }) =>
    api.get(`/sequences/${sequenceId}/candidates`, { params: filters }),
}

// dashboard
export const dashboardApi = {
  overview: () => api.get("/dashboard/overview"),

  sequence: (id: string) => api.get(`/dashboard/sequences/${id}`),
}

// messages
export const messagesApi = {
  reply: (enrollmentId: string, subject: string, body: string, nylasMessageId?: string) =>
    api.post(`/enrollments/${enrollmentId}/reply`, {
      subject,
      body,
      nylas_message_id: nylasMessageId,
    }),
}

// nylas
export const nylasApi = {
  authUrl: () => api.get("/nylas/auth-url"),
  status: () => api.get("/nylas/status"),
  exchangeCode: (code: string) =>
    api.post(`/nylas/exchange?code=${code}`),
}

export default api
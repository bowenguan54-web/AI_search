import axios from 'axios'
import { ElMessage } from 'element-plus'

const http = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

http.interceptors.response.use(
  res => res.data,
  err => {
    ElMessage.error(err.response?.data?.message || '请求失败，请稍后重试')
    return Promise.reject(err)
  }
)

// ===== 检索接口 =====
export const searchApi = {
  unified: (params: any) => http.post('/search/unified', params),
  regular: (params: any) => http.post('/search/regular', params),
  suggest: (keyword: string) => http.get('/search/suggest', { params: { keyword } }),
  hotwords: () => http.get('/search/hotwords')
}

// ===== AI对话接口 =====
export const chatApi = {
  sessions: () => http.get('/chat/sessions'),
  history: (sessionId: string) => http.get(`/chat/sessions/${sessionId}/messages`),
  ask: (params: any) => http.post('/chat/ask', params),
  createSession: () => http.post('/chat/sessions'),
  deleteSession: (id: string) => http.delete(`/chat/sessions/${id}`)
}

// ===== 文档接口 =====
export const docApi = {
  preview: (docId: string) => http.get(`/docs/${docId}/preview`),
  content: (docId: string) => http.get(`/docs/${docId}/content`)
}

// ===== 模板接口 =====
export const templateApi = {
  list: (params?: any) => http.get('/templates', { params }),
  create: (data: any) => http.post('/templates', data),
  update: (id: string, data: any) => http.put(`/templates/${id}`, data),
  delete: (id: string) => http.delete(`/templates/${id}`),
  toggle: (id: string) => http.patch(`/templates/${id}/toggle`)
}

// ===== 日志接口 =====
export const logApi = {
  search: (params: any) => http.post('/logs/search', params),
  types: () => http.get('/logs/types')
}

// ===== 监控接口 =====
export const monitorApi = {
  status: () => http.get('/monitor/status'),
  metrics: () => http.get('/monitor/metrics'),
  alerts: () => http.get('/monitor/alerts')
}

// ===== 追溯接口 =====
export const traceApi = {
  list: (params?: any) => http.get('/trace/queries', { params }),
  detail: (id: string) => http.get(`/trace/queries/${id}`)
}

export default http

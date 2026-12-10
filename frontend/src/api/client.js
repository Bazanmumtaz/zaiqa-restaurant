import axios from 'axios'

export const api = axios.create({ baseURL: '/api', timeout: 10000 })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('zaiqa_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      const demo = localStorage.getItem('zaiqa_demo_mode')
      if (!demo) {
        localStorage.removeItem('zaiqa_token')
        localStorage.removeItem('zaiqa_user')
        if (!window.location.pathname.startsWith('/login')) window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export async function healthCheck() {
  try {
    const res = await api.get('/health', { timeout: 4000 })
    return res?.data?.success !== false
  } catch {
    return false
  }
}

export default api

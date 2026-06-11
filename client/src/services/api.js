import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (phone, password) => api.post('/auth/login', { phone, password }),
  register: (data) => api.post('/auth/register', data),
  verify: (userId, realName, idCard) => api.post('/auth/verify', { userId, realName, idCard }),
  getProfile: (userId) => api.get(`/auth/profile/${userId}`),
  updateProfile: (userId, data) => api.put(`/auth/profile/${userId}`, data),
};

export const alarmAPI = {
  getAlarms: (params) => api.get('/alarms', { params }),
  getAlarm: (id) => api.get(`/alarms/${id}`),
  createAlarm: (data) => api.post('/alarms', data),
  updateStatus: (id, data) => api.put(`/alarms/${id}/status`, data),
  getStats: () => api.get('/alarms/stats/summary'),
};

export const hazardAPI = {
  getHazards: (params) => api.get('/hazards', { params }),
  getHazard: (id) => api.get(`/hazards/${id}`),
  createHazard: (data) => api.post('/hazards', data),
  updateStatus: (id, data) => api.put(`/hazards/${id}/status`, data),
  confirmHazard: (id, data) => api.put(`/hazards/${id}/confirm`, data),
  getStats: () => api.get('/hazards/stats/summary'),
};

export const drillAPI = {
  getDrills: (params) => api.get('/drills', { params }),
  getDrill: (id) => api.get(`/drills/${id}`),
  createDrill: (data) => api.post('/drills', data),
  updateDrill: (id, data) => api.put(`/drills/${id}`, data),
  publishDrill: (id) => api.post(`/drills/${id}/publish`),
  startDrill: (id) => api.post(`/drills/${id}/start`),
  signInDrill: (id, deptId) => api.post(`/drills/${id}/signin`, { deptId }),
  submitRecord: (id, data) => api.post(`/drills/${id}/record`, data),
  submitSummary: (id, data) => api.post(`/drills/${id}/summary`, data),
};

export const dashboardAPI = {
  getOverview: (params) => api.get('/dashboard/overview', { params }),
  getAlarmTrend: (days, params) => api.get('/dashboard/alarm-trend', { params: { days, ...params } }),
  getHazardTrend: (days, params) => api.get('/dashboard/hazard-trend', { params: { days, ...params } }),
  getHeatmap: (params) => api.get('/dashboard/heatmap', { params }),
  getDeptRanking: (params) => api.get('/dashboard/department-ranking', { params }),
  getAlarmTypes: (params) => api.get('/dashboard/alarm-types', { params }),
  getPrediction: (days, params) => api.get('/dashboard/prediction', { params: { days, ...params } }),
  getComparison: (params) => api.get('/dashboard/comparison', { params }),
};

export const reportAPI = {
  getMonthlyReport: (month) => api.get('/reports/monthly', { params: { month } }),
  exportMonthly: (month) => api.get('/reports/export/monthly', { 
    params: { month },
    responseType: 'blob'
  }),
};

export const departmentAPI = {
  getDepartments: (type) => api.get('/departments', { params: { type } }),
  getDepartment: (id) => api.get(`/departments/${id}`),
};

export default api;

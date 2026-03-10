// ============================================================
// API Service — Axios client for backend communication
// ============================================================
import axios, { AxiosInstance, AxiosError } from 'axios';
import { ApiResponse, SignupRequest } from '../../shared/types';

const API_BASE = 'http://localhost:3001/api';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE,
      timeout: 60000,
      headers: { 'Content-Type': 'application/json' },
    });

    // Add auth token to every request
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle 401 responses
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
          window.location.hash = '#/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // ── Auth ──
  async login(username: string, password: string) {
    const { data } = await this.client.post<ApiResponse>('/auth/login', { username, password });
    return data;
  }

  async signup(signupData: SignupRequest) {
    const { data } = await this.client.post<ApiResponse>('/auth/signup', signupData);
    return data;
  }

  async resendVerification(email: string) {
    const { data } = await this.client.post<ApiResponse>('/auth/resend-otp', { email });
    return data;
  }

  async verifyOTP(email: string, otp: string) {
    const { data } = await this.client.post<ApiResponse>('/auth/verify-otp', { email, otp });
    return data;
  }

  async checkVerificationStatus(email: string) {
    const { data } = await this.client.post<ApiResponse>('/auth/check-verification', { email });
    return data;
  }

  // ── Dashboard ──
  async getDashboardStats() {
    const { data } = await this.client.get<ApiResponse>('/dashboard/stats');
    return data;
  }

  async getDashboardChart(days: number = 7) {
    const { data } = await this.client.get<ApiResponse>(`/dashboard/chart?days=${days}`);
    return data;
  }

  async getQueueStatus() {
    const { data } = await this.client.get<ApiResponse>('/dashboard/queue');
    return data;
  }

  // ── Templates ──
  async getTemplates() {
    const { data } = await this.client.get<ApiResponse>('/templates');
    return data;
  }

  async createTemplate(name: string, body: string) {
    const { data } = await this.client.post<ApiResponse>('/templates', { name, body });
    return data;
  }

  async updateTemplate(id: number, name: string, body: string) {
    const { data } = await this.client.put<ApiResponse>(`/templates/${id}`, { name, body });
    return data;
  }

  async deleteTemplate(id: number) {
    const { data } = await this.client.delete<ApiResponse>(`/templates/${id}`);
    return data;
  }

  async previewTemplate(body: string) {
    const { data } = await this.client.post<ApiResponse>('/templates/preview', { body });
    return data;
  }

  // ── Contacts ──
  async uploadExcel(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await this.client.post<ApiResponse>('/contacts/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }

  async saveContacts(contacts: any[]) {
    const { data } = await this.client.post<ApiResponse>('/contacts/save', { contacts });
    return data;
  }

  async getContacts(limit: number = 100, offset: number = 0) {
    const { data } = await this.client.get<ApiResponse>(`/contacts?limit=${limit}&offset=${offset}`);
    return data;
  }

  // ── SMS ──
  async sendSms(contactIds: number[], templateId: number, scheduleAt?: string) {
    const { data } = await this.client.post<ApiResponse>('/sms/send', {
      contact_ids: contactIds,
      template_id: templateId,
      schedule_at: scheduleAt,
    });
    return data;
  }

  async previewSms(contactIds: number[], templateId: number) {
    const { data } = await this.client.post<ApiResponse>('/sms/preview', {
      contact_ids: contactIds.slice(0, 5),
      template_id: templateId,
    });
    return data;
  }

  async getSmsQueueStatus() {
    const { data } = await this.client.get<ApiResponse>('/sms/queue-status');
    return data;
  }

  async testConnection() {
    const { data } = await this.client.post<ApiResponse>('/sms/test-connection');
    return data;
  }

  // ── Logs ──
  async getLogs(filters: Record<string, string> = {}) {
    const params = new URLSearchParams(filters);
    const { data } = await this.client.get<ApiResponse>(`/logs?${params.toString()}`);
    return data;
  }

  // ── Settings ──
  async getSettings() {
    const { data } = await this.client.get<ApiResponse>('/settings');
    return data;
  }

  async updateSettings(settings: Record<string, string>) {
    const { data } = await this.client.put<ApiResponse>('/settings', settings);
    return data;
  }

  // ── Export ──
  async exportReport(type: 'logs' | 'failed' | 'contacts', format: 'xlsx' | 'csv') {
    const response = await this.client.get(`/export/${type}?format=${format}`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${type}_report.${format}`;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}

export const api = new ApiService();

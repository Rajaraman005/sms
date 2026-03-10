// ============================================================
// Shared TypeScript Types — Enterprise SMS Desktop Application
// ============================================================

// ── Auth ──
export interface User {
  id: number;
  username: string;
  name?: string;
  email?: string;
  phone_number?: string;
  email_verified?: boolean;
  email_otp?: string;
  email_otp_expires_at?: string;
  role: string;
  created_at: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface SignupRequest {
  username: string;
  name: string;
  email: string;
  phone_number: string;
  password: string;
  confirm_password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ── Contacts ──
export interface Contact {
  id: number;
  user_id: number;
  batch_id: string;
  name: string;
  phone_number: string;
  vehicle_number: string;
  start_date: string;
  end_date: string;
  status: 'pending' | 'expiring' | 'expired' | 'valid';
  uploaded_at: string;
}

export interface ContactValidation {
  row: number;
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ExcelUploadResult {
  contacts: Contact[];
  validations: ContactValidation[];
  duplicates: number;
  total: number;
  valid: number;
  invalid: number;
}

// ── Templates ──
export interface Template {
  id: number;
  user_id: number;
  name: string;
  body: string;
  variables: string;
  created_at: string;
  updated_at: string;
}

export interface CreateTemplateRequest {
  name: string;
  body: string;
}

// ── SMS ──
export type SmsStatus = 'queued' | 'sending' | 'sent' | 'failed' | 'scheduled';

export interface SmsLog {
  id: number;
  user_id: number;
  contact_id: number;
  template_id: number;
  phone_number: string;
  message: string;
  status: SmsStatus;
  provider_response: string | null;
  retry_count: number;
  sms_cost: number;
  sent_at: string | null;
  created_at: string;
  // joined fields
  contact_name?: string;
  vehicle_number?: string;
}

export interface SmsQueueItem {
  id: number;
  user_id: number;
  contact_id: number;
  template_id: number;
  phone_number: string;
  message: string;
  status: SmsStatus;
  retry_count: number;
  max_retries: number;
  scheduled_at: string | null;
  created_at: string;
}

export interface SmsSendRequest {
  contact_ids: number[];
  template_id: number;
  schedule_at?: string; // ISO date for scheduled sending
}

export interface QueueStatus {
  total: number;
  queued: number;
  sending: number;
  sent: number;
  failed: number;
  progress: number; // 0-100
}

// ── Dashboard ──
export interface DashboardStats {
  total_contacts: number;
  sms_sent_today: number;
  sms_failed: number;
  sms_pending: number;
  templates_count: number;
}

export interface DailySmsStat {
  date: string;
  sent: number;
  failed: number;
}

// ── Settings ──
export interface AppSettings {
  fast2sms_api_key: string;
  fast2sms_route: string;
  fast2sms_sender_id: string;
  fast2sms_template_id: string;
  rate_limit: string;
  retry_count: string;
  retry_delay_ms: string;
  daily_sms_limit: string;
}

// ── API ──
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// ── Export ──
export type ExportType = 'logs' | 'failed' | 'contacts';
export type ExportFormat = 'xlsx' | 'csv';

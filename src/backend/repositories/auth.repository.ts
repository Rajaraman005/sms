// ============================================================
// Auth Repository — Supabase (async, enterprise-grade)
// ============================================================
import { supabase } from '../database/supabase';
import { User } from '../../shared/types';

export class AuthRepository {
  async findByUsername(username: string): Promise<(User & { password_hash: string }) | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();

    if (error || !data) return null;
    return data;
  }

  async findById(id: number): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('id, username, name, email, phone_number, role, created_at')
      .eq('id', id)
      .single();

    if (error || !data) return null;
    return data;
  }

  async create(
    username: string, 
    passwordHash: string, 
    name: string,
    email: string,
    phoneNumber: string,
    role: string = 'user'
  ): Promise<User> {
    const { data, error } = await supabase
      .from('users')
      .insert({ 
        username, 
        password_hash: passwordHash, 
        name,
        email,
        phone_number: phoneNumber,
        role 
      })
      .select('id, username, name, email, phone_number, role, email_verified, created_at')
      .single();

    if (error) throw new Error(`Failed to create user: ${error.message}`);
    return data!;
  }

  async findByEmail(email: string): Promise<(User & { password_hash: string }) | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !data) return null;
    return data;
  }

  async updateVerificationOTP(
    userId: number,
    otp: string,
    expiresAt: string
  ): Promise<void> {
    const { error } = await supabase
      .from('users')
      .update({
        email_otp: otp,
        email_otp_expires_at: expiresAt,
      })
      .eq('id', userId);

    if (error) throw new Error(`Failed to update OTP: ${error.message}`);
  }

  async updateEmailVerified(userId: number, verified: boolean): Promise<void> {
    const { error } = await supabase
      .from('users')
      .update({
        email_verified: verified,
        email_otp: null,
        email_otp_expires_at: null,
      })
      .eq('id', userId);

    if (error) throw new Error(`Failed to update email verified status: ${error.message}`);
  }
}

export const authRepository = new AuthRepository();

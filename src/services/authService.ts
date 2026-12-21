import type { SubscriptionPlanId, UserProfile } from '../types/pulsarity';

const AUTH_KEY = 'pulsarity_auth_user_v1';

export interface LoginResult {
  requires2FA: boolean;
  email: string;
}

export const authService = {
  getSession(): UserProfile | null {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  },

  saveSession(user: UserProfile | null): void {
    try {
      if (!user) {
        localStorage.removeItem(AUTH_KEY);
      } else {
        localStorage.setItem(AUTH_KEY, JSON.stringify(user));
      }
    } catch {
      // Ignore storage quota issues in restricted browsers
    }
  },

  validateLoginCredentials(email: string, password: string): LoginResult {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      throw new Error('Enter a valid email address.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    return { requires2FA: true, email: trimmed };
  },

  verifyTwoFactorCode(code: string, isBackup = false): boolean {
    const clean = code.trim();
    if (isBackup) {
      return clean.length >= 6;
    }
    return /^\d{6}$/.test(clean);
  },

  createAccount(payload: {
    firstName: string;
    lastName: string;
    email: string;
    dateOfBirth: string;
    company?: string;
    role?: string;
    country: string;
    city: string;
    street: string;
    postalCode: string;
    planId: SubscriptionPlanId;
    billingCycle: 'monthly' | 'annual';
  }): UserProfile {
    const user: UserProfile = {
      id: `usr-${Date.now().toString(36)}`,
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      email: payload.email.trim(),
      dateOfBirth: payload.dateOfBirth,
      company: payload.company?.trim() || undefined,
      role: payload.role?.trim() || undefined,
      country: payload.country,
      city: payload.city.trim(),
      street: payload.street.trim(),
      postalCode: payload.postalCode.trim(),
      planId: payload.planId,
      billingCycle: payload.billingCycle,
      twoFactorEnabled: true,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    this.saveSession(user);
    return user;
  },

  loginAfter2FA(email: string): UserProfile {
    const existing = this.getSession();
    if (existing && existing.email.toLowerCase() === email.toLowerCase() && !existing.isDemo) {
      return existing;
    }
    const localName = email.split('@')[0] || 'Builder';
    const parts = localName.split(/[._-]/);
    const firstName = parts[0] ? parts[0][0].toUpperCase() + parts[0].slice(1) : 'Builder';
    const lastName = parts[1] ? parts[1][0].toUpperCase() + parts[1].slice(1) : '';
    const user: UserProfile = {
      id: `usr-${Date.now().toString(36)}`,
      firstName,
      lastName,
      email,
      dateOfBirth: '1994-05-12',
      country: 'Serbia',
      city: 'Belgrade',
      street: 'Knez Mihailova 14',
      postalCode: '11000',
      planId: 'pro',
      billingCycle: 'annual',
      twoFactorEnabled: true,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    this.saveSession(user);
    return user;
  },

  createDemoUser(): UserProfile {
    const demo: UserProfile = {
      id: 'usr-demo',
      firstName: 'Demo',
      lastName: 'Guest',
      email: 'demo@pulsarity.app',
      dateOfBirth: '1996-01-01',
      company: 'Preview Sandbox',
      role: 'Explorer',
      country: 'Serbia',
      city: 'Belgrade',
      street: 'Sandbox Mode',
      postalCode: '11000',
      planId: 'pro',
      billingCycle: 'monthly',
      twoFactorEnabled: false,
      isDemo: true,
      createdAt: new Date().toISOString(),
    };
    this.saveSession(demo);
    return demo;
  },

  signOut(): void {
    this.saveSession(null);
  },
};

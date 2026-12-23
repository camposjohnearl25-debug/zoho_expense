import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ID, RoleCode } from '@/src/types';

interface SessionState {
  isAuthenticated: boolean;
  userEmail: string;
  userId: ID;
  activeRole: RoleCode;
  zohoOrgScope: ID | 'all';
  login: (email: string, role?: RoleCode, userId?: ID) => void;
  logout: () => void;
  setActiveRole: (role: RoleCode) => void;
  setZohoOrgScope: (orgId: ID | 'all') => void;
}

const DEMO_USERS: Record<string, { role: RoleCode; id: ID }> = {
  'admin@rare.demo': { role: 'admin', id: 'emp-001' },
  'approver@rare.demo': { role: 'approver', id: 'emp-003' },
  'employee@rare.demo': { role: 'employee', id: 'emp-019' },
  'auditor@rare.demo': { role: 'auditor', id: 'emp-060' },
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      userEmail: 'admin@rare.demo',
      userId: 'emp-001',
      activeRole: 'admin',
      zohoOrgScope: 'all',
      login: (email, role, userId) => {
        const lower = email.trim().toLowerCase();
        const preset = DEMO_USERS[lower];
        const resolvedRole: RoleCode =
          role ??
          preset?.role ??
          (lower.includes('admin')
            ? 'admin'
            : lower.includes('approver')
              ? 'approver'
              : lower.includes('audit')
                ? 'auditor'
                : 'employee');
        const resolvedId =
          userId ??
          preset?.id ??
          (resolvedRole === 'admin'
            ? 'emp-001'
            : resolvedRole === 'approver'
              ? 'emp-003'
              : resolvedRole === 'auditor'
                ? 'emp-060'
                : 'emp-019');
        set({
          isAuthenticated: true,
          userEmail: lower || 'admin@rare.demo',
          userId: resolvedId,
          activeRole: resolvedRole,
          zohoOrgScope: 'all',
        });
      },
      logout: () => set({ isAuthenticated: false }),
      setActiveRole: (role) => {
        const idMap: Record<RoleCode, ID> = {
          admin: 'emp-001',
          approver: 'emp-003',
          employee: 'emp-019',
          auditor: 'emp-060',
        };
        const emailMap: Record<RoleCode, string> = {
          admin: 'admin@rare.demo',
          approver: 'approver@rare.demo',
          employee: 'employee@rare.demo',
          auditor: 'auditor@rare.demo',
        };
        set({
          activeRole: role,
          userId: idMap[role] ?? 'emp-001',
          userEmail: emailMap[role] ?? 'admin@rare.demo',
        });
      },
      setZohoOrgScope: (orgId) => set({ zohoOrgScope: orgId }),
    }),
    { name: 'rare-expense-session-v1' }
  )
);

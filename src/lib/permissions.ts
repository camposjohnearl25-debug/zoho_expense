import type { RoleCode } from '@/src/types';

export function hasRole(roles: RoleCode[], target: RoleCode): boolean {
  if (roles.includes('admin') && target === 'approver') return true;
  if (roles.includes('admin') && target === 'employee') return true;
  return roles.includes(target);
}

export function isAdmin(roles: RoleCode[]): boolean {
  return roles.includes('admin');
}

export function isApprover(roles: RoleCode[]): boolean {
  return roles.includes('admin') || roles.includes('approver');
}

export function isAuditorOnly(roles: RoleCode[]): boolean {
  return roles.includes('auditor') && !roles.includes('admin') && !roles.includes('approver') && !roles.includes('employee');
}

export function canWrite(roles: RoleCode[]): boolean {
  return !isAuditorOnly(roles);
}

export function getPrimaryRole(roles: RoleCode[]): RoleCode {
  if (roles.includes('admin')) return 'admin';
  if (roles.includes('approver')) return 'approver';
  if (roles.includes('auditor')) return 'auditor';
  return 'employee';
}

export const IAM_API_BASE: string = import.meta.env.VITE_IAM_API_BASE || '/iam/v1';
export const IAM_ADMIN_URL: string = import.meta.env.VITE_IAM_ADMIN_URL || '/iam-admin/';
export const EMBED_PARENT_ORIGINS: string[] = (import.meta.env.VITE_EMBED_PARENT_ORIGINS || 'https://admin.smyttenpulse.ai')
  .split(',')
  .map((o: string) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

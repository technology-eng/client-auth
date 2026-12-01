export interface ClientRef { code: string; name: string }
export interface ProjectRef { code: string; name: string; client: ClientRef }
export interface Project extends ProjectRef {
  url: string;
  is_public: boolean;
  last_opened_at: string | null;
}
export interface User {
  public_id: string;
  email: string;
  name: string;
  is_super_admin: boolean;
  admin_of: { code: string; name: string; client?: { code: string; name: string } }[]; // projects they administer
  last_login_at: string | null;
}
export interface Me { user: User; projects: Project[]; embed?: boolean }
export interface EmbedSession { url: string; project: string; user: { email: string; name: string } }
export interface AccessRequest {
  id: number;
  project: ProjectRef;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  decided_at: string | null;
}

// Slice B: invite accept (public). GET /auth/invite/{token}
export interface InviteInfo { email: string; name: string; projects: ProjectRef[] }

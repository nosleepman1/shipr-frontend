export type UserRole = "superadmin" | "user";
export type WorkspaceRole = "owner" | "admin" | "developer" | "viewer";
export type BuildPackType = "nixpacks" | "dockerfile" | "static";
export type DeploymentStatus =
  | "queued"
  | "cloning"
  | "building"
  | "deploying"
  | "running"
  | "failed"
  | "cancelled";
export type TriggerSource = "manual" | "webhook" | "rollback" | "api";

export interface User {
  id: string;
  email: string;
  name?: string;
  avatar_url?: string;
  system_role?: UserRole;
  created_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  max_cpus?: number;
  max_memory_mb?: number;
  created_at: string;
  member_role?: WorkspaceRole;
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface Application {
  id: string;
  project_id: string;
  name: string;
  git_repository_url: string;
  git_branch: string;
  build_pack: BuildPackType;
  dockerfile_path?: string;
  base_directory?: string;
  build_command?: string;
  start_command?: string;
  internal_port: number;
  cpu_limit: number;
  memory_limit_mb: number;
  status: string;
  active_deployment_id?: string;
  created_at: string;
  updated_at: string;
}

export interface EnvironmentVariable {
  id: string;
  key: string;
  value: string;
  is_secret: boolean;
  created_at: string;
}

export interface Deployment {
  id: string;
  application_id: string;
  triggered_by?: string;
  trigger_source: TriggerSource;
  status: DeploymentStatus;
  commit_hash?: string;
  commit_message?: string;
  commit_author?: string;
  docker_image_tag?: string;
  container_id?: string;
  started_at?: string;
  finished_at?: string;
  duration_ms?: number;
  created_at: string;
}

export interface Domain {
  id: string;
  application_id: string;
  domain: string;
  is_subdomain: boolean;
  ssl_status: string;
  created_at: string;
}

export interface ContainerMetrics {
  cpu_usage_percent: number;
  memory_usage_mb: number;
  memory_limit_mb: number;
  memory_percent: number;
  timestamp: string;
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_xof: number;
  price_usd: number;
  max_applications: number;
  max_cpus: number;
  max_memory_mb: number;
  custom_domains_allowed: boolean;
  is_active: boolean;
}

export interface WorkspaceSubscription {
  id?: string;
  workspace_id?: string;
  plan_id?: string;
  plan_name: string;
  plan_slug: string;
  status: string;
  max_applications: number;
  max_cpus: number;
  max_memory_mb: number;
  custom_domains_allowed: boolean;
  current_period_end?: string;
}

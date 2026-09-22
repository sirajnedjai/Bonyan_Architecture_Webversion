export interface AdminDashboard { pending_verifications: number; clients: number; offices: number; engineers: number; }
export type AdminManagedAccountType = 'client' | 'independent_engineer' | 'office_engineer' | 'engineering_office';
export interface AdminManagedUser { id:number; display_name:string; email:string; phone:string|null; location:string|null; account_type:AdminManagedAccountType; workspace_type:string; account_status:'active'|'deactivated'; verification_display_status:string; office_name:string|null; member_since:string|null; editable:{name:string;phone:string|null;location:string|null;company_name:string|null;address:string|null;bio:string|null;profile_location:string|null;office_name:string|null;office_description:string|null;office_city:string|null}; }
export interface AdminManagedUserPage { data:AdminManagedUser[]; current_page:number; last_page:number; total:number; }
export interface AdminProfile { name: string; email: string; phone: string | null; }
export interface AdminSessionDevice { browser: string; platform: string; label: string; }
export interface AdminSession { id: string; current: boolean; ip_address: string | null; user_agent: string | null; last_activity_at: string | null; device: AdminSessionDevice; }

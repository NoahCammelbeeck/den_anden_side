// ===== Supabase-forbindelse =====
// Find værdierne i Supabase: Project Settings → Data API / API Keys
//  - Project URL (uden /rest/v1/)  → SUPABASE_URL
//  - Publishable key               → SUPABASE_ANON_KEY
// Nøglen må gerne ligge offentligt på siden: Row Level Security
// i schema.sql sørger for, at den kun kan LÆSE publicerede rækker.
// (Læg ALDRIG service_role-nøglen her.)

window.DAS_CONFIG = {
  SUPABASE_URL: 'https://nmubnjcnqlwaqfbqcrmx.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_luLY-GUcgMFD48cL-Rmx3A_0t5oPKm1',
};

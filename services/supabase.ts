import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://edvsxmquydahiojsakol.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVkdnN4bXF1eWRhaGlvanNha29sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3MDQyOTYsImV4cCI6MjA5NTI4MDI5Nn0.YmHMPzplDOtogKBizW1dvJ34vga_mqU2a0joFApucXs";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

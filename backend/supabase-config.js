(() => {
  const SUPABASE_URL = "https://smbikldveazlscmaxhhe.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Inl9JuqiTAg5olbE6do-oQ_SDdil8to";
  if (!window.supabase?.createClient) {
    console.error("[TMA] Supabase JS did not load.");
    window.tmaCloudStatus = "library-unavailable";
    return;
  }
  window.tmaSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  window.tmaCloudStatus = "client-ready";
})();

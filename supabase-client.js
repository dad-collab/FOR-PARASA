/* Mohit Teaching Institute — Supabase integration layer
   Config khali/placeholder ho to backend band rehta hai aur app
   pehle ki tarah local data par chalta hai. Config bharte hi
   window.MTI_BACKEND se login + data functions mil jayenge. */
(function () {
  const cfg = window.MTI_SUPABASE_CONFIG || {};
  const configReady =
    /^https:\/\/.+\.supabase\.co$/.test(cfg.url || "") &&
    cfg.anonKey && !cfg.anonKey.startsWith("YOUR_");

  if (!configReady) {
    window.MTI_BACKEND = { enabled: false, reason: "config" };
    return;
  }

  let db = null;
  async function ensureClient() {
    if (db) return db;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      await new Promise((resolve, reject) => {
        const sc = document.createElement("script");
        sc.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
        sc.onload = resolve; sc.onerror = reject;
        document.head.appendChild(sc);
      });
    }
    db = window.supabase.createClient(cfg.url, cfg.anonKey);
    window.MTI_BACKEND.db = db;
    return db;
  }

  async function currentProfile() {
    await ensureClient();
    const { data: { user }, error } = await db.auth.getUser();
    if (error || !user) return null;
    const { data, error: pErr } = await db
      .from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (pErr) throw pErr;
    return data;
  }

  window.MTI_BACKEND = {
    enabled: true,
    db,

    /* Email + password login. Admin wahi hoga jiska email
       SQL ke admin_email() mein dala hai; baaki student. */
    async signIn(email, password) {
      await ensureClient();
      const { data, error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { user: data.user, profile: await currentProfile() };
    },

    async signUp(email, password, fullName, className, medium, board) {
      const { data, error } = await db.auth.signUp({
        email, password,
        options: { data: { full_name: fullName, class_name: className, medium, board } }
      });
      if (error) throw error;
      return data;
    },

    async signOut() {
      await ensureClient();
      const { error } = await db.auth.signOut();
      if (error) throw error;
    },

    currentProfile,

    async updateMyProfile(fields) {
      const { data: { user }, error } = await db.auth.getUser();
      if (error || !user) throw error || new Error("Not signed in");
      const safe = {};
      ["full_name","class_name","medium","board","language","phone"].forEach(k=>{
        if (fields && k in fields) safe[k]=fields[k];
      });
      const { data, error: uErr } = await db.from("profiles")
        .update(safe).eq("id", user.id).select().single();
      if (uErr) throw uErr;
      return data;
    },

    async isAdmin() {
      const p = await currentProfile();
      return !!p && p.role === "admin";
    },

    /* ---- Student: sirf apna data (RLS rok lagata hai) ---- */
    async myStudent() {
      const p = await currentProfile();
      if (!p) return null;
      const { data, error } = await db
        .from("students").select("*").eq("profile_id", p.id).maybeSingle();
      if (error) throw error;
      return data;
    },
    async myFees() {
      const { data, error } = await db
        .from("fees").select("*").order("paid_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async myAttendance() {
      const { data, error } = await db
        .from("attendance").select("*")
        .order("attendance_date", { ascending: false });
      if (error) throw error;
      return data;
    },
    async myTests() {
      const { data, error } = await db
        .from("tests").select("*").order("scheduled_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    async myResults() {
      const { data, error } = await db
        .from("results").select("*, tests(title,subject,test_type)")
        .order("submitted_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async notices() {
      const { data, error } = await db
        .from("notices").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async submitResult(testId, studentId, score, totalMarks, answers, topicPerformance) {
      const { data, error } = await db.from("results").insert({
        test_id: testId, student_id: studentId, score,
        total_marks: totalMarks, answers,
        topic_performance: topicPerformance || {}
      }).select().single();
      if (error) throw error;
      return data;
    },

    /* ---- Admin: sab data (sirf admin email par RLS allow karega) ---- */
    async adminStudents() {
      const { data, error } = await db
        .from("students").select("*").order("class_name").order("full_name");
      if (error) throw error;
      return data;
    },
    async adminAddStudent(student) {
      const { data, error } = await db.from("students").insert(student).select().single();
      if (error) throw error;
      return data;
    },
    async adminCollectFee(fee) {
      const { data, error } = await db.from("fees").insert(fee).select().single();
      if (error) throw error;
      return data;
    },
    async adminMarkAttendance(studentId, date, status) {
      const { data, error } = await db.from("attendance").upsert(
        { student_id: studentId, attendance_date: date, status },
        { onConflict: "student_id,attendance_date" }
      ).select().single();
      if (error) throw error;
      return data;
    },
    async adminCreateTest(test) {
      const { data, error } = await db.from("tests").insert(test).select().single();
      if (error) throw error;
      return data;
    },
    async adminPostNotice(notice) {
      const { data, error } = await db.from("notices").insert(notice).select().single();
      if (error) throw error;
      return data;
    },
    async adminAllResults() {
      const { data, error } = await db
        .from("results")
        .select("*, students(full_name,class_name), tests(title,subject)")
        .order("submitted_at", { ascending: false });
      if (error) throw error;
      return data;
    }
  };
})();

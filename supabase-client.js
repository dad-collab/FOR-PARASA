/* Mohit Teaching Institute — Supabase integration layer
   Config khali/placeholder ho to backend band rehta hai aur app
   pehle ki tarah local data par chalta hai. Config bharte hi
   window.MTI_BACKEND se login + data functions mil jayenge. */
(function () {
  const cfg = window.MTI_SUPABASE_CONFIG || {};
  const ready =
    /^https:\/\/.+\.supabase\.co$/.test(cfg.url || "") &&
    cfg.anonKey && !cfg.anonKey.startsWith("YOUR_") &&
    window.supabase && typeof window.supabase.createClient === "function";

  if (!ready) {
    window.MTI_BACKEND = { enabled: false };
    return;
  }

  const db = window.supabase.createClient(cfg.url, cfg.anonKey);

  async function currentProfile() {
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
      const { data, error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { user: data.user, profile: await currentProfile() };
    },

    async signUp(email, password, fullName, className, medium) {
      const { data, error } = await db.auth.signUp({
        email, password,
        options: { data: { full_name: fullName, class_name: className, medium } }
      });
      if (error) throw error;
      return data;
    },

    async signOut() {
      const { error } = await db.auth.signOut();
      if (error) throw error;
    },

    currentProfile,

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

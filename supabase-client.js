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
    },
    /* ---- Tuition app: suchna, notes PDF, admin test ---- */
    async announcements() {
      await ensureClient();
      const { data, error } = await db.from("notices").select("*")
        .eq("published", true).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async notesList() {
      await ensureClient();
      const { data, error } = await db.from("notes").select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async testsList() {
      await ensureClient();
      const { data, error } = await db.from("tests").select("*")
        .in("status", ["available", "upcoming"])
        .order("scheduled_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    async adminPostAnnouncement(notice) {
      await ensureClient();
      const { data, error } = await db.from("notices").insert(notice).select().single();
      if (error) throw error;
      return data;
    },
    async adminDeleteAnnouncement(id) {
      await ensureClient();
      const { error } = await db.from("notices").delete().eq("id", id);
      if (error) throw error;
    },
    async adminUploadNote(file, meta) {
      await ensureClient();
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = [meta.board, meta.class_name, meta.subject, Date.now() + "-" + safe]
        .join("/").replace(/\s+/g, "-");
      const up = await db.storage.from("notes").upload(path, file, { contentType: "application/pdf" });
      if (up.error) throw up.error;
      const { data: pub } = db.storage.from("notes").getPublicUrl(path);
      const { data, error } = await db.from("notes").insert({
        title: meta.title, class_name: meta.class_name, board: meta.board,
        subject: meta.subject, chapter: meta.chapter,
        file_path: path, file_url: pub.publicUrl
      }).select().single();
      if (error) throw error;
      return data;
    },
    async adminDeleteNote(id) {
      await ensureClient();
      const { data: row } = await db.from("notes").select("file_path").eq("id", id).maybeSingle();
      const { error } = await db.from("notes").delete().eq("id", id);
      if (error) throw error;
      if (row && row.file_path) await db.storage.from("notes").remove([row.file_path]);
    },
    /* ---- Admission: bachha form bharta hai, admin approve karta hai ---- */
    async submitAdmission(token, form) {
      await ensureClient();
      const { data, error } = await db.rpc("submit_admission", {
        p_token: token,
        p_student_name: form.student_name,
        p_class_name: form.class_name,
        p_board: form.board,
        p_guardian_name: form.guardian_name || null,
        p_mobile: form.mobile || null,
        p_school_name: form.school_name || null,
        p_address: form.address || null
      });
      if (error) throw error;
      return data;
    },
    async admissionStatus(token) {
      await ensureClient();
      const { data, error } = await db.rpc("admission_status", { p_token: token });
      if (error) throw error;
      return Array.isArray(data) ? (data[0] || null) : data;
    },
    async setStudentPassword(token, hash) {
      await ensureClient();
      const { data, error } = await db.rpc("set_student_password", { p_token: token, p_hash: hash });
      if (error) throw error;
      return data;
    },
    async studentLogin(mobile, hash) {
      await ensureClient();
      const { data, error } = await db.rpc("student_login", { p_mobile: mobile, p_hash: hash });
      if (error) throw error;
      return Array.isArray(data) ? (data[0] || null) : data;
    },
    async adminAdmissions() {
      await ensureClient();
      const { data, error } = await db.from("admission_requests")
        .select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async adminDecideAdmission(id, status) {
      await ensureClient();
      const { data, error } = await db.from("admission_requests")
        .update({ status, decided_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    async adminUpdateAdmission(id, fields) {
      await ensureClient();
      const safe = {};
      ["student_name","class_name","board","school_name","guardian_name","mobile","address"].forEach(k=>{ if(fields && k in fields) safe[k]=fields[k]; });
      safe.updated_at = new Date().toISOString();
      const { data, error } = await db.from("admission_requests")
        .update(safe).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    /* ---- Fees + student remove ---- */
    async studentFees(token) {
      await ensureClient();
      const { data, error } = await db.rpc("student_fees_status", { p_token: token });
      if (error) throw error;
      return Array.isArray(data) ? (data[0] || null) : data;
    },
    async adminFees() {
      await ensureClient();
      const { data, error } = await db.from("student_fees").select("*");
      if (error) throw error;
      return data;
    },
    async adminSaveFee(admissionId, fee) {
      await ensureClient();
      const { data, error } = await db.from("student_fees").upsert({
        admission_id: admissionId,
        total_amount: fee.total_amount,
        paid_amount: fee.paid_amount,
        due_date: fee.due_date || null,
        note: fee.note || null,
        updated_at: new Date().toISOString()
      }, { onConflict: "admission_id" }).select().single();
      if (error) throw error;
      return data;
    },
    async adminDeleteStudent(id) {
      await ensureClient();
      /* Bachhe ka saara data delete: fees, reminder, push address, admission */
      for (const t of ["student_fees", "fee_reminders", "push_subscriptions"]) {
        const { error } = await db.from(t).delete().eq("admission_id", id);
        if (error) throw error;
      }
      const { error } = await db.from("admission_requests").delete().eq("id", id);
      if (error) throw error;
      return true;
    },
    async adminRemoveStudent(id) {
      await ensureClient();
      const { data, error } = await db.from("admission_requests")
        .update({ status: "removed", decided_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    /* ---- Test results: bachha submit kare, admin remove kare ---- */
    async submitResult(r) {
      await ensureClient();
      const { data, error } = await db.from("test_results").insert({
        test_id: String(r.testId), title: r.title || "", subject: r.subject || "",
        student_name: r.name, class_name: r.cls, board: r.board,
        score: r.score, total: r.total
      }).select().single();
      if (error) throw error;
      return data;
    },
    async myResults(name, cls, board) {
      await ensureClient();
      const { data, error } = await db.from("test_results").select("*")
        .eq("student_name", name).eq("class_name", cls).eq("board", board)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async adminResults() {
      await ensureClient();
      const { data, error } = await db.from("test_results").select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async adminDeleteResult(id) {
      await ensureClient();
      const { error } = await db.from("test_results").delete().eq("id", id);
      if (error) throw error;
    },
    /* ---- Fees reminder: admin bheje, bachhe ko apna hi dikhe ---- */
    async adminSendFeeReminders(rows) {
      await ensureClient();
      const { data, error } = await db.from("fee_reminders").insert(rows).select();
      if (error) throw error;
      return data;
    },
    async studentFeeReminders(token) {
      await ensureClient();
      const { data, error } = await db.rpc("student_fee_reminders", { p_token: token });
      if (error) throw error;
      return data || [];
    },
    /* ---- Band app par notification (Web Push) ---- */
    vapidPublicKey: "BM5ZzsvE08VLEj81VqMpWbhtCWpm0FcwAOu8YsGT6IoyOHopHLW8KnPgr-PDN1ph3Wq5UVBJSDB45ZyNSkP48N0",
    async savePushSubscription(token, sub) {
      await ensureClient();
      const j = sub.toJSON();
      const { error } = await db.rpc("save_push_subscription", {
        p_token: token, p_endpoint: j.endpoint,
        p_p256dh: j.keys.p256dh, p_auth: j.keys.auth
      });
      if (error) throw error;
    },
    async adminSendPush(admissionIds, title, body) {
      await ensureClient();
      const { data, error } = await db.functions.invoke("send-push", {
        body: { admission_ids: admissionIds, title, body }
      });
      if (error) throw error;
      return data;
    },
    async adminDeleteTest(id) {
      await ensureClient();
      const { error } = await db.from("tests").delete().eq("id", id);
      if (error) throw error;
    }
  };
})();

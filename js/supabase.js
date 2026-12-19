/* =========================================================
   NOMAD CLASS — Cliente Supabase (PostgreSQL REST API)
   ========================================================= */
(() => {
  "use strict";

  const SUPABASE_URL = "https://yscsnfjrsslvpbhrimom.supabase.co";
  const SUPABASE_KEY = "sb_publishable_gkEb-3XhZjrap92yld0X9A_R4BiR0uL";

  const headers = (extra = {}) => ({
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  });

  async function api(path, opts = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...opts,
      headers: headers(opts.headers || {}),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const err = new Error(`Supabase ${res.status}: ${text}`);
      err.status = res.status;
      err.body = text;
      throw err;
    }
    if (res.status === 204) return null;
    const raw = await res.text();
    return raw ? JSON.parse(raw) : null;
  }

  const NC_SUPA = {
    url: SUPABASE_URL,
    status: "connecting", // "connected" | "schema_missing" | "offline"

    async fetchAll() {
      try {
        const [mods, prods, prompts, users] = await Promise.all([
          api("nc_modules?select=*&order=sort_order.asc"),
          api("nc_products?select=*&order=sort_order.asc"),
          api("nc_prompts?select=*&order=created_at.desc"),
          api("nc_users?select=*&order=created_at.asc"),
        ]);
        this.status = "connected";
        return { mods, prods, prompts, users };
      } catch (err) {
        if (err.status === 404 || (err.body && err.body.includes("PGRST205"))) {
          this.status = "schema_missing";
        } else {
          this.status = "offline";
        }
        return null;
      }
    },

    async syncModules(modules) {
      if (this.status !== "connected") return;
      const rows = modules.map((m, idx) => ({
        id: m.id,
        num: m.num,
        title: m.title,
        subtitle: m.subtitle || "",
        mentor: m.mentor || "murilo",
        about: m.about || "",
        sort_order: idx,
        lessons: m.lessons || [],
        resources: m.resources || [],
        updated_at: new Date().toISOString(),
      }));
      await api("nc_modules", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(rows),
      });
      const existing = await api("nc_modules?select=id");
      const keep = new Set(rows.map((r) => r.id));
      for (const row of existing || []) {
        if (!keep.has(row.id)) {
          await api(`nc_modules?id=eq.${encodeURIComponent(row.id)}`, { method: "DELETE" });
        }
      }
    },

    async syncProducts(products) {
      if (this.status !== "connected") return;
      const rows = products.map((p, idx) => ({
        id: p.id,
        name: p.name,
        cat: p.cat || "Geral",
        price: Number(p.price) || 0,
        img: p.img || "",
        creator: p.creator || "",
        sales: Number(p.sales) || 0,
        views: Number(p.views) || 0,
        likes: Number(p.likes) || 0,
        ad: Boolean(p.ad),
        hook: p.hook || "",
        angle: p.angle || "",
        why: p.why || [],
        sort_order: idx,
        updated_at: new Date().toISOString(),
      }));
      if (rows.length) {
        await api("nc_products", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify(rows),
        });
      }
      const existing = await api("nc_products?select=id");
      const keep = new Set(rows.map((r) => r.id));
      for (const row of existing || []) {
        if (!keep.has(row.id)) {
          await api(`nc_products?id=eq.${encodeURIComponent(row.id)}`, { method: "DELETE" });
        }
      }
    },

    async syncPrompts(prompts) {
      if (this.status !== "connected") return;
      const rows = prompts.map((p) => ({
        id: p.id,
        title: p.title,
        target: p.target || "Roteiro Viral",
        text: p.text,
      }));
      if (rows.length) {
        await api("nc_prompts", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify(rows),
        });
      }
      const existing = await api("nc_prompts?select=id");
      const keep = new Set(rows.map((r) => r.id));
      for (const row of existing || []) {
        if (!keep.has(row.id)) {
          await api(`nc_prompts?id=eq.${encodeURIComponent(row.id)}`, { method: "DELETE" });
        }
      }
    },

    async syncUsers(users) {
      if (this.status !== "connected") return;
      const rows = users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email.toLowerCase(),
        password: u.pass,
        role: u.role || "Aluna Nomad Class",
        is_admin: false,
      }));
      if (rows.length) {
        await api("nc_users", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify(rows),
        });
      }
      const existing = await api("nc_users?select=id,is_admin");
      const keep = new Set(rows.map((r) => r.id));
      for (const row of existing || []) {
        if (!row.is_admin && !keep.has(row.id)) {
          await api(`nc_users?id=eq.${encodeURIComponent(row.id)}`, { method: "DELETE" });
        }
      }
    },

    async authUser(email, password) {
      try {
        const rows = await api(`nc_users?email=eq.${encodeURIComponent(email.toLowerCase())}&select=*`);
        this.status = "connected";
        const u = rows?.[0];
        if (!u) return { ok: false, reason: "not_found" };
        // Primeiro acesso (comprador liberado pela Cakto com senha vazia):
        // aceita a senha padrão nomadclass2026k OU a senha nova (>= 6 chars) que o aluno escolher
        if (!u.password) {
          if (!password || password.length < 6) {
            return { ok: false, reason: "short_password" };
          }
          await this.updateUserPassword(u.email, password);
          return { ok: true, firstAccess: true, user: { email: u.email, name: u.name, role: u.role, isAdmin: Boolean(u.is_admin) } };
        }
        if (password !== u.password) return { ok: false, reason: "wrong_password" };
        return { ok: true, user: { email: u.email, name: u.name, role: u.role, isAdmin: Boolean(u.is_admin) } };
      } catch {
        return null;
      }
    },

    async updateUserPassword(email, newPassword) {
      if (!email || !newPassword) return false;
      try {
        await api(`nc_users?email=eq.${encodeURIComponent(email.toLowerCase())}`, {
          method: "PATCH",
          body: JSON.stringify({ password: newPassword }),
        });
        return true;
      } catch {
        return false;
      }
    },

    async loadProgress(email) {
      if (this.status !== "connected" || !email) return null;
      try {
        const rows = await api(`nc_student_progress?email=eq.${encodeURIComponent(email.toLowerCase())}&select=*`);
        return rows?.[0] || null;
      } catch {
        return null;
      }
    },

    async saveProgress(email, st) {
      if (this.status !== "connected" || !email) return;
      try {
        await api("nc_student_progress", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({
            email: email.toLowerCase(),
            done: st.done || {},
            notes: st.notes || {},
            market: st.market || "US",
            playback_rate: st.playbackRate || 1,
            updated_at: new Date().toISOString(),
          }),
        });
      } catch {}
    },
  };

  window.NC_SUPA = NC_SUPA;
})();

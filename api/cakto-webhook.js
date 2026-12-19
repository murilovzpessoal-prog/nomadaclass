// Vercel Serverless Function — Webhook de compras da Cakto -> Supabase (nc_users)
// Eventos suportados:
//   - Aprovacao: purchase_approved, paid, order.paid, subscription_created, approved
//   - Reembolso/Cancelamento: refunded, refund, chargedback, subscription_canceled, canceled

const SUPABASE_URL = process.env.SUPABASE_URL || "https://yscsnfjrsslvpbhrimom.supabase.co";
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_KEY ||
  "sb_publishable_gkEb-3XhZjrap92yld0X9A_R4BiR0uL";

const APPROVED_EVENTS = new Set([
  "purchase_approved",
  "paid",
  "order.paid",
  "order_paid",
  "subscription_created",
  "subscription_renewed",
  "approved",
  "boleto_gerado_pago",
  "pix_gerado_pago",
]);

const REVOKED_EVENTS = new Set([
  "refunded",
  "refund",
  "purchase_refunded",
  "chargedback",
  "chargeback",
  "subscription_canceled",
  "canceled",
  "cancelled",
]);

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({ ok: true, service: "Nomad Class Cakto Webhook" });
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    // Validação do secret do webhook da Cakto
    const expectedSecret = process.env.CAKTO_WEBHOOK_SECRET || "196c7edf-69ec-43fd-bd03-b1f78215514f";
    if (expectedSecret) {
      const incomingSecret = body.secret || req.headers["x-cakto-secret"] || req.query?.secret;
      if (incomingSecret !== expectedSecret) {
        return res.status(401).json({ error: "Invalid webhook secret" });
      }
    }

    const event = String(body.event || body.status || body.data?.status || "").trim().toLowerCase();
    const customer = body.data?.customer || body.customer || body.data || {};
    const email = String(customer.email || body.email || "").trim().toLowerCase();
    const name = String(customer.name || customer.full_name || body.name || "Aluno Nomad Class").trim();

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Missing valid customer email" });
    }

    const headers = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
    };

    if (REVOKED_EVENTS.has(event)) {
      const delRes = await fetch(
        `${SUPABASE_URL}/rest/v1/nc_users?email=eq.${encodeURIComponent(email)}&is_admin=eq.false`,
        { method: "DELETE", headers }
      );
      return res.status(200).json({ ok: true, action: "revoked", email, status: delRes.status });
    }

    // Se for evento aprovado (ou se status vier 'paid'/'approved' no payload)
    const rawStatus = String(body.data?.status || body.status || "").trim().toLowerCase();
    const isApproved =
      APPROVED_EVENTS.has(event) ||
      rawStatus === "paid" ||
      rawStatus === "approved" ||
      rawStatus === "aprovado";

    if (!isApproved) {
      return res.status(200).json({ ok: true, ignored: true, event, rawStatus });
    }

    const id = "cakto-" + Buffer.from(email).toString("base64url").slice(0, 18);
    const upsertRes = await fetch(`${SUPABASE_URL}/rest/v1/nc_users`, {
      method: "POST",
      headers: { ...headers, Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({
        id,
        name,
        email,
        password: "", // vazio = no 1o login o aluno cria a senha dele ou usa nomadclass2026k
        role: "Aluno Cakto",
        is_admin: false,
      }),
    });

    if (!upsertRes.ok) {
      const errTxt = await upsertRes.text();
      return res.status(500).json({ error: "Supabase error", details: errTxt });
    }

    return res.status(200).json({ ok: true, action: "liberado", email, name });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Internal error" });
  }
};

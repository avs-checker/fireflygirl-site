/* Cloudflare Worker API: POST /api/apply — validates and stores applications in D1. */

const TYPES = new Set(["語聊師", "字聊師", "直播", "三種都想了解"]);
const TIMES = new Set([
  "平日上午", "平日下午", "平日晚上",
  "週末上午", "週末下午", "週末晚上"
]);

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept",
  "access-control-max-age": "86400"
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...CORS
    }
  });
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max || 200) : "";
}

export async function handleApply(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }
  if (request.method !== "POST") {
    return json({ ok: false, error: "Method not allowed." }, 405);
  }

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > 50000) return json({ ok: false, error: "Payload too large." }, 413);

  let raw;
  try {
    raw = await request.json();
  } catch (err) {
    return json({ ok: false, error: "Invalid JSON." }, 400);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return json({ ok: false, error: "Invalid payload." }, 400);
  }

  const name = clean(raw.name, 60);
  if (name.length < 2) return json({ ok: false, error: "請填寫姓名或稱呼。" }, 400);

  const age = Number(raw.age);
  if (!Number.isInteger(age) || age < 18 || age > 80) {
    return json({ ok: false, error: "年齡需介於 18–80 歲。" }, 400);
  }

  const lineId = clean(raw.lineId, 80);
  if (!lineId) return json({ ok: false, error: "請填寫 LINE 帳號或 ID。" }, 400);

  const type = clean(raw.type, 20);
  if (!TYPES.has(type)) return json({ ok: false, error: "請選擇應徵類型。" }, 400);

  const incomingTimes = Array.isArray(raw.times) ? raw.times : [];
  const times = Array.from(new Set(incomingTimes.filter(function (t) { return TIMES.has(t); })));
  if (!times.length) return json({ ok: false, error: "請至少勾選一個可配合的時段。" }, 400);

  if (raw.consent !== true) {
    return json({ ok: false, error: "請勾選同意，才能送出資料。" }, 400);
  }

  if (!env.DB) {
    return json({ ok: false, error: "系統尚未完成設定，請直接聯絡官方 LINE @178hbbxe。" }, 503);
  }

  const createdAt = new Date().toISOString();
  const country = (request.cf && request.cf.country) || "";

  try {
    const result = await env.DB.prepare(
      "INSERT INTO applications " +
      "(created_at, name, age, line_id, line_name, role_type, identity, experience, days, ig, times, why, source, country) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      createdAt, name, age, lineId,
      clean(raw.lineName, 80),
      type,
      clean(raw.identity, 40),
      clean(raw.experience, 60),
      clean(raw.days, 20),
      clean(raw.ig, 80),
      JSON.stringify(times),
      clean(raw.why, 2000),
      clean(raw.source, 40) || "website",
      country
    ).run();

    const id = result && result.meta ? result.meta.last_row_id : null;
    return json({ ok: true, id: id }, 200);
  } catch (err) {
    console.error("apply insert failed", err && err.message ? err.message : err);
    return json({ ok: false, error: "系統忙碌，請稍後再試。" }, 500);
  }
}

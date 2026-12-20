import { handleApply } from "./apply.mjs";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/api/apply") return handleApply(request, env);

    if (path === "/api/health") {
      return Response.json({ ok: true, db: Boolean(env.DB) }, {
        headers: { "cache-control": "no-store" }
      });
    }

    if (url.pathname.startsWith("/api/")) {
      return Response.json({ ok: false, error: "Not found." }, { status: 404 });
    }

    // With assets.run_worker_first = ["/api/*"] most static requests skip
    // this script. This fallback keeps routes working if that is changed.
    return env.ASSETS.fetch(request);
  }
};

// Language auto-switch for 螢火蟲SUGO Girl. No dependencies.
// zh-Hant: original .html | zh-Hans: -zh-cn.html | en: -en.html
(function () {
  "use strict";
  var KEY = "ff-lang-pref";
  if (/[?&]nolang=1(?:&|$)/.test(location.search)) return;

  var pathname = location.pathname;
  var slash = pathname.lastIndexOf("/");
  var dir = pathname.slice(0, slash + 1) || "/";
  var seg = pathname.slice(slash + 1) || "index";
  seg = seg.replace(/\.html$/i, "");
  var current = "zh-Hant";
  if (/-zh-cn$/i.test(seg)) { current = "zh-Hans"; seg = seg.replace(/-zh-cn$/i, ""); }
  else if (/-en$/i.test(seg)) { current = "en"; seg = seg.replace(/-en$/i, ""); }

  function suffixFor(code) {
    if (code === "zh-Hans") return "-zh-cn";
    if (code === "en") return "-en";
    return "";
  }
  function pathFor(code) {
    return dir + seg + suffixFor(code) + ".html" + location.search + location.hash;
  }
  function detect() {
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || "zh-TW";
    l = String(l).toLowerCase();
    if (l.indexOf("zh") === 0) {
      if (/(^|[-_])(cn|sg|my|hans)([-_]|$)/.test(l) || /-(cn|sg|my)$/.test(l)) return "zh-Hans";
      return "zh-Hant";
    }
    return "en";
  }

  var pref = null;
  try { pref = localStorage.getItem(KEY); } catch (e) {}
  if (pref !== "zh-Hant" && pref !== "zh-Hans" && pref !== "en") pref = null;
  var want = pref || detect();
  if (want !== current) {
    location.replace(pathFor(want));
    return;
  }

  function boot() {
    var host = document.querySelector(".footer-bottom") || document.querySelector(".terms-end");
    if (!host || document.getElementById("langPick")) return;
    var label = document.createElement("label");
    label.className = "lang-pick";
    var cap = document.createElement("span");
    cap.textContent = current === "en" ? "Language" : current === "zh-Hans" ? "语言" : "語言";
    var sel = document.createElement("select");
    sel.id = "langPick";
    sel.setAttribute("aria-label", "Language");
    var opts = [["auto", current === "en" ? "Auto (browser)" : current === "zh-Hans" ? "自动（浏览器）" : "自動（瀏覽器）"],
                ["zh-Hant", "繁體中文"], ["zh-Hans", "简体中文"], ["en", "English"]];
    for (var i = 0; i < opts.length; i++) {
      var o = document.createElement("option");
      o.value = opts[i][0]; o.textContent = opts[i][1];
      sel.appendChild(o);
    }
    sel.value = pref || "auto";
    label.appendChild(cap); label.appendChild(sel); host.appendChild(label);
    sel.addEventListener("change", function () {
      var v = sel.value;
      try {
        if (v === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, v);
      } catch (e) {}
      if (v === "auto") { location.reload(); return; }
      if (v !== current) location.href = pathFor(v);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

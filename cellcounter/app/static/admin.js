// Admin console, served only through Home Assistant ingress to HA administrators.
// Lists Cell Counter accounts, shows their saved keyboard mapping and settings,
// resets passwords, signs users out and deletes accounts.
import { keyLabel } from "./core.js";

const root = document.getElementById("admin");
const state = { overview: null, detail: null, error: null };

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const when = (t) => (t ? new Date(t * 1000).toLocaleString() : "—");
const kb = (n) => (n ? `${(n / 1024).toFixed(1)} KB` : "—");

function toast(text) {
  const t = document.getElementById("toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 3500);
}

async function api(path, method = "GET", body) {
  const res = await fetch(path, {
    method,
    headers: method === "GET" ? {} : { "X-Requested-With": "cellcounter", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

async function load() {
  try {
    state.overview = await api("admin/api/overview");
    state.error = null;
    document.getElementById("who").textContent = `Signed in to Home Assistant as ${state.overview.admin}`;
  } catch (e) {
    state.error = e.message;
  }
  render();
}

async function open(id) {
  try {
    state.detail = await api(`admin/api/users/${id}`);
  } catch (e) {
    toast(e.message);
  }
  render();
}

async function resetPassword(u) {
  const pw = prompt(`New password for ${u.username} (at least 8 characters). Tell it to the user; they can change it after signing in.`);
  if (pw === null) return;
  if (pw.length < 8) { toast("The password must be at least 8 characters."); return; }
  if (prompt("Type the new password again") !== pw) { toast("The passwords did not match. Nothing changed."); return; }
  try {
    await api(`admin/api/users/${u.id}/password`, "POST", { password: pw });
    toast(`Password of ${u.username} changed; they were signed out everywhere.`);
    await load();
    if (state.detail) await open(u.id);
  } catch (e) { toast(e.message); }
}

async function signOut(u) {
  try {
    const r = await api(`admin/api/users/${u.id}/sessions`, "DELETE");
    toast(`${u.username} signed out on ${r.revoked} device${r.revoked === 1 ? "" : "s"}.`);
    await load();
    if (state.detail) await open(u.id);
  } catch (e) { toast(e.message); }
}

async function remove(u) {
  if (!confirm(`Delete the account "${u.username}" with its saved keyboard mapping and settings? This cannot be undone.`)) return;
  try {
    await api(`admin/api/users/${u.id}`, "DELETE");
    toast(`Account ${u.username} deleted.`);
    state.detail = null;
    await load();
  } catch (e) { toast(e.message); }
}

function profileView(p) {
  if (!p || typeof p !== "object") return null;
  const cells = Array.isArray(p.cells) ? p.cells : [];
  const ms = Array.isArray(p.milestones) ? p.milestones : [];
  return h("section", { class: "card" },
    h("h3", { text: String(p.name || "Unnamed profile") }),
    h("p", { class: "hint" },
      `Total limit: ${p.limit ?? "none"}`,
      p.warnBefore ? ` · warning ${p.warnBefore} before the end` : "",
      ` · undo: ${(Array.isArray(p.undoKeys) ? p.undoKeys : []).map(keyLabel).join(", ") || "—"}`,
      ms.length ? ` · milestones: ${ms.map((m) => `every ${m.every} (${m.sound})`).join(", ")}` : ""),
    h("div", { class: "scrollx" }, h("table", { class: "restable" },
      h("thead", {}, h("tr", {}, ["Cell type", "Short", "Key", "In total", "NRBC", "Own limit", "Tone"].map((t) => h("th", { text: t })))),
      h("tbody", {}, cells.map((c) => h("tr", {},
        h("td", { text: String(c.name ?? "") }), h("td", { text: String(c.abbr ?? "") }),
        h("td", {}, h("kbd", { text: keyLabel(c.key) })),
        h("td", { text: c.inTotal === false ? "no" : "yes" }), h("td", { text: c.nrbc ? "yes" : "" }),
        h("td", { text: c.limit ?? "" }), h("td", { text: c.tone === null || c.tone === undefined ? "auto" : String(c.tone + 1) })))))));
}

function detailView(d) {
  const data = d.data && typeof d.data === "object" ? d.data : null;
  const settings = data && data.settings && typeof data.settings === "object" ? data.settings : {};
  const profiles = data && Array.isArray(data.profiles) ? data.profiles : [];
  return h("div", { class: "stack gap" },
    h("div", { class: "editor-head" },
      h("h2", { text: `Account: ${d.username}` }),
      h("div", { class: "row" },
        h("button", { onclick: () => { state.detail = null; render(); }, text: "← All accounts" }),
        h("button", { onclick: () => resetPassword(d), text: "Reset password" }),
        h("button", { disabled: !d.sessions, onclick: () => signOut(d), text: "Sign out everywhere" }),
        h("button", { class: "danger", onclick: () => remove(d), text: "Delete account" }))),
    h("p", { class: "hint", text: `Created ${when(d.created)} · last sign-in ${when(d.lastLogin)} · settings saved ${when(d.dataUpdated)} · signed in on ${d.sessions} device(s) · ${kb(d.dataBytes)}` }),
    data ? null : h("p", { class: "empty", text: "This user has not saved any settings yet." }),
    profiles.map(profileView),
    data ? h("section", { class: "card" },
      h("h3", { text: "Settings" }),
      h("table", { class: "restable" }, h("tbody", {}, Object.entries(settings).map(([k, v]) => h("tr", {}, h("td", { text: k }), h("td", { text: typeof v === "object" ? JSON.stringify(v) : String(v) })))))) : null,
    data ? h("details", { class: "card" }, h("summary", { text: "Saved data as JSON" }), h("pre", { class: "rawjson", text: JSON.stringify(data, null, 2) })) : null);
}

function render() {
  if (state.error) {
    root.replaceChildren(h("div", { class: "card" }, h("h2", { text: "Cannot open the user list" }), h("p", { text: state.error }), h("button", { onclick: load, text: "Try again" })));
    return;
  }
  if (!state.overview) { root.replaceChildren(h("p", { class: "hint", text: "Loading…" })); return; }
  if (state.detail) { root.replaceChildren(detailView(state.detail)); return; }
  const o = state.overview.options;
  const users = state.overview.users;
  root.replaceChildren(h("div", { class: "stack gap" },
    h("section", { class: "card" },
      h("div", { class: "row wrap" },
        h("span", {}, "Counter for lab users: ", h("a", { href: o.publicUrl, target: "_blank", rel: "noopener noreferrer", text: o.publicUrl })),
        h("span", { class: "spacer" }),
        h("button", { onclick: load, text: "Refresh" })),
      h("p", { class: o.allowSignup && !o.codeRequired ? "editstatus bad" : "hint" },
        `New accounts: ${o.allowSignup ? (o.codeRequired ? "allowed with the lab code" : "allowed for anyone who can open the address — set a lab code") : "turned off"}`,
        ` · ${users.length} of ${o.maxUsers} accounts · sign-ins last ${o.sessionDays} days. Change these in Settings → Apps → Cell Counter → Configuration.`)),
    users.length
      ? h("div", { class: "scrollx card" }, h("table", { class: "restable wide" },
        h("thead", {}, h("tr", {}, ["Username", "Created", "Last sign-in", "Settings saved", "Profiles", "Devices", ""].map((t) => h("th", { text: t })))),
        h("tbody", {}, users.map((u) => h("tr", {},
          h("td", {}, h("button", { class: "linkish", onclick: () => open(u.id), text: u.username })),
          h("td", { text: when(u.created) }), h("td", { text: when(u.lastLogin) }), h("td", { text: when(u.dataUpdated) }),
          h("td", { class: "num", text: u.profiles }), h("td", { class: "num", text: u.sessions }),
          h("td", { class: "rowtools" },
            h("button", { onclick: () => open(u.id), text: "View" }),
            h("button", { onclick: () => resetPassword(u), text: "Reset password" }),
            h("button", { class: "icon danger", "aria-label": `Delete ${u.username}`, title: "Delete account", onclick: () => remove(u), text: "✕" })))))))
      : h("p", { class: "empty card", text: "No accounts yet. Lab users create them on the public page." })));
}

render();
load();

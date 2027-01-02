"use strict";
let toastTimer = null;
function showToast(message, isError) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = (isError ? "⚠ " : "✓ ") + message;
  el.classList.toggle("error", !!isError);
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add("show"));
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => { el.hidden = true; }, 260);
  }, isError ? 5000 : 3500);
}
/* ============ UI rendering ============ */
const RISK_LABEL = { safe: "安全", mid: "中", high: "高" };
function renderPresets() {
  const wrap = $("#presets");
  wrap.innerHTML = "";
  for (const p of PRESETS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "preset";
    b.dataset.preset = p.id;
    b.setAttribute("aria-pressed", state.preset === p.id ? "true" : "false");
    b.innerHTML = '<div class="t">' + esc(p.title) + '</div><div class="d">' + esc(p.desc) + "</div>";
    b.addEventListener("click", () => applyPreset(p.id));
    wrap.appendChild(b);
  }
}
function applyPreset(id) {
  state.preset = id;
  const p = PRESETS.find((x) => x.id === id);
  if (p && p.rules) state.selected = new Set(p.rules);
  const tweakPreset = { safe: "safe", feed: "focus", max: "max" }[id];
  if (tweakPreset) {
    state.tweakSelected = new Set(TWEAK_CATALOG.items
      .filter((i) => (i.presets || []).includes(tweakPreset)).map((i) => i.id));
    state.tweakSubSelected = new Set(allTweakSubIds());
    syncTweakCheckboxes();
    updateTweakPreview();
  }
  syncRuleCheckboxes();
  renderPresets();
  updateSizes();
}
function markCustom() {
  if (state.preset !== "custom") { state.preset = "custom"; renderPresets(); }
}
const LANG_OPTIONS = [
  ["ja", "日本語"], ["en", "英語"], ["zh-Hans", "簡体字"], ["zh-Hant", "繁体字"],
  ["ko", "韓国語"], ["es", "スペイン語"], ["pt", "ポルトガル語"],
];
function renderCategories() {
  const wrap = $("#categories");
  wrap.innerHTML = "";
  for (const cat of CATEGORIES) {
    const det = document.createElement("details");
    det.className = "cat";
    const sum = document.createElement("summary");
    sum.innerHTML = esc(cat.title) + '<span class="cat-total" data-cat-total="' + cat.id + '"></span><span class="chev">▾</span>';
    det.appendChild(sum);
    const body = document.createElement("div");
    body.className = "body";
    if (cat.id === "lang") {
      const div = document.createElement("div");
      div.innerHTML = '<p class="note" style="margin:4px 0 0">残す言語:</p>';
      const langs = document.createElement("div");
      langs.className = "langs";
      for (const [code, label] of LANG_OPTIONS) {
        const lab = document.createElement("label");
        const cb = document.createElement("input");
        cb.type = "checkbox"; cb.checked = state.keepLangs.has(code); cb.dataset.lang = code;
        cb.addEventListener("change", () => {
          if (cb.checked) state.keepLangs.add(code); else state.keepLangs.delete(code);
          updateSizes();
        });
        lab.appendChild(cb);
        lab.appendChild(document.createTextNode(label + " (" + code + ")"));
        langs.appendChild(lab);
      }
      div.appendChild(langs);
      body.appendChild(div);
    }
    for (const rule of cat.rules) {
      const lab = document.createElement("label");
      lab.className = "item";
      lab.dataset.ruleRow = rule.id;
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.rule = rule.id;
      cb.checked = state.selected.has(rule.id);
      cb.addEventListener("change", () => {
        if (cb.checked) state.selected.add(rule.id); else state.selected.delete(rule.id);
        markCustom();
        updateSizes();
      });
      const main = document.createElement("span");
      main.className = "main";
      main.innerHTML = '<span class="name">' + esc(rule.label) + '</span>' +
        '<span class="badge ' + rule.risk + '">' + RISK_LABEL[rule.risk] + "</span>" +
        '<span class="desc">' + esc(rule.desc) + "</span>";
      const size = document.createElement("span");
      size.className = "size";
      size.dataset.ruleSize = rule.id;
      size.innerHTML = '<span class="ref">' + esc(rule.ref) + "</span>";
      lab.appendChild(cb); lab.appendChild(main); lab.appendChild(size);
      body.appendChild(lab);
    }
    det.appendChild(body);
    wrap.appendChild(det);
  }
}
function syncRuleCheckboxes() {
  document.querySelectorAll("input[data-rule]").forEach((cb) => {
    cb.checked = state.selected.has(cb.dataset.rule);
  });
}
function updateSizes() {
  const loaded = state.entries.length > 0;
  // per-rule sizes + absent greying
  const stats = {};
  for (const rule of ALL_RULES) {
    const el = document.querySelector('[data-rule-size="' + rule.id + '"]');
    const row = document.querySelector('[data-rule-row="' + rule.id + '"]');
    const cb = document.querySelector('input[data-rule="' + rule.id + '"]');
    if (!loaded) {
      el.innerHTML = '<span class="ref">' + esc(rule.ref) + "</span>";
      row.classList.remove("absent"); cb.disabled = false;
      continue;
    }
    const s = ruleStats(rule);
    stats[rule.id] = s;
    if (s.count === 0) {
      el.innerHTML = "なし";
      row.classList.add("absent"); cb.disabled = true;
    } else {
      el.innerHTML = "-" + fmtMB(s.comp) + '<span class="ref">' + s.count + "件</span>";
      row.classList.remove("absent"); cb.disabled = false;
    }
  }
  for (const cat of CATEGORIES) {
    const el = document.querySelector('[data-cat-total="' + cat.id + '"]');
    if (!loaded) { el.textContent = ""; continue; }
    let total = 0;
    for (const r of cat.rules) if (state.selected.has(r.id) && stats[r.id]) total += stats[r.id].comp;
    el.textContent = total > 0 ? "選択中 -" + fmtMB(total) : "";
  }
  // custom patterns preview
  const patterns = customPatternRegexes();
  if (loaded && patterns.length) {
    let comp = 0, count = 0;
    for (const e of state.entries) {
      if (!isProtected(e) && patterns.some((re) => re.test(e.name))) { comp += e.compSize; count++; }
    }
    $("#customPreview").textContent = count + "件一致、約 " + fmtMB(comp) + " 削減";
    $("#customTotal").textContent = count ? "-" + fmtMB(comp) : "";
  } else {
    $("#customPreview").textContent = "";
    $("#customTotal").textContent = "";
  }
  // big-file individual deletions total
  if (loaded) {
    let comp = 0;
    for (const i of state.customDeleted) comp += state.entries[i].compSize;
    $("#bigTotal").textContent = state.customDeleted.size ? state.customDeleted.size + "件 -" + fmtMB(comp) : "";
  }
  // grand total (deduplicated)
  if (!loaded) {
    $("#sumText").textContent = "削減見込み —";
    $("#sumPct").textContent = "";
    $("#sumBar").style.width = "0%";
    $("#stickySum").textContent = "IPA未選択";
    return;
  }
  const deleted = computeDeleted();
  let saved = 0;
  for (const i of deleted) saved += state.entries[i].compSize;
  for (const r of ALL_RULES) if (r.transform && state.selected.has(r.id)) saved += ruleStats(r).comp;
  const orig = state.ipaFile.size;
  const injectSize = state.inject.reduce((a, x) => a + x.bytes.length, 0) +
    (state.tweakSelected.size ? TWEAK_DYLIB_SIZE + TWEAK_CORE_DYLIB_SIZE + tweakConfigBytes().length : 0);
  const est = Math.max(orig - saved + injectSize, 0);
  const pct = orig ? (saved / orig) * 100 : 0;
  $("#sumText").innerHTML = "<b>-" + fmtMB(saved) + "</b>（" + deleted.size + "件" +
    (injectSize ? "、注入 +" + fmtMB(injectSize) : "") + "）" + fmtMB(orig) + " → 約 " + fmtMB(est);
  $("#sumPct").textContent = "-" + pct.toFixed(1) + "%";
  $("#sumBar").style.width = Math.min(pct, 100) + "%";
  $("#stickySum").innerHTML = fmtMB(orig) + " → <b>約 " + fmtMB(est) + "</b>（-" + pct.toFixed(1) + "%）";
}
function renderKeepList() {
  const ul = $("#keepList");
  ul.innerHTML = "";
  for (const g of KEEP_GROUPS) {
    let comp = 0, count = 0;
    for (const e of state.entries) if (g.test(e.name)) { comp += e.compSize; count++; }
    if (!count) continue;
    const li = document.createElement("li");
    li.innerHTML = "<span>" + esc(g.label) + '</span><span class="sz">' + fmtMB(comp) + "</span>";
    ul.appendChild(li);
  }
}
function renderBigFiles() {
  const wrap = $("#bigFiles");
  wrap.innerHTML = "";
  const top = [...state.entries].sort((a, b) => b.compSize - a.compSize).slice(0, 40);
  for (const e of top) {
    const lab = document.createElement("label");
    lab.className = "item" + (isProtected(e) ? " absent" : "");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = state.customDeleted.has(e.index);
    cb.disabled = isProtected(e);
    cb.addEventListener("change", () => {
      if (cb.checked) { state.customDeleted.add(e.index); state.customDeletedNames.add(e.name); }
      else { state.customDeleted.delete(e.index); state.customDeletedNames.delete(e.name); }
      markCustom();
      updateSizes();
    });
    const main = document.createElement("span");
    main.className = "main";
    main.innerHTML = '<span class="name">' + esc(e.name) + "</span>" +
      (isProtected(e) ? '<span class="badge keep">保護</span>' : "");
    const size = document.createElement("span");
    size.className = "size";
    size.textContent = fmtMB(e.compSize);
    lab.appendChild(cb); lab.appendChild(main); lab.appendChild(size);
    wrap.appendChild(lab);
  }
}
function renderInjectList() {
  const ul = $("#injectList");
  ul.innerHTML = "";
  state.inject.forEach((item, i) => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="nm">' + esc(item.name) + ' <span class="sub">（' + esc(item.source) + '）</span></span>' +
      '<span class="sz">' + fmtMB(item.bytes.length) + "</span>";
    const rm = document.createElement("button");
    rm.type = "button"; rm.className = "rm"; rm.textContent = "外す";
    rm.addEventListener("click", () => { state.inject.splice(i, 1); renderInjectList(); updateSizes(); });
    li.appendChild(rm);
    ul.appendChild(li);
  });
}
function showWarn(el, msg) {
  if (msg) { el.textContent = msg; el.classList.add("show"); }
  else { el.textContent = ""; el.classList.remove("show"); }
}
/* ============ loading IPA ============ */
async function loadIpa(file) {
  showWarn($("#ipaError"), "");
  clearExportResult();
  const entries = await parseZip(file);
  const infoCandidates = entries.filter((e) => /^Payload\/[^\/]+\.app\/Info\.plist$/.test(e.name));
  if (!infoCandidates.length) throw new Error("Payload/*.app/Info.plist が見つかりません。IPAファイルか確認してください。");
  const infoEntry = infoCandidates[0];
  const appPath = infoEntry.name.slice(0, infoEntry.name.length - "Info.plist".length);
  let infoObj = null;
  try { infoObj = parsePlist(await extractEntry(file, infoEntry)); }
  catch (e) { infoObj = null; }
  const execName = infoObj && typeof infoObj.CFBundleExecutable === "string" ? infoObj.CFBundleExecutable : "";
  const execEntry = execName ? entries.find((e) => e.name === appPath + execName) || null : null;
  state.ipaFile = file;
  state.entries = entries;
  state.appPath = appPath;
  state.infoEntry = infoEntry;
  state.infoObj = infoObj;
  state.execName = execName;
  state.execEntry = execEntry;
  // Restore individually deleted big files by name (autosave).
  state.customDeleted = new Set(entries
    .filter((e) => state.customDeletedNames.has(e.name) &&
      !(infoEntry && e.index === infoEntry.index) &&
      !(execEntry && e.index === execEntry.index) &&
      !e.name.includes("TikTokCore.framework/"))
    .map((e) => e.index));
  const name = infoObj ? (infoObj.CFBundleDisplayName || infoObj.CFBundleName || appPath) : appPath;
  $("#infoName").textContent = String(name);
  $("#infoBundle").textContent = infoObj && infoObj.CFBundleIdentifier ? String(infoObj.CFBundleIdentifier) : "（読めませんでした）";
  $("#infoVersion").textContent = infoObj
    ? String(infoObj.CFBundleShortVersionString || "?") + " (" + String(infoObj.CFBundleVersion || "?") + ")"
    : "（読めませんでした）";
  $("#infoMinOS").textContent = infoObj && infoObj.MinimumOSVersion ? "iOS " + infoObj.MinimumOSVersion : "-";
  $("#infoSize").textContent = fmtMB(file.size) + "（" + file.name + "）";
  $("#infoEntries").textContent = entries.length.toLocaleString() + " 件";
  $("#appInfo").hidden = false;
  $("#exportBtn").disabled = false;
  $("#exportBtn2").disabled = false;
  renderKeepList();
  renderBigFiles();
  updateSizes();
}
async function addInjectFiles(files) {
  const warnings = [];
  for (const file of files) {
    try {
      if (/\.dylib$/i.test(file.name)) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        state.inject.push({ name: file.name.split("/").pop(), bytes, source: "dylib直接" });
      } else if (/\.deb$/i.test(file.name)) {
        const { dylibs, otherCount } = await extractDebDylibs(file);
        if (!dylibs.length) warnings.push(file.name + ": dylibが含まれていませんでした。");
        for (const d of dylibs) {
          state.inject.push({ name: d.name.split("/").pop(), bytes: d.data, source: file.name });
        }
        if (otherCount) warnings.push(file.name + ": dylib以外 " + otherCount + "件は同梱しません。");
      } else {
        warnings.push(file.name + ": .deb / .dylib ではありません。");
      }
    } catch (e) {
      warnings.push(file.name + ": " + e.message);
    }
  }
  showWarn($("#injectWarn"), warnings.join("\n"));
  if (state.inject.length) $("#appInfoEdit").open = false;
  renderInjectList();
  updateSizes();
}
function setupDrop(dropEl, inputEl, handler) {
  dropEl.addEventListener("dragover", (ev) => { ev.preventDefault(); dropEl.classList.add("over"); });
  dropEl.addEventListener("dragleave", () => dropEl.classList.remove("over"));
  dropEl.addEventListener("drop", (ev) => {
    ev.preventDefault(); dropEl.classList.remove("over");
    const files = Array.from(ev.dataTransfer.files || []);
    if (files.length) handler(files);
  });
  inputEl.addEventListener("change", () => {
    const files = Array.from(inputEl.files || []);
    inputEl.value = "";
    if (files.length) handler(files);
  });
}



const DANGER_LABEL = { low: "低", medium: "中", high: "高" };
const DANGER_CLASS = { low: "safe", medium: "mid", high: "high" };
/* ============ tweak sub-switches (individual toggles) ============ */
function allTweakSubIds() {
  const ids = [];
  for (const item of TWEAK_CATALOG.items)
    for (const sub of item.subItems || []) ids.push(sub.id);
  return ids;
}
function tweakSubEnabled(subId) {
  if (!state.tweakSubSelected) state.tweakSubSelected = new Set(allTweakSubIds());
  return state.tweakSubSelected.has(subId);
}
function updateSubDropdownLabel(item) {
  const el = document.querySelector('[data-sub-toggle="' + item.id + '"] .sub-dd-label');
  if (!el) return;
  const subs = item.subItems || [];
  const on = subs.filter((sub) => tweakSubEnabled(sub.id)).length;
  el.textContent = "個別設定（" + on + "/" + subs.length + " ON）";
}
function buildSubDropdown(item) {
  const wrap = document.createElement("div");
  wrap.className = "sub-dd";
  wrap.dataset.subWrap = item.id;
  wrap.hidden = !state.tweakSelected.has(item.id);
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "sub-dd-toggle";
  toggle.dataset.subToggle = item.id;
  toggle.setAttribute("aria-expanded", "false");
  toggle.innerHTML = '<span class="sub-dd-label"></span><span class="chev">▾</span>';
  const panel = document.createElement("div");
  panel.className = "sub-dd-panel";
  panel.hidden = true;
  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
    wrap.classList.toggle("open", !panel.hidden);
  });
  const actions = document.createElement("div");
  actions.className = "sub-dd-actions";
  for (const [label, on] of [["全選択", true], ["全選択解除", false]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn ghost sub-dd-btn";
    b.textContent = label;
    b.addEventListener("click", () => {
      if (!state.tweakSubSelected) state.tweakSubSelected = new Set(allTweakSubIds());
      for (const sub of item.subItems || []) {
        if (on) state.tweakSubSelected.add(sub.id);
        else state.tweakSubSelected.delete(sub.id);
      }
      syncTweakCheckboxes();
      markCustom();
      updateTweakPreview();
      updateSizes();
    });
    actions.appendChild(b);
  }
  panel.appendChild(actions);
  for (const sub of item.subItems || []) {
    const lab = document.createElement("label");
    lab.className = "sub-item";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.dataset.tweakSub = sub.id;
    cb.checked = tweakSubEnabled(sub.id);
    cb.addEventListener("change", () => {
      if (!state.tweakSubSelected) state.tweakSubSelected = new Set(allTweakSubIds());
      if (cb.checked) state.tweakSubSelected.add(sub.id);
      else state.tweakSubSelected.delete(sub.id);
      updateSubDropdownLabel(item);
      markCustom();
      updateTweakPreview();
      updateSizes();
    });
    const main = document.createElement("span");
    main.className = "main";
    main.innerHTML = '<span class="name">' + esc(sub.name) + "</span>" +
      '<span class="desc">' + esc(sub.selector || "") + "</span>";
    lab.appendChild(cb); lab.appendChild(main);
    panel.appendChild(lab);
  }
  wrap.appendChild(toggle);
  wrap.appendChild(panel);
  return wrap;
}
function renderTweakCatalog() {
  const wrap = $("#tweakCategories");
  wrap.innerHTML = "";
  for (const cat of TWEAK_CATALOG.categories) {
    const items = TWEAK_CATALOG.items.filter((i) => i.cat === cat.id);
    const det = document.createElement("details");
    det.className = "cat";
    const sum = document.createElement("summary");
    sum.innerHTML = esc(cat.name.replace("（未確認候補）", "")) + '<span class="cat-total" data-tweak-cat-total="' + cat.id + '"></span><span class="chev">▾</span>';
    det.appendChild(sum);
    const body = document.createElement("div");
    body.className = "body";
    for (const item of items) {
      const lab = document.createElement("label");
      lab.className = "item";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.tweak = item.id;
      cb.checked = state.tweakSelected.has(item.id);
      const subWrap = (item.subItems && item.subItems.length) ? buildSubDropdown(item) : null;
      cb.addEventListener("change", () => {
        if (cb.checked) state.tweakSelected.add(item.id); else state.tweakSelected.delete(item.id);
        if (subWrap) subWrap.hidden = !cb.checked;
        markCustom();
        updateTweakPreview();
        updateSizes();
      });
      const main = document.createElement("span");
      main.className = "main";
      main.innerHTML = '<span class="name">' + esc(item.name) + "</span>" +
        '<span class="badge ' + (DANGER_CLASS[item.danger] || "mid") + '">' + (DANGER_LABEL[item.danger] || item.danger) + "</span>" +
        (item.unverified ? '<span class="badge unverified">未確認</span>' : "") +
        '<span class="desc">' + esc(item.desc || "") + "</span>";
      lab.appendChild(cb); lab.appendChild(main);
      body.appendChild(lab);
      if (subWrap) { body.appendChild(subWrap); updateSubDropdownLabel(item); }
    }
    det.appendChild(body);
    wrap.appendChild(det);
  }
  const nb = TWEAK_CATALOG.neverBlock || { hosts: [], paths: [] };
  const ul = $("#neverBlockList");
  ul.innerHTML = "";
  for (const h of nb.hosts || []) {
    const li = document.createElement("li");
    li.innerHTML = "<span><code>" + esc(h) + '</code></span><span class="sz">ホスト</span>';
    ul.appendChild(li);
  }
  for (const p of nb.paths || []) {
    const li = document.createElement("li");
    li.innerHTML = "<span><code>" + esc(p) + '</code></span><span class="sz">パス</span>';
    ul.appendChild(li);
  }
}
function syncTweakCheckboxes() {
  document.querySelectorAll("input[data-tweak]").forEach((cb) => {
    cb.checked = state.tweakSelected.has(cb.dataset.tweak);
  });
  document.querySelectorAll("input[data-tweak-sub]").forEach((cb) => {
    cb.checked = tweakSubEnabled(cb.dataset.tweakSub);
  });
  document.querySelectorAll("[data-sub-wrap]").forEach((wrap) => {
    wrap.hidden = !state.tweakSelected.has(wrap.dataset.subWrap);
  });
  for (const item of TWEAK_CATALOG.items)
    if (item.subItems && item.subItems.length) updateSubDropdownLabel(item);
}
function buildTweakConfig() {
  const cfg = { version: 1, tikpatchVersion: siteVersion(), log: true, items: [], blockHosts: [], blockHostContains: [],
    blockPaths: [], blockHostPaths: [], noop: [] };
  const seen = { blockHosts: new Set(), blockHostContains: new Set(), blockPaths: new Set(),
    blockHostPaths: new Set(), noop: new Set() };
  for (const item of TWEAK_CATALOG.items) {
    if (!state.tweakSelected.has(item.id)) continue;
    cfg.items.push(item.id);
    for (const sub of item.subItems || [])
      if (tweakSubEnabled(sub.id)) cfg.items.push(sub.id);
    for (const field of ["blockHosts", "blockHostContains", "blockPaths"]) {
      for (const v of item[field] || []) {
        if (!seen[field].has(v)) { seen[field].add(v); cfg[field].push(v); }
      }
    }
    for (const v of item.blockHostPaths || []) {
      const key = JSON.stringify(v);
      if (!seen.blockHostPaths.has(key)) { seen.blockHostPaths.add(key); cfg.blockHostPaths.push(v); }
    }
    for (const v of item.noop || []) {
      const key = JSON.stringify(v);
      if (!seen.noop.has(key)) { seen.noop.add(key); cfg.noop.push(v); }
    }
  }
  return cfg;
}
function tweakConfigBytes() {
  return new TextEncoder().encode(JSON.stringify(buildTweakConfig(), null, 2) + "\n");
}
function updateTweakPreview() {
  const n = state.tweakSelected.size;
  $("#tweakSummary").textContent = "選択 " + n + "件";
  for (const cat of TWEAK_CATALOG.categories) {
    const el = document.querySelector('[data-tweak-cat-total="' + cat.id + '"]');
    if (!el) continue;
    const items = TWEAK_CATALOG.items.filter((i) => i.cat === cat.id);
    const sel = items.filter((i) => state.tweakSelected.has(i.id)).length;
    el.textContent = sel + "/" + items.length;
  }
}
/* ============ ZIP writing (raw copy for unchanged entries) ============ */
const textEnc = new TextEncoder();
function dosDateTime(d) {
  const year = Math.max(d.getFullYear(), 1980);
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}
function zip64Extra(fields) {
  // fields: array of [value] in spec order, only for those set to 0xFFFFFFFF
  const buf = new Uint8Array(4 + fields.length * 8);
  const dv = new DataView(buf.buffer);
  dv.setUint16(0, 0x0001, true);
  dv.setUint16(2, fields.length * 8, true);
  fields.forEach((v, i) => dv.setBigUint64(4 + i * 8, BigInt(v), true));
  return buf;
}
function localHeader(o) {
  const nameBytes = textEnc.encode(o.name);
  const need64 = o.compSize >= 0xFFFFFFFF || o.uncompSize >= 0xFFFFFFFF;
  const extraFields = [];
  if (o.uncompSize >= 0xFFFFFFFF) extraFields.push(o.uncompSize);
  if (o.compSize >= 0xFFFFFFFF) extraFields.push(o.compSize);
  const extra = need64 ? zip64Extra(extraFields) : new Uint8Array(0);
  const buf = new Uint8Array(30 + nameBytes.length + extra.length);
  const dv = new DataView(buf.buffer);
  dv.setUint32(0, 0x04034b50, true);
  dv.setUint16(4, need64 ? 45 : o.versionNeeded, true);
  dv.setUint16(6, o.flags, true);
  dv.setUint16(8, o.method, true);
  dv.setUint16(10, o.modTime, true);
  dv.setUint16(12, o.modDate, true);
  dv.setUint32(14, o.crc, true);
  dv.setUint32(18, o.compSize >= 0xFFFFFFFF ? 0xFFFFFFFF : o.compSize, true);
  dv.setUint32(22, o.uncompSize >= 0xFFFFFFFF ? 0xFFFFFFFF : o.uncompSize, true);
  dv.setUint16(26, nameBytes.length, true);
  dv.setUint16(28, extra.length, true);
  buf.set(nameBytes, 30);
  buf.set(extra, 30 + nameBytes.length);
  return buf;
}
function centralHeader(o) {
  const nameBytes = textEnc.encode(o.name);
  const fields = [];
  if (o.uncompSize >= 0xFFFFFFFF) fields.push(o.uncompSize);
  if (o.compSize >= 0xFFFFFFFF) fields.push(o.compSize);
  if (o.offset >= 0xFFFFFFFF) fields.push(o.offset);
  const extra = fields.length ? zip64Extra(fields) : new Uint8Array(0);
  const buf = new Uint8Array(46 + nameBytes.length + extra.length);
  const dv = new DataView(buf.buffer);
  dv.setUint32(0, 0x02014b50, true);
  dv.setUint16(4, o.versionMadeBy, true);
  dv.setUint16(6, fields.length ? 45 : o.versionNeeded, true);
  dv.setUint16(8, o.flags, true);
  dv.setUint16(10, o.method, true);
  dv.setUint16(12, o.modTime, true);
  dv.setUint16(14, o.modDate, true);
  dv.setUint32(16, o.crc, true);
  dv.setUint32(20, o.compSize >= 0xFFFFFFFF ? 0xFFFFFFFF : o.compSize, true);
  dv.setUint32(24, o.uncompSize >= 0xFFFFFFFF ? 0xFFFFFFFF : o.uncompSize, true);
  dv.setUint16(28, nameBytes.length, true);
  dv.setUint16(30, extra.length, true);
  dv.setUint16(32, 0, true); // comment
  dv.setUint16(34, 0, true); // disk
  dv.setUint16(36, 0, true); // internal attrs
  dv.setUint32(38, o.extAttrs, true);
  dv.setUint32(42, o.offset >= 0xFFFFFFFF ? 0xFFFFFFFF : o.offset, true);
  buf.set(nameBytes, 46);
  buf.set(extra, 46 + nameBytes.length);
  return buf;
}
function endRecords(count, cdSize, cdOffset) {
  const need64 = count >= 0xFFFF || cdSize >= 0xFFFFFFFF || cdOffset >= 0xFFFFFFFF;
  const parts = [];
  if (need64) {
    const z = new Uint8Array(56);
    const zv = new DataView(z.buffer);
    zv.setUint32(0, 0x06064b50, true);
    zv.setBigUint64(4, 44n, true);
    zv.setUint16(12, 45, true);
    zv.setUint16(14, 45, true);
    zv.setBigUint64(24, BigInt(count), true);
    zv.setBigUint64(32, BigInt(count), true);
    zv.setBigUint64(40, BigInt(cdSize), true);
    zv.setBigUint64(48, BigInt(cdOffset), true);
    parts.push(z);
    const loc = new Uint8Array(20);
    const lv = new DataView(loc.buffer);
    lv.setUint32(0, 0x07064b50, true);
    lv.setBigUint64(8, BigInt(cdOffset + cdSize), true);
    lv.setUint32(16, 1, true);
    parts.push(loc);
  }
  const e = new Uint8Array(22);
  const ev = new DataView(e.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, Math.min(count, 0xFFFF), true);
  ev.setUint16(10, Math.min(count, 0xFFFF), true);
  ev.setUint32(12, cdSize >= 0xFFFFFFFF ? 0xFFFFFFFF : cdSize, true);
  ev.setUint32(16, cdOffset >= 0xFFFFFFFF ? 0xFFFFFFFF : cdOffset, true);
  parts.push(e);
  return parts;
}
function clonePlist(v) {
  if (Array.isArray(v)) return v.map(clonePlist);
  if (v && typeof v === "object") {
    if (v.__data) return { __data: v.__data };
    if (v.__date !== undefined) return { __date: v.__date };
    const o = {};
    for (const k of Object.keys(v)) o[k] = clonePlist(v[k]);
    return o;
  }
  return v;
}
async function prepareDataEntry(name, bytes, extAttrs) {
  const now = dosDateTime(new Date());
  let method = 0, data = bytes;
  const deflated = await deflateRaw(bytes);
  if (deflated && deflated.length < bytes.length) { method = 8; data = deflated; }
  return {
    name, method, crc: crc32(bytes), compSize: data.length, uncompSize: bytes.length,
    flags: 0x0800, modTime: now.time, modDate: now.date,
    versionNeeded: method === 8 ? 20 : 10, versionMadeBy: (3 << 8) | 20,
    extAttrs: extAttrs != null ? extAttrs : (0o100644 << 16),
    data,
  };
}
/* ============ export ============ */
function logLine(msg) {
  const el = $("#log");
  el.classList.add("show");
  el.textContent += msg + "\n";
  el.scrollTop = el.scrollHeight;
}
let exportedBlob = null, exportedName = "", exportedUrl = null;
let downloading = false, autoDownloadClick = false;
function clearExportResult() {
  // revokeはしない（新しい書き出し時に旧URLを破棄する）
  exportedBlob = null; exportedName = "";
  const el = $("#exportResult");
  if (el) el.hidden = true;
  const wrap = $("#downloadProgressWrap");
  if (wrap) wrap.hidden = true;
}
async function downloadWithProgress(ev) {
  if (autoDownloadClick || !exportedBlob) return;
  ev.preventDefault();
  if (downloading) return;
  downloading = true;
  const wrap = $("#downloadProgressWrap");
  const bar = $("#downloadProgress");
  const label = $("#downloadProgressLabel");
  const pct = $("#downloadProgressPct");
  const setDl = (value, text) => {
    bar.value = value;
    pct.textContent = value + "%";
    if (text) label.textContent = text;
  };
  wrap.hidden = false;
  setDl(0, "ダウンロード準備中…");
  try {
    if (typeof window.showSaveFilePicker === "function") {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: exportedName,
          types: [{ description: "IPA", accept: { "application/octet-stream": [".ipa"] } }],
        });
        const writable = await handle.createWritable();
        const total = exportedBlob.size;
        let done = 0;
        const CHUNK = 8 * 1024 * 1024;
        for (let offset = 0; offset < total; offset += CHUNK) {
          const part = exportedBlob.slice(offset, Math.min(total, offset + CHUNK));
          await writable.write(part);
          done += part.size;
          setDl(Math.min(99, Math.floor((done / total) * 100)), "保存中… " + fmtMB(done) + " / " + fmtMB(total));
        }
        await writable.close();
        setDl(100, "保存完了");
        $("#exportResultNote").textContent = "保存が完了しました。";
        showToast("保存が完了しました");
        return;
      } catch (e) {
        if (e && e.name === "AbortError") { wrap.hidden = true; return; }
      }
    }
    const total = exportedBlob.size;
    let done = 0;
    const CHUNK = 8 * 1024 * 1024;
    for (let offset = 0; offset < total; offset += CHUNK) {
      const part = exportedBlob.slice(offset, Math.min(total, offset + CHUNK));
      await part.arrayBuffer();
      done += part.size;
      setDl(Math.min(99, Math.floor((done / total) * 100)),
        "ダウンロード準備中… " + fmtMB(done) + " / " + fmtMB(total));
      await new Promise((r) => setTimeout(r, 0));
    }
    setDl(100, "ダウンロード開始");
    autoDownloadClick = true;
    try { $("#downloadBtn").click(); } finally { autoDownloadClick = false; }
    $("#exportResultNote").textContent =
      "ダウンロードを開始しました。保存の進捗はブラウザ側で確認してください。";
    showToast("ダウンロードを開始しました");
  } catch (e) {
    setDl(0, "ダウンロードエラー");
    $("#exportResultNote").textContent = "ダウンロードに失敗しました。もう一度押してください。";
    showToast("ダウンロードに失敗しました", true);
  } finally {
    downloading = false;
  }
}
function showExportResult(blob, name) {
  clearExportResult();
  exportedBlob = blob; exportedName = name;
  const oldUrl = exportedUrl;
  exportedUrl = URL.createObjectURL(blob);
  if (oldUrl) URL.revokeObjectURL(oldUrl);
  $("#exportResultText").textContent = name + "（" + fmtMB(blob.size) + "）";
  const dl = $("#downloadBtn");
  dl.href = exportedUrl; dl.setAttribute("download", name);
  $("#shareBtn").disabled = false;
  $("#exportResultNote").textContent = "自動ダウンロード開始。始まらない場合は「ダウンロード」を押して。";
  $("#exportResult").hidden = false;
  $("#exportResult").scrollIntoView({ block: "nearest" });
  // 書き出し完了で自動ダウンロード（同一ページの a[download] をクリック）。
  // iOS Safariでも効くよう遅延なしで即時クリック。失敗してもボタンは残る。
  autoDownloadClick = true;
  try { dl.click(); } catch (e) { /* 手動ボタンで保存可 */ }
  autoDownloadClick = false;
}
let sharing = false;
async function shareExported() {
  if (!exportedBlob || sharing) return;
  sharing = true;
  const btn = $("#shareBtn");
  try {
    const file = (typeof File !== "undefined" && exportedBlob instanceof File && exportedBlob.name === exportedName)
      ? exportedBlob
      : new File([exportedBlob], exportedName, { type: "application/octet-stream" });
    if (navigator.share) {
      // canShareの事前確認はしない（.ipaを弾くことがある）。ユーザー操作の直後に呼ぶ
      const pr = navigator.share({ files: [file] });
      btn.disabled = true;
      try { await pr; return; }
      catch (e) {
        if (e && e.name === "AbortError") return;
        $("#exportResultNote").textContent = "共有失敗。「ダウンロード」を使用。";
      }
    }
    $("#downloadBtn").click();
  } finally {
    sharing = false;
    btn.disabled = false;
  }
}
function siteVersion() {
  const el = document.querySelector("#tikpatch-version");
  const m = el ? el.textContent.trim().match(/^v\d+(?:\.\d+)+$/) : null;
  return m ? m[0] : "";
}
function versionedOutName(raw) {
  let name = (raw || "").trim() || "TikPatch.ipa";
  if (!/\.ipa$/i.test(name)) name += ".ipa";
  const version = siteVersion();
  if (!version) return name;
  const ext = name.slice(-4);
  let base = name.slice(0, -4).trim() || "TikPatch";
  if (base.includes("_" + version) || base.includes("-" + version)) return base + ext;
  base = base.replace(/[_-]v\d+(?:\.\d+)+$/i, "") || "TikPatch";
  if (base === "TikTok-slim") base = "TikPatch";
  return base + "_" + version + ext;
}
async function doExport() {
  if (state.exporting || !state.ipaFile) return;
  const outName = versionedOutName($("#outName").value);
  clearExportResult();
  state.exporting = true;
  $("#exportBtn").disabled = true;
  $("#exportBtn2").disabled = true;
  const prog = $("#exportProgress");
  const progWrap = $("#exportProgressWrap");
  const progLabel = $("#exportProgressLabel");
  const progPct = $("#exportProgressPct");
  const setProg = (pct, label) => {
    prog.value = pct;
    progPct.textContent = pct + "%";
    if (label) progLabel.textContent = label;
  };
  progWrap.hidden = false;
  setProg(0, "準備中…");
  $("#log").textContent = "";
  try {
    logLine("書き出し開始: " + outName);
    const deleted = computeDeleted();
    const tweakOn = state.tweakSelected.size > 0;
    const tweakCfgBytes = tweakOn ? tweakConfigBytes() : null;
    if (tweakOn) {
      for (const e of state.entries) {
        // Replace any previously injected copy, including renamed
        // duplicates (TikTokLiteTweak-2.dylib etc.), with a single one.
        if (new RegExp("^" + state.appPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
              "Frameworks/TikTokLiteTweak(Core|Theme)?(-\\d+)?\\.(dylib|json)$", "i").test(e.name)) {
          deleted.add(e.index);
          logLine("既存の " + e.name.split("/").pop() + " を置き換えます。");
        }
      }
      logLine("tweak注入: " + state.tweakSelected.size + "件");
    }
    logLine("削除: " + deleted.size + "件");
    // --- Info.plist edits ---
    let modifiedInfo = null;
    const optName = $("#optName").value.trim();
    const optBundle = $("#optBundle").value.trim();
    const optVersion = $("#optVersion").value.trim();
    const optShare = $("#optFileShare").checked;
    if (optName || optBundle || optVersion || optShare) {
      if (!state.infoObj) {
        logLine("警告: Info.plistが読めないため編集をスキップ。");
      } else {
        const obj = clonePlist(state.infoObj);
        if (optName) { obj.CFBundleDisplayName = optName; obj.CFBundleName = optName; }
        if (optBundle) obj.CFBundleIdentifier = optBundle;
        if (optVersion) obj.CFBundleShortVersionString = optVersion;
        if (optShare) { obj.UIFileSharingEnabled = true; obj.LSSupportsOpeningDocumentsInPlace = true; }
        modifiedInfo = textEnc.encode(plistToXml(obj));
        logLine("Info.plistを書き換えます。");
      }
    }
    // --- injection list (+ optional ElleKit fetch) ---
    const inject = state.inject.map((x) => ({ name: x.name, bytes: x.bytes }));
    if ($("#ellekitOn").checked) {
      const url = $("#ellekitUrl").value.trim();
      if (inject.some((x) => /ellekit/i.test(x.name))) {
        logLine("ElleKitは既に追加済みのため、URL取得をスキップします。");
      } else if (!url) {
        logLine("警告: ElleKitのURLが空のため、取得をスキップします。");
      } else {
        try {
          logLine("ElleKitを取得中…");
          const resp = await fetch(url);
          if (!resp.ok) throw new Error("HTTP " + resp.status);
          const bytes = new Uint8Array(await resp.arrayBuffer());
          const base = (url.split("/").pop() || "ElleKit.dylib").split("?")[0];
          inject.push({ name: /\.dylib$/i.test(base) ? base : "ElleKit.dylib", bytes });
          logLine("ElleKit取得完了: " + fmtMB(bytes.length));
        } catch (e) {
          logLine("警告: ElleKitを取得できませんでした（" + e.message + "）。ElleKitなしで続けます。");
        }
      }
    }
    if (tweakOn) {
      // Embedded dylib wins: drop any manually added copy (incl. renamed
      // duplicates) so it is never injected twice.
      for (let i = inject.length - 1; i >= 0; i--) {
        if (/^tiktoklitetweak(core|theme)?(-\d+)?\.dylib$/i.test(inject[i].name)) {
          logLine("手動追加の " + inject[i].name + " は内蔵版に置き換えます。");
          inject.splice(i, 1);
        }
      }
      inject.push({ name: "TikTokLiteTweakCore.dylib",
        bytes: decodeTweakCoreDylib(),
        loadPath: "@rpath/TikTokLiteTweakCore.dylib" });
      inject.push({ name: "TikTokLiteTweak.dylib", bytes: decodeTweakDylib(),
        loadPath: "@rpath/TikTokLiteTweak.dylib" });
    }
    // Dedupe the injection list itself by name.
    {
      const seen = new Set();
      for (let i = inject.length - 1; i >= 0; i--) {
        const k = inject[i].name.toLowerCase();
        if (seen.has(k)) inject.splice(i, 1); else seen.add(k);
      }
    }
    // dedupe injected names against existing Frameworks entries and each other
    const usedNames = new Set(state.entries
      .filter((e) => !deleted.has(e.index))
      .map((e) => e.name.toLowerCase()));
    for (const item of inject) {
      let name = item.name, n = 2;
      while (usedNames.has((state.appPath + "Frameworks/" + name).toLowerCase())) {
        name = item.name.replace(/\.dylib$/i, "") + "-" + n + ".dylib";
        n++;
      }
      if (name !== item.name) logLine("名前が重なるため " + item.name + " → " + name + " に変更します。");
      item.name = name;
      usedNames.add((state.appPath + "Frameworks/" + name).toLowerCase());
    }
    // --- patch main executable ---
    let modifiedExec = null;
    if (inject.length) {
      if (!state.execEntry) {
        logLine("警告: 実行ファイル不明。dylibは同梱のみ。");
      } else {
        const orig = await extractEntry(state.ipaFile, state.execEntry);
        const paths = inject.map((x) => x.loadPath || ("@executable_path/Frameworks/" + x.name));
        const res = patchMachO(orig, paths);
        res.warnings.forEach((w) => logLine("警告: " + w));
        if (res.added > 0) {
          modifiedExec = res.buf;
          logLine("ロード命令 " + res.added + "件追加/整理。");
        } else if (!res.warnings.length) {
          logLine("ロード命令は既に存在するため変更なし。");
        }
      }
    }
    // --- optional: strip TikTokCore code signature (streaming) ---
    let strippedCore = null;
    if (state.selected.has("sign-corecodesig")) {
      const coreEntry = state.entries.find((e) =>
        e.name.includes("TikTokCore.framework/TikTokCore") && !deleted.has(e.index));
      if (coreEntry) {
        try {
          logLine("TikTokCoreの署名本体を除去中（時間がかかります）…");
          strippedCore = await stripMachOCodeSignature(state.ipaFile, coreEntry, logLine);
          logLine("署名除去完了: -" + fmtMB(strippedCore.saved) +
            "（圧縮後 " + fmtMB(coreEntry.compSize) + " → " + fmtMB(strippedCore.compSize) + "）");
        } catch (e) {
          logLine("警告: 署名除去に失敗したため通常コピーします: " + (e && e.message ? e.message : e));
          strippedCore = null;
        }
      }
    }
    // --- assemble output entry list ---
    const out = [];
    for (const e of state.entries) {
      if (deleted.has(e.index)) continue;
      if (modifiedInfo && state.infoEntry && e.index === state.infoEntry.index) {
        out.push(await prepareDataEntry(e.name, modifiedInfo, e.extAttrs));
      } else if (modifiedExec && state.execEntry && e.index === state.execEntry.index) {
        out.push(await prepareDataEntry(e.name, modifiedExec, e.extAttrs));
      } else if (strippedCore && e.name.includes("TikTokCore.framework/TikTokCore")) {
        out.push({
          name: e.name, method: 8, crc: strippedCore.crc,
          compSize: strippedCore.compSize, uncompSize: strippedCore.uncompSize,
          flags: 0x0800, modTime: e.modTime, modDate: e.modDate,
          versionNeeded: 20, versionMadeBy: e.versionMadeBy, extAttrs: e.extAttrs,
          data: strippedCore.blob,
        });
      } else {
        out.push({
          name: e.name, method: e.method, crc: e.crc,
          compSize: e.compSize, uncompSize: e.uncompSize,
          flags: e.flags & ~0x0008, modTime: e.modTime, modDate: e.modDate,
          versionNeeded: Math.max(e.versionNeeded, e.method === 8 ? 20 : 10),
          versionMadeBy: e.versionMadeBy, extAttrs: e.extAttrs,
          rawEntry: e,
        });
      }
    }
    for (const item of inject) {
      out.push(await prepareDataEntry(state.appPath + "Frameworks/" + item.name, item.bytes, 0o100755 << 16));
      logLine("同梱: Frameworks/" + item.name + "（" + fmtMB(item.bytes.length) + "）");
    }
    if (tweakOn) {
      out.push(await prepareDataEntry(state.appPath + "Frameworks/TikTokLiteTweak.json", tweakCfgBytes, 0o100644 << 16));
      logLine("同梱: Frameworks/TikTokLiteTweak.json（" + fmtMB(tweakCfgBytes.length) + "）");
    }
    // prefetch compressed-data offsets for raw entries (batched, headers only)
    const rawOut = out.filter((o) => o.rawEntry);
    for (let i = 0; i < rawOut.length; i += 64) {
      const batch = rawOut.slice(i, i + 64);
      await Promise.all(batch.map(async (o) => {
        o.dataStart = await entryDataStart(state.ipaFile, o.rawEntry);
      }));
    }
    const totalBytes = out.reduce((a, o) => a + 30 + textEnc.encode(o.name).length + o.compSize, 0);
    let written = 0, offset = 0;
    const parts = [];
    const write = async (chunk) => {
      const len = chunk.length != null ? chunk.length : chunk.size;
      parts.push(chunk);
      written += len;
      offset += len;
      if (totalBytes > 0) setProg(Math.min(99, Math.floor((written / totalBytes) * 100)), "書き出し中…");
    };
    let sinceYield = 0;
    for (const o of out) {
      if (++sinceYield >= 128) {
        sinceYield = 0;
        await new Promise((r) => setTimeout(r, 0));
      }
      o.offset = offset;
      await write(localHeader(o));
      if (o.rawEntry) {
        // copy the compressed bytes as-is: no decompression, no full-file buffer
        await write(state.ipaFile.slice(o.dataStart, o.dataStart + o.compSize));
      } else {
        await write(o.data);
      }
    }
    const cdOffset = offset;
    let cdSize = 0;
    for (const o of out) {
      const ch = centralHeader(o);
      cdSize += ch.length;
      await write(ch);
    }
    for (const rec of endRecords(out.length, cdSize, cdOffset)) await write(rec);
    setProg(100, "書き出し完了");
    const blob = new Blob(parts, { type: "application/octet-stream" });
    showExportResult(blob, outName);
    logLine("完了: " + fmtMB(offset) + "（元 " + fmtMB(state.ipaFile.size) + "）。未署名。");
    showToast("書き出しが完了しました");
  } catch (e) {
    setProg(0, "書き出しエラー");
    logLine("エラー: " + (e && e.message ? e.message : e));
    showToast("書き出しに失敗しました", true);
  } finally {
    state.exporting = false;
    $("#exportBtn").disabled = !state.ipaFile;
    $("#exportBtn2").disabled = !state.ipaFile;
  }
}


/* ============ settings autosave (v0.0.19) ============ */
// All patch choices are saved to localStorage on every change and
// restored on reload. Injected deb/dylib files themselves cannot be
// saved (file contents), everything else can.
const SETTINGS_KEY = "tikpatch-settings-v1";
let suppressSettingsSave = false;
function defaultSettings() {
  const feed = PRESETS.find((x) => x.id === "feed");
  return {
    preset: "feed",
    selected: [...feed.rules],
    keepLangs: ["ja", "en"],
    customPatterns: "",
    customDeletedNames: [],
    tweakSelected: TWEAK_CATALOG.items
      .filter((i) => (i.presets || []).includes("focus")).map((i) => i.id),
    tweakSubSelected: allTweakSubIds(),
    ellekitOn: false,
    ellekitUrl: "",
    optName: "", optBundle: "", optVersion: "", optFileShare: false,
    outName: "TikPatch.ipa",
  };
}
function collectSettings() {
  return {
    preset: state.preset,
    selected: [...state.selected],
    keepLangs: [...state.keepLangs],
    customPatterns: $("#customPatterns").value,
    customDeletedNames: [...state.customDeletedNames],
    tweakSelected: [...state.tweakSelected],
    tweakSubSelected: [...(state.tweakSubSelected || new Set(allTweakSubIds()))],
    ellekitOn: $("#ellekitOn").checked,
    ellekitUrl: $("#ellekitUrl").value,
    optName: $("#optName").value,
    optBundle: $("#optBundle").value,
    optVersion: $("#optVersion").value,
    optFileShare: $("#optFileShare").checked,
    outName: $("#outName").value,
  };
}
function saveSettings() {
  if (suppressSettingsSave) return;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(collectSettings())); }
  catch (e) { /* storage unavailable: patching still works */ }
}
function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj && typeof obj === "object" ? obj : null;
  } catch (e) { return null; }
}
function applySettings(raw) {
  const d = defaultSettings();
  const s = Object.assign({}, d, raw || {});
  const ruleIds = new Set(ALL_RULES.map((r) => r.id));
  const tweakIds = new Set(TWEAK_CATALOG.items.map((i) => i.id));
  const langCodes = new Set(LANG_OPTIONS.map(([c]) => c));
  state.preset = PRESETS.some((x) => x.id === s.preset) ? s.preset : d.preset;
  state.selected = new Set((Array.isArray(s.selected) ? s.selected : d.selected)
    .filter((id) => ruleIds.has(id)));
  state.keepLangs = new Set((Array.isArray(s.keepLangs) ? s.keepLangs : d.keepLangs)
    .filter((c) => langCodes.has(c)));
  state.customDeletedNames = new Set(Array.isArray(s.customDeletedNames)
    ? s.customDeletedNames.filter((n) => typeof n === "string") : []);
  // Re-derive big-file deletions for the currently loaded IPA.
  state.customDeleted = new Set(state.entries
    .filter((e) => state.customDeletedNames.has(e.name) && !isProtected(e))
    .map((e) => e.index));
  const rawTweakSelected = Array.isArray(s.tweakSelected) ? s.tweakSelected : d.tweakSelected;
  state.tweakSelected = new Set(rawTweakSelected.filter((id) => tweakIds.has(id)));
  const subIds = new Set(allTweakSubIds());
  state.tweakSubSelected = new Set((Array.isArray(s.tweakSubSelected)
    ? s.tweakSubSelected : d.tweakSubSelected).filter((id) => subIds.has(id)));
  // Migrate the old single render_downgrade item: both new items ON, all
  // individual switches ON (same behavior as before the split).
  if (rawTweakSelected.includes("render_downgrade")) {
    state.tweakSelected.add("render_always");
    state.tweakSelected.add("render_action");
    state.tweakSubSelected = new Set(allTweakSubIds());
  }
  $("#customPatterns").value = typeof s.customPatterns === "string" ? s.customPatterns : "";
  $("#ellekitOn").checked = !!s.ellekitOn;
  $("#ellekitUrl").value = typeof s.ellekitUrl === "string" ? s.ellekitUrl : "";
  $("#optName").value = typeof s.optName === "string" ? s.optName : "";
  $("#optBundle").value = typeof s.optBundle === "string" ? s.optBundle : "";
  $("#optVersion").value = typeof s.optVersion === "string" ? s.optVersion : "";
  $("#optFileShare").checked = !!s.optFileShare;
  $("#outName").value = typeof s.outName === "string" && s.outName && s.outName !== "TikTok-slim.ipa" ? s.outName : d.outName;
  renderPresets();
  renderCategories();
  syncRuleCheckboxes();
  syncTweakCheckboxes();
  if (state.entries.length) renderBigFiles();
  updateTweakPreview();
  updateSizes();
}
let settingsDialogMode = "export";
function openSettingsDialog(mode, text, note, status, statusKind) {
  settingsDialogMode = mode;
  const dialog = $("#settingsDialog");
  $("#settingsDialogTitle").textContent =
    mode === "export" ? "設定をエクスポート" : "設定をインポート";
  $("#settingsDialogNote").textContent = note;
  $("#settingsJsonText").value = text;
  $("#settingsJsonText").readOnly = mode === "export";
  const statusEl = $("#settingsDialogStatus");
  statusEl.textContent = status ? ((statusKind === "error" ? "⚠ " : "✓ ") + status) : "";
  statusEl.className = "note" + (statusKind ? " " + statusKind : "");
  $("#settingsDialogApply").hidden = mode === "export";
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  if (mode === "import") $("#settingsJsonText").focus();
}
function closeSettingsDialog() {
  const dialog = $("#settingsDialog");
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}
async function exportSettings() {
  const text = JSON.stringify(collectSettings(), null, 2);
  let status = "コピーできませんでした。下のJSONを手動でコピーしてください。";
  let statusKind = "error";
  try {
    await navigator.clipboard.writeText(text);
    status = "現在のパッチ設定をJSONでコピーしました。";
    statusKind = "ok";
  } catch (e) {}
  openSettingsDialog("export", text,
    "現在のパッチ設定すべてです。共有する場合はこのJSONを渡してください。",
    status, statusKind);
}
let tweakJsonPopupText = "";
function tweakJsonPopupStatus(message, kind) {
  const statusEl = $("#tweakJsonDialogStatus");
  statusEl.textContent = message ? ((kind === "error" ? "⚠ " : "✓ ") + message) : "";
  statusEl.className = "note" + (kind ? " " + kind : "");
}
function openTweakJsonPopup() {
  tweakJsonPopupText = JSON.stringify(buildTweakConfig(), null, 2) + "\n";
  const dialog = $("#tweakJsonDialog");
  $("#tweakJsonText").value = tweakJsonPopupText;
  tweakJsonPopupStatus("", "");
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
}
function downloadTweakJson() {
  const blob = new Blob([tweakJsonPopupText], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.setAttribute("download", "TikTokLiteTweak.json");
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  tweakJsonPopupStatus("TikTokLiteTweak.jsonをダウンロードしました。", "ok");
}
let tweakJsonSharing = false;
async function shareTweakJson() {
  if (!tweakJsonPopupText || tweakJsonSharing) return;
  if (!navigator.share) {
    tweakJsonPopupStatus("この環境では共有シートを使えません。「ダウンロード」を使用してください。", "error");
    return;
  }
  tweakJsonSharing = true;
  const btn = $("#tweakJsonShareBtn");
  btn.disabled = true;
  try {
    const file = new File([tweakJsonPopupText], "TikTokLiteTweak.json",
      { type: "application/json" });
    // canShareの事前確認はしない。ユーザー操作の直後に呼ぶ
    await navigator.share({ files: [file] });
    tweakJsonPopupStatus("共有シートを開きました。", "ok");
  } catch (e) {
    if (!(e && e.name === "AbortError"))
      tweakJsonPopupStatus("共有に失敗しました。「ダウンロード」を使用してください。", "error");
  } finally {
    tweakJsonSharing = false;
    btn.disabled = false;
  }
}
function closeTweakJsonPopup() {
  const dialog = $("#tweakJsonDialog");
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}
function importSettings() {
  openSettingsDialog("import", "",
    "共有された設定JSONを貼り付けて「適用する」を押してください。", "");
}
function applyImportedSettings() {
  const status = $("#settingsDialogStatus");
  let parsed;
  try {
    parsed = JSON.parse($("#settingsJsonText").value);
  } catch (e) {
    status.textContent = "⚠ JSONとして読み取れません。設定は変更していません。";
    status.className = "note error";
    return;
  }
  const known = ["preset", "selected", "keepLangs", "customPatterns",
    "customDeletedNames", "tweakSelected", "tweakSubSelected", "ellekitOn",
    "ellekitUrl", "optName", "optBundle", "optVersion", "optFileShare",
    "outName"];
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
      !known.some((key) => Object.prototype.hasOwnProperty.call(parsed, key))) {
    status.textContent = "⚠ パッチ設定のJSONではありません。設定は変更していません。";
    status.className = "note error";
    return;
  }
  applySettings(parsed);
  saveSettings();
  closeSettingsDialog();
  showToast("設定をインポートしました");
}
function resetSettings() {
  suppressSettingsSave = true;
  try { localStorage.removeItem(SETTINGS_KEY); } catch (e) {}
  applySettings(defaultSettings());
  // Keep suppression until this click finishes bubbling, so the
  // document-level autosave does not immediately re-save.
  setTimeout(() => { suppressSettingsSave = false; }, 0);
  showToast("初期値に戻しました");
}

/* ============ init ============ */
(function init() {
  renderTweakCatalog();
  // Restore autosaved settings, or start from the initial defaults.
  applySettings(loadSettings() || defaultSettings());
  // Autosave on any change: element handlers run first (bubbling),
  // so state is already updated when these fire.
  document.addEventListener("change", saveSettings);
  document.addEventListener("input", saveSettings);
  document.addEventListener("click", saveSettings);
  $("#resetSettingsBtn").addEventListener("click", () => {
    const d = $("#resetConfirmDialog");
    if (d && typeof d.showModal === "function") d.showModal();
    else resetSettings();
  });
  $("#resetConfirmNo").addEventListener("click", () =>
    $("#resetConfirmDialog").close());
  $("#resetConfirmYes").addEventListener("click", () => {
    $("#resetConfirmDialog").close();
    resetSettings();
  });
  $("#exportSettingsBtn").addEventListener("click", exportSettings);
  $("#importSettingsBtn").addEventListener("click", importSettings);
  $("#settingsDialogClose").addEventListener("click", closeSettingsDialog);
  $("#settingsDialogApply").addEventListener("click", applyImportedSettings);
  setupDrop($("#ipaDrop"), $("#ipaInput"), async (files) => {
    try { await loadIpa(files[0]); }
    catch (e) { showWarn($("#ipaError"), "読み込み失敗: " + e.message); }
  });
  setupDrop($("#debDrop"), $("#debInput"), (files) => { addInjectFiles(files); });
  $("#customPatterns").addEventListener("input", () => { markCustom(); updateSizes(); });
  $("#tweakJsonPopupBtn").addEventListener("click", openTweakJsonPopup);
  $("#tweakJsonDownloadBtn").addEventListener("click", downloadTweakJson);
  $("#tweakJsonShareBtn").addEventListener("click", shareTweakJson);
  $("#tweakJsonDialogClose").addEventListener("click", closeTweakJsonPopup);
  $("#shareBtn").addEventListener("click", shareExported);
  $("#downloadBtn").addEventListener("click", downloadWithProgress);
  $("#toast").addEventListener("click", () => {
    const el = $("#toast");
    el.classList.remove("show");
    setTimeout(() => { el.hidden = true; }, 260);
  });
  $("#exportBtn").addEventListener("click", doExport);
  $("#exportBtn2").addEventListener("click", doExport);
})();

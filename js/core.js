"use strict";
/* ============ utilities ============ */
const $ = (s) => document.querySelector(s);
const fmtMB = (bytes) => {
  if (bytes == null || isNaN(bytes)) return "-";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / 1048576).toFixed(1) + " MB";
  return (bytes / 1073741824).toFixed(2) + " GB";
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* 保存まわり: 同じページ内の <a href=blobURL download=ファイル名> をそのまま押させる。
   blob URLを別タブから参照するとiOS SafariでWebKitBlobResourceエラー1になるため、
   保存用タブは開かない・クリックをinterceptしない・target=_blankにしない。 */
/* CRC32 */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function crc32Update(c, bytes) {
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return c;
}

/* inflate / deflate via Compression Streams */
async function streamTransform(bytes, stream) {
  const resp = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await resp.arrayBuffer());
}
async function inflateRaw(bytes) {
  if (typeof DecompressionStream === "undefined") throw new Error("このブラウザは展開（DecompressionStream）に対応していません");
  return streamTransform(bytes, new DecompressionStream("deflate-raw"));
}
async function deflateRaw(bytes) {
  if (typeof CompressionStream === "undefined") return null;
  try { return await streamTransform(bytes, new CompressionStream("deflate-raw")); }
  catch (e) { return null; }
}
async function gunzip(bytes) {
  if (typeof DecompressionStream === "undefined") throw new Error("このブラウザはgzip展開に対応していません");
  return streamTransform(bytes, new DecompressionStream("gzip"));
}

/* ============ ZIP reading (central directory only) ============ */
async function readSlice(file, start, len) {
  return new Uint8Array(await file.slice(start, start + len).arrayBuffer());
}
async function parseZip(file) {
  if (file.size < 22) throw new Error("ファイルが小さすぎます。IPA（ZIP）ではありません。");
  const tailLen = Math.min(file.size, 22 + 65535 + 20 + 56);
  const tail = await readSlice(file, file.size - tailLen, tailLen);
  const tv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (tv.getUint32(i, true) === 0x06054b50) {
      const commentLen = tv.getUint16(i + 20, true);
      if (i + 22 + commentLen === tail.length) { eocd = i; break; }
    }
  }
  if (eocd < 0) throw new Error("ZIPの終端（EOCD）が見つかりません。IPAファイルか確認してください。");
  let count = tv.getUint16(eocd + 10, true);
  let cdSize = tv.getUint32(eocd + 12, true);
  let cdOffset = tv.getUint32(eocd + 16, true);
  if (count === 0xFFFF || cdSize === 0xFFFFFFFF || cdOffset === 0xFFFFFFFF) {
    // ZIP64 locator sits right before EOCD
    const loc = eocd - 20;
    if (loc < 0 || tv.getUint32(loc, true) !== 0x07064b50) throw new Error("ZIP64ロケータが見つかりません。");
    const z64off = Number(tv.getBigUint64(loc + 8, true));
    const z64 = await readSlice(file, z64off, 56);
    const zv = new DataView(z64.buffer, z64.byteOffset, z64.byteLength);
    if (zv.getUint32(0, true) !== 0x06064b50) throw new Error("ZIP64終端が不正です。");
    count = Number(zv.getBigUint64(32, true));
    cdSize = Number(zv.getBigUint64(40, true));
    cdOffset = Number(zv.getBigUint64(48, true));
  }
  const cd = await readSlice(file, cdOffset, cdSize);
  const cv = new DataView(cd.buffer, cd.byteOffset, cd.byteLength);
  const dec = new TextDecoder("utf-8");
  const entries = [];
  let p = 0;
  for (let n = 0; n < count && p + 46 <= cd.length; n++) {
    if (cv.getUint32(p, true) !== 0x02014b50) throw new Error("中央ディレクトリが壊れています（" + n + "件目）。");
    const e = {
      versionMadeBy: cv.getUint16(p + 4, true),
      versionNeeded: cv.getUint16(p + 6, true),
      flags: cv.getUint16(p + 8, true),
      method: cv.getUint16(p + 10, true),
      modTime: cv.getUint16(p + 12, true),
      modDate: cv.getUint16(p + 14, true),
      crc: cv.getUint32(p + 16, true),
      compSize: cv.getUint32(p + 20, true),
      uncompSize: cv.getUint32(p + 24, true),
      extAttrs: cv.getUint32(p + 38, true),
      localOffset: cv.getUint32(p + 42, true),
    };
    const nameLen = cv.getUint16(p + 28, true);
    const extraLen = cv.getUint16(p + 30, true);
    const commentLen = cv.getUint16(p + 32, true);
    e.name = dec.decode(cd.subarray(p + 46, p + 46 + nameLen));
    // ZIP64 extra
    let xp = p + 46 + nameLen;
    const xEnd = xp + extraLen;
    while (xp + 4 <= xEnd) {
      const tag = cv.getUint16(xp, true), sz = cv.getUint16(xp + 2, true);
      if (tag === 0x0001) {
        let q = xp + 4;
        if (e.uncompSize === 0xFFFFFFFF) { e.uncompSize = Number(cv.getBigUint64(q, true)); q += 8; }
        if (e.compSize === 0xFFFFFFFF) { e.compSize = Number(cv.getBigUint64(q, true)); q += 8; }
        if (e.localOffset === 0xFFFFFFFF) { e.localOffset = Number(cv.getBigUint64(q, true)); q += 8; }
      }
      xp += 4 + sz;
    }
    e.index = entries.length;
    entries.push(e);
    p += 46 + nameLen + extraLen + commentLen;
  }
  if (!entries.length) throw new Error("エントリが1件もありません。");
  return entries;
}
/* compressed-data start offset of an entry (reads only its local header) */
async function entryDataStart(file, e) {
  const h = await readSlice(file, e.localOffset, 30);
  const hv = new DataView(h.buffer, h.byteOffset, h.byteLength);
  if (hv.getUint32(0, true) !== 0x04034b50) throw new Error("ローカルヘッダが不正です: " + e.name);
  return e.localOffset + 30 + hv.getUint16(26, true) + hv.getUint16(28, true);
}
async function extractEntry(file, e) {
  if (e.flags & 0x1) throw new Error("暗号化されたエントリは扱えません: " + e.name);
  const start = await entryDataStart(file, e);
  const raw = await readSlice(file, start, e.compSize);
  if (e.method === 0) return raw;
  if (e.method === 8) return inflateRaw(raw);
  throw new Error("未対応の圧縮方式（method=" + e.method + "）: " + e.name);
}
/* ============ plist (binary + XML) ============ */
function parseBplist(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const trailer = bytes.length - 32;
  const offIntSize = bytes[trailer + 6], refSize = bytes[trailer + 7];
  const numObjects = Number(dv.getBigUint64(trailer + 8, false));
  const topObject = Number(dv.getBigUint64(trailer + 16, false));
  const offTableOff = Number(dv.getBigUint64(trailer + 24, false));
  const offsets = [];
  for (let i = 0; i < numObjects; i++) {
    let v = 0;
    for (let j = 0; j < offIntSize; j++) v = v * 256 + bytes[offTableOff + i * offIntSize + j];
    offsets.push(v);
  }
  const readRef = (pos) => { let v = 0; for (let j = 0; j < refSize; j++) v = v * 256 + bytes[pos + j]; return v; };
  const memo = new Array(numObjects);
  function parseObj(idx) {
    if (memo[idx] !== undefined) return memo[idx];
    let pos = offsets[idx];
    const marker = bytes[pos++];
    const type = marker >> 4;
    let len = marker & 0x0F;
    if (len === 0x0F) {
      const intMarker = bytes[pos++];
      const n = 1 << (intMarker & 0x0F);
      len = 0;
      for (let j = 0; j < n; j++) len = len * 256 + bytes[pos++];
    }
    let val;
    if (type === 0x0) {
      val = len === 9 ? true : len === 8 ? false : null;
    } else if (type === 0x1) {
      const n = 1 << len; let v = 0n;
      for (let j = 0; j < n; j++) v = (v << 8n) | BigInt(bytes[pos + j]);
      val = (n <= 6) ? Number(v) : v;
      if (typeof val === "bigint" && val <= BigInt(Number.MAX_SAFE_INTEGER) && val >= -BigInt(Number.MAX_SAFE_INTEGER)) val = Number(val);
    } else if (type === 0x2) {
      const n = 1 << len;
      val = n === 4 ? dv.getFloat32(pos, false) : dv.getFloat64(pos, false);
    } else if (type === 0x3) {
      val = { __date: dv.getFloat64(pos, false) };
    } else if (type === 0x4) {
      val = { __data: bytes.slice(pos, pos + len) };
    } else if (type === 0x5) {
      val = new TextDecoder("ascii").decode(bytes.subarray(pos, pos + len));
    } else if (type === 0x6) {
      const buf = new Uint8Array(len * 2);
      for (let j = 0; j < len * 2; j += 2) { buf[j] = bytes[pos + j + 1]; buf[j + 1] = bytes[pos + j]; }
      val = new TextDecoder("utf-16le").decode(buf);
    } else if (type === 0x8) {
      val = { __uid: len + 1 };
    } else if (type === 0xA || type === 0xC) {
      val = [];
      memo[idx] = val;
      for (let j = 0; j < len; j++) val.push(parseObj(readRef(pos + j * refSize)));
      return val;
    } else if (type === 0xD) {
      val = {};
      memo[idx] = val;
      for (let j = 0; j < len; j++) {
        const k = parseObj(readRef(pos + j * refSize));
        val[k] = parseObj(readRef(pos + (len + j) * refSize));
      }
      return val;
    } else {
      throw new Error("未対応のbplist型: 0x" + type.toString(16));
    }
    memo[idx] = val;
    return val;
  }
  return parseObj(topObject);
}
function parseXmlPlist(text) {
  const doc = new DOMParser().parseFromString(text, "text/xml");
  const root = doc.querySelector("plist");
  if (!root || !root.firstElementChild) throw new Error("XML plistが不正です");
  function conv(el) {
    const tag = el.tagName.toLowerCase();
    if (tag === "dict") {
      const o = {}; const kids = Array.from(el.children);
      for (let i = 0; i + 1 < kids.length; i += 2) o[kids[i].textContent] = conv(kids[i + 1]);
      return o;
    }
    if (tag === "array") return Array.from(el.children).map(conv);
    if (tag === "string" || tag === "key") return el.textContent;
    if (tag === "integer") return parseInt(el.textContent, 10);
    if (tag === "real") return parseFloat(el.textContent);
    if (tag === "true") return true;
    if (tag === "false") return false;
    if (tag === "data") {
      const bin = atob(el.textContent.replace(/\s+/g, ""));
      const b = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      return { __data: b };
    }
    if (tag === "date") return { __date: (Date.parse(el.textContent) - 978307200000) / 1000 };
    return el.textContent;
  }
  return conv(root.firstElementChild);
}
function parsePlist(bytes) {
  const head = new TextDecoder("ascii").decode(bytes.subarray(0, 8));
  if (head.startsWith("bplist00")) return parseBplist(bytes);
  return parseXmlPlist(new TextDecoder("utf-8").decode(bytes));
}
function plistToXml(obj) {
  const ind = (n) => "\t".repeat(n);
  function ser(v, depth) {
    if (v === null || v === undefined) return ind(depth) + "<string></string>";
    if (typeof v === "boolean") return ind(depth) + (v ? "<true/>" : "<false/>");
    if (typeof v === "bigint") return ind(depth) + "<integer>" + v.toString() + "</integer>";
    if (typeof v === "number") {
      return ind(depth) + (Number.isInteger(v) ? "<integer>" + v + "</integer>" : "<real>" + v + "</real>");
    }
    if (typeof v === "string") return ind(depth) + "<string>" + esc(v) + "</string>";
    if (Array.isArray(v)) {
      if (!v.length) return ind(depth) + "<array/>";
      return ind(depth) + "<array>\n" + v.map((x) => ser(x, depth + 1)).join("\n") + "\n" + ind(depth) + "</array>";
    }
    if (v.__data) {
      let bin = "";
      const b = v.__data;
      for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      return ind(depth) + "<data>" + btoa(bin) + "</data>";
    }
    if (v.__date !== undefined) {
      return ind(depth) + "<date>" + new Date(978307200000 + v.__date * 1000).toISOString().replace(/\.\d+Z$/, "Z") + "</date>";
    }
    const keys = Object.keys(v);
    if (!keys.length) return ind(depth) + "<dict/>";
    return ind(depth) + "<dict>\n" + keys.map((k) =>
      ind(depth + 1) + "<key>" + esc(k) + "</key>\n" + ser(v[k], depth + 1)).join("\n") +
      "\n" + ind(depth) + "</dict>";
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
    '<plist version="1.0">\n' + ser(obj, 0) + "\n</plist>\n";
}

/* ============ Mach-O: add LC_LOAD_WEAK_DYLIB ============ */
const LC_SEGMENT_64 = 0x19, LC_SEGMENT = 0x1;
const LC_LOAD_DYLIB = 0xC, LC_LOAD_WEAK_DYLIB = 0x80000018, LC_REEXPORT_DYLIB = 0x8000001F, LC_LOAD_UPWARD_DYLIB = 0x80000023;
function patchMachOSlice(buf, base, size, paths, warnings) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const magicLE = dv.getUint32(base, true);
  let is64, little = true;
  if (magicLE === 0xFEEDFACF) is64 = true;
  else if (magicLE === 0xFEEDFACE) is64 = false;
  else if (magicLE === 0xCFFAEDFE || magicLE === 0xCEFAEDFE) { little = false; is64 = magicLE === 0xCFFAEDFE; }
  else { warnings.push("Mach-Oとして認識できないスライスがあります（magic=0x" + magicLE.toString(16) + "）"); return 0; }
  const headerSize = is64 ? 32 : 28;
  const ncmds = dv.getUint32(base + 16, little);
  const sizeofcmds = dv.getUint32(base + 20, little);
  const cmdsEnd = base + headerSize + sizeofcmds;
  const existing = new Set();
  const existingCmds = []; // {path, pos, cmdsize, nameOff}
  let minData = base + size;
  let p = base + headerSize;
  const dec = new TextDecoder("utf-8");
  for (let i = 0; i < ncmds; i++) {
    const cmd = dv.getUint32(p, little), cmdsize = dv.getUint32(p + 4, little);
    if (cmdsize < 8) break;
    if (cmd === LC_LOAD_DYLIB || cmd === LC_LOAD_WEAK_DYLIB || cmd === LC_REEXPORT_DYLIB || cmd === LC_LOAD_UPWARD_DYLIB) {
      const nameOff = dv.getUint32(p + 8, little);
      if (nameOff < cmdsize) {
        let end = p + nameOff;
        while (end < p + cmdsize && buf[end] !== 0) end++;
        const path = dec.decode(buf.subarray(p + nameOff, end));
        existing.add(path);
        existingCmds.push({ path, pos: p, cmdsize, nameOff });
      }
    } else if (cmd === LC_SEGMENT_64 && cmdsize >= 72) {
      const fileoff = Number(dv.getBigUint64(p + 40, little));
      const filesize = Number(dv.getBigUint64(p + 48, little));
      const nsects = dv.getUint32(p + 64, little);
      if (fileoff > 0 && filesize > 0) minData = Math.min(minData, base + fileoff);
      for (let s = 0; s < nsects; s++) {
        const sp = p + 72 + s * 80;
        if (sp + 80 > p + cmdsize) break;
        const off = dv.getUint32(sp + 48, little);
        const sz = Number(dv.getBigUint64(sp + 40, little));
        if (off > 0 && sz > 0) minData = Math.min(minData, base + off);
      }
    } else if (cmd === LC_SEGMENT && cmdsize >= 56) {
      const fileoff = dv.getUint32(p + 32, little);
      const filesize = dv.getUint32(p + 36, little);
      const nsects = dv.getUint32(p + 48, little);
      if (fileoff > 0 && filesize > 0) minData = Math.min(minData, base + fileoff);
      for (let s = 0; s < nsects; s++) {
        const sp = p + 56 + s * 68;
        if (sp + 68 > p + cmdsize) break;
        const off = dv.getUint32(sp + 40, little);
        const sz = dv.getUint32(sp + 36, little);
        if (off > 0 && sz > 0) minData = Math.min(minData, base + off);
      }
    }
    p += cmdsize;
  }
  const enc = new TextEncoder();
  // Normalize "TikTokLiteTweak-2.dylib" -> "tiktoklitetweak.dylib" so a
  // previously renamed duplicate counts as the same dylib.
  const normBase = (x) => x.split("/").pop().toLowerCase()
    .replace(/-\d+(\.dylib)$/, "$1");
  // Rewrite duplicate load commands (same normalized basename) to point
  // at the first one's path, so dyld loads a single copy.
  let changed = 0;
  const firstByBase = new Map();
  for (const c of existingCmds) {
    const b = normBase(c.path);
    if (!firstByBase.has(b)) { firstByBase.set(b, c); continue; }
    const target = firstByBase.get(b).path;
    const room = c.cmdsize - c.nameOff;
    if (target !== c.path && enc.encode(target).length + 1 <= room) {
      buf.fill(0, c.pos + c.nameOff, c.pos + c.cmdsize);
      buf.set(enc.encode(target), c.pos + c.nameOff);
      existing.add(target);
      changed++;
      warnings.push("重複ロード命令を整理しました: " + c.path + " → " + target);
    }
  }
  const existingBases = new Set([...existing].map(normBase));
  const todo = paths.filter((x) => !existing.has(x) && !existingBases.has(normBase(x)));
  if (!todo.length) return changed;
  const sizes = todo.map((x) => Math.ceil((24 + enc.encode(x).length + 1) / 8) * 8);
  const need = sizes.reduce((a, b) => a + b, 0);
  const slack = minData - cmdsEnd;
  if (slack < need) {
    warnings.push("実行ファイルのヘッダ空き領域が不足しています（必要 " + need + "B / 空き " + Math.max(slack, 0) + "B）。dylibは同梱のみ行い、ロード命令は追加しません。");
    return changed;
  }
  // slack must be zero padding
  for (let i = cmdsEnd; i < cmdsEnd + need; i++) {
    if (buf[i] !== 0) { warnings.push("ヘッダ直後がゼロ埋めではないため、ロード命令の追加を中止しました。dylibは同梱のみ行います。"); return changed; }
  }
  let q = cmdsEnd;
  todo.forEach((path, i) => {
    const cmdsize = sizes[i];
    dv.setUint32(q, LC_LOAD_WEAK_DYLIB, little);
    dv.setUint32(q + 4, cmdsize, little);
    dv.setUint32(q + 8, 24, little);      // name offset
    dv.setUint32(q + 12, 2, little);      // timestamp
    dv.setUint32(q + 16, 0, little);      // current_version
    dv.setUint32(q + 20, 0, little);      // compatibility_version
    buf.set(enc.encode(path), q + 24);
    q += cmdsize;
  });
  dv.setUint32(base + 16, ncmds + todo.length, little);
  dv.setUint32(base + 20, sizeofcmds + need, little);
  return todo.length + changed;
}
function patchMachO(orig, paths) {
  const buf = new Uint8Array(orig); // copy
  const warnings = [];
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const magicBE = dv.getUint32(0, false);
  let added = 0;
  if (magicBE === 0xCAFEBABE || magicBE === 0xCAFEBABF) {
    const is64 = magicBE === 0xCAFEBABF;
    const nfat = dv.getUint32(4, false);
    for (let i = 0; i < nfat; i++) {
      let off, size;
      if (is64) {
        const p = 8 + i * 32;
        off = Number(dv.getBigUint64(p + 8, false));
        size = Number(dv.getBigUint64(p + 16, false));
      } else {
        const p = 8 + i * 20;
        off = dv.getUint32(p + 8, false);
        size = dv.getUint32(p + 12, false);
      }
      added += patchMachOSlice(buf, off, size, paths, warnings);
    }
  } else {
    added = patchMachOSlice(buf, 0, buf.length, paths, warnings);
  }
  return { buf, added, warnings };
}

/* ============ deb (ar + tar) ============ */
function parseAr(bytes) {
  const magic = new TextDecoder("ascii").decode(bytes.subarray(0, 8));
  if (magic !== "!<arch>\n") throw new Error("deb（ar形式）として認識できません");
  const members = [];
  let longNames = "";
  let p = 8;
  const dec = new TextDecoder("ascii");
  while (p + 60 <= bytes.length) {
    const nameRaw = dec.decode(bytes.subarray(p, p + 16));
    const size = parseInt(dec.decode(bytes.subarray(p + 48, p + 58)).trim(), 10);
    if (isNaN(size)) break;
    let name = nameRaw.trim();
    let dataStart = p + 60;
    let dataSize = size;
    if (name === "//") {
      longNames = dec.decode(bytes.subarray(dataStart, dataStart + size));
    } else if (name.startsWith("#1/")) {
      const nlen = parseInt(name.slice(3), 10);
      name = dec.decode(bytes.subarray(dataStart, dataStart + nlen));
      dataStart += nlen; dataSize -= nlen;
      members.push({ name, data: bytes.subarray(dataStart, dataStart + dataSize) });
    } else if (/^\/\d+$/.test(name)) {
      const off = parseInt(name.slice(1), 10);
      const end = longNames.indexOf("\n", off);
      name = longNames.slice(off, end < 0 ? undefined : end).replace(/\/$/, "");
      members.push({ name, data: bytes.subarray(dataStart, dataStart + dataSize) });
    } else {
      members.push({ name: name.replace(/\/$/, ""), data: bytes.subarray(dataStart, dataStart + dataSize) });
    }
    p += 60 + size + (size % 2);
  }
  return members;
}
function parseTar(bytes) {
  const files = [];
  const dec = new TextDecoder("utf-8");
  let p = 0, longName = null, paxPath = null;
  while (p + 512 <= bytes.length) {
    const block = bytes.subarray(p, p + 512);
    if (block.every((b) => b === 0)) break;
    const readStr = (off, len) => {
      let end = off;
      while (end < off + len && block[end] !== 0) end++;
      return dec.decode(block.subarray(off, end));
    };
    let name = readStr(0, 100);
    const prefix = readStr(345, 155);
    if (prefix) name = prefix + "/" + name;
    const sizeStr = readStr(124, 12).trim();
    let size = parseInt(sizeStr, 8);
    if (isNaN(size)) size = 0;
    // GNU base-256 size
    if (block[124] & 0x80) {
      let v = 0n;
      for (let i = 124; i < 136; i++) v = (v << 8n) | BigInt(i === 124 ? block[i] & 0x7F : block[i]);
      size = Number(v);
    }
    const type = String.fromCharCode(block[156] || 48);
    const data = bytes.subarray(p + 512, p + 512 + size);
    if (type === "L") longName = dec.decode(data).replace(/\0.*$/, "");
    else if (type === "x" || type === "g") {
      const txt = dec.decode(data);
      const m = txt.match(/\d+ path=([^\n]*)\n/);
      if (m) paxPath = m[1];
    } else if (type === "0" || type === "\0" || type === "") {
      files.push({ name: paxPath || longName || name, data: new Uint8Array(data) });
      longName = null; paxPath = null;
    } else { longName = null; paxPath = null; }
    p += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}
async function extractDebDylibs(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const members = parseAr(bytes);
  const dataMember = members.find((m) => /^data\.tar(\..+)?$/.test(m.name));
  if (!dataMember) throw new Error("deb内に data.tar が見つかりません");
  let tarBytes;
  if (dataMember.name === "data.tar") tarBytes = dataMember.data;
  else if (dataMember.name === "data.tar.gz") tarBytes = await gunzip(dataMember.data);
  else throw new Error(dataMember.name + " は未対応です（対応: data.tar / data.tar.gz）。xz・zstd圧縮のdebは、dylibを取り出して直接追加してください。");
  const files = parseTar(tarBytes);
  const dylibs = files.filter((f) => /\.dylib$/i.test(f.name));
  const others = files.filter((f) => !/\.dylib$/i.test(f.name));
  return { dylibs, otherCount: others.length };
}
/* ============ deletion rules (based on 48.1.0 measured layout) ============ */
const state = {
  ipaFile: null, entries: [], appPath: "", infoEntry: null, infoObj: null,
  execEntry: null, execName: "",
  selected: new Set(), keepLangs: new Set(["ja", "en"]),
  customDeleted: new Set(), customDeletedNames: new Set(),
  inject: [], preset: "feed", exporting: false, tweakSelected: new Set(), tweakPatch: true,
};
const KNOWN_APPEX = ["TikTokMessageExtension","AwemeShareExtension","AwemeWidgetExtension",
  "AwemeNotificationService","AWEVideoWidget","AwemeBroadcastExtension","TikTokIntentExtension"];
const appexName = (p) => { const m = p.match(/\/PlugIns\/([^\/]+)\.appex\//); return m ? m[1] : null; };
const bundleHas = (p, needle) => p.split("/").some((s) => s.endsWith(".bundle") && s.includes(needle));
const isInternalZip = (p) => p.includes("TikTokInternalPackages") && /\.zip$/i.test(p);
const zipNameHas = (p, words) => {
  if (!isInternalZip(p)) return false;
  const fn = p.split("/").pop().toLowerCase();
  return words.some((w) => fn.includes(w));
};
function langKept(component) {
  const c = component.replace(/\.[^.]*$/, "");
  // ja/en/Base は保持言語の選択にかかわらず絶対に消さない
  if (c === "Base" || c === "ja" || c === "en" ||
      c.startsWith("ja-") || c.startsWith("ja_") ||
      c.startsWith("en-") || c.startsWith("en_")) return true;
  for (const l of state.keepLangs) {
    if (c === l || c.startsWith(l + "-") || c.startsWith(l + "_")) return true;
  }
  return false;
}
const CATEGORIES = [
  { id: "appex", title: "拡張機能（PlugIns）", rules: [
    { id: "appex-msg", label: "メッセージ拡張", desc: "TikTokMessageExtension.appex（iMessage用）", risk: "safe", ref: "展開 約9.0MB", test: (p) => appexName(p) === "TikTokMessageExtension" },
    { id: "appex-share", label: "共有拡張", desc: "AwemeShareExtension.appex（他アプリからの共有先）", risk: "safe", ref: "展開 約8.1MB", test: (p) => appexName(p) === "AwemeShareExtension" },
    { id: "appex-widget", label: "ウィジェット拡張", desc: "AwemeWidgetExtension.appex", risk: "safe", ref: "展開 約5.8MB", test: (p) => appexName(p) === "AwemeWidgetExtension" },
    { id: "appex-notif", label: "通知サービス拡張", desc: "AwemeNotificationService.appex（通知自体は届く）", risk: "safe", ref: "展開 約2.5MB", test: (p) => appexName(p) === "AwemeNotificationService" },
    { id: "appex-vwidget", label: "動画ウィジェット拡張", desc: "AWEVideoWidget.appex", risk: "safe", ref: "展開 約2.0MB", test: (p) => appexName(p) === "AWEVideoWidget" },
    { id: "appex-broadcast", label: "ブロードキャスト拡張", desc: "AwemeBroadcastExtension.appex（画面配信）", risk: "safe", ref: "展開 約1.8MB", test: (p) => appexName(p) === "AwemeBroadcastExtension" },
    { id: "appex-intent", label: "Intent拡張", desc: "TikTokIntentExtension.appex（Siriショートカット等）", risk: "safe", ref: "展開 約0.1MB", test: (p) => appexName(p) === "TikTokIntentExtension" },
    { id: "appex-other", label: "その他の拡張機能", desc: "上記以外の .appex すべて", risk: "safe", ref: "IPAによる", test: (p) => { const n = appexName(p); return !!n && !KNOWN_APPEX.includes(n); } },
  ]},
  { id: "lang", title: "言語リソース", rules: [
    { id: "lang-files", label: "Languages内の不要言語", desc: "残す言語以外の言語ファイル。文字化けの恐れ（最大・カスタムのみ）", risk: "high", ref: "展開 約23.8MB", test: (p) => {
        const i = p.indexOf("/Languages/");
        if (i < 0) return false;
        const rest = p.slice(i + 11).split("/").filter(Boolean);
        if (rest.length !== 1) return false; // allowlist/ 等のサブフォルダは索引なので消さない
        const f = rest[0];
        // index.awelocdata / info.json / verification.json 等の索引・メタデータは消さない
        const m = f.match(/^([A-Za-z]{2,3}(?:[-_][A-Za-z0-9]+)*)\.(zip|json|stringsdict|awelocdata)$/);
        if (!m) return false;
        if (["info", "verification", "index"].includes(m[1])) return false;
        return !langKept(m[1]);
      } },
    { id: "lang-lproj", label: "不要な .lproj", desc: "残す言語とBase以外の .lproj。文字化けの恐れ（最大・カスタムのみ）", risk: "high", ref: "展開 約1.5MB", test: (p) => {
        const m = p.match(/^Payload\/[^\/]+\/([^\/]+)\.lproj\//);
        return !!m && !langKept(m[1]);
      } },
  ]},
  { id: "sign", title: "署名情報（再署名前提）", rules: [
    { id: "sign-scinfo", label: "SC_Info", desc: "App Store署名情報。再署名するなら不要", risk: "safe", ref: "約24.4MiB", test: (p) => /\/SC_Info\//.test(p) },
    { id: "sign-codesig", label: "_CodeSignature", desc: "コード署名ディレクトリ", risk: "safe", ref: "約0.4MiB", test: (p) => /\/_CodeSignature\//.test(p) },
    { id: "sign-prov", label: "embedded.mobileprovision", desc: "埋め込みプロビジョニングプロファイル", risk: "safe", ref: "小", test: (p) => /\/embedded\.mobileprovision$/.test(p) },
    { id: "sign-corecodesig", label: "TikTokCore内の署名本体", desc: "バイナリ末尾の署名約22.9MiBを除去。再署名で一部戻る。書き出しが重い（手動選択のみ）", risk: "mid", ref: "約22.9MiB", transform: true, estBytes: 24024192, test: () => false },
  ]},
  { id: "feature", title: "機能バンドル・内部zip", rules: [
    { id: "feat-promote", label: "プロモート／広告系", desc: "内部zipの promote 系（TikTokInternalPackages内）", risk: "high", ref: "内部zip群 合計約34.1MBの一部", test: (p) => zipNameHas(p, ["promote"]) },
    { id: "feat-ecom", label: "ショップ／EC系", desc: "TikTokECommerce・AWECommerce・ecom/mall系内部zip", risk: "high", ref: "バンドル展開 約1.1MB＋内部zip", test: (p) => bundleHas(p, "TikTokECommerce") || bundleHas(p, "AWECommerce") || zipNameHas(p, ["ecom", "mall", "commerce"]) },
    { id: "feat-search", label: "検索系", desc: "検索系バンドル・内部zip。検索が使えなくなる可能性（おすすめでは残す）", risk: "high", ref: "バンドル展開 約0.6MB＋内部zip", test: (p) => bundleHas(p, "AWESearch") || zipNameHas(p, ["search"]) },
    { id: "feat-dm", label: "DM／IM系", desc: "AWEIMSticker・AWEIM バンドル。DMのスタンプ等に影響", risk: "high", ref: "展開 約1.3MB", test: (p) => bundleHas(p, "AWEIM") },
    { id: "feat-camera", label: "撮影エフェクト系", desc: "撮影リソース。投稿撮影に影響", risk: "high", ref: "展開 約2.2MB", test: (p) => bundleHas(p, "CameraResource") || bundleHas(p, "EffectSDKResources") },
    { id: "feat-lottie", label: "装飾アニメーション／イラスト", desc: "装飾アニメ・イラスト。見た目が劣化する場合あり", risk: "high", ref: "展開 約10.2MB", test: (p) => bundleHas(p, "AppGenLottie") || bundleHas(p, "TUXLottie") || bundleHas(p, "IllustrationV2") },
    { id: "feat-maps", label: "Google Maps", desc: "GoogleMaps.bundle（位置情報系の表示）", risk: "high", ref: "展開 約1.8MB", test: (p) => bundleHas(p, "GoogleMaps") },
    { id: "feat-cast", label: "Google Cast", desc: "GoogleCast.bundle（Chromecast連携）", risk: "high", ref: "展開 約0.7MB", test: (p) => bundleHas(p, "GoogleCast") },
    { id: "feat-journey", label: "ユーザージャーニー", desc: "TikTokUserJourneyImpl.bundle（オンボーディング等）", risk: "high", ref: "展開 約2.1MB", test: (p) => bundleHas(p, "TikTokUserJourney") },
    { id: "feat-tako", label: "AI（Tako）", desc: "TikTokTakoImpl.bundle", risk: "high", ref: "展開 約0.5MB", test: (p) => bundleHas(p, "TikTokTako") },
    { id: "feat-beta", label: "ベータテスト系", desc: "TikTokBetaTestingImpl.bundle", risk: "high", ref: "展開 約0.4MB", test: (p) => bundleHas(p, "TikTokBetaTesting") },
    { id: "feat-minis", label: "Minis（ミニアプリ）", desc: "TikTokMinis.bundle", risk: "high", ref: "展開 約0.3MB", test: (p) => bundleHas(p, "TikTokMinis") },
    { id: "feat-wallet", label: "ウォレット／決済", desc: "PIPOWalletImpl.bundle", risk: "high", ref: "展開 約0.3MB", test: (p) => bundleHas(p, "PIPOWallet") },
    { id: "feat-liverev", label: "ライブ収益系", desc: "live_revenue系内部zip。配信者の収益機能に影響", risk: "high", ref: "内部zip群の一部", test: (p) => zipNameHas(p, ["live_revenue", "live-revenue", "liverevenue"]) },
    { id: "feat-livefx", label: "ライブ演出素材", desc: "IESLiveMTKit内の動画・Lottie・画像。ギフト等の演出が欠ける（ライブ視聴自体は残す想定）", risk: "mid", ref: "約6.9MiB", test: (p) => /IESLiveMTKit\.bundle\/file\/(video|lottie|webp)\//.test(p) },
    { id: "feat-livematch", label: "ライブ対戦系zip", desc: "live match系内部zip。ライブ対戦の表示に影響", risk: "mid", ref: "約2.3MiB", test: (p) => zipNameHas(p, ["live_tt_live_lynx_match", "live_match"]) },
    { id: "feat-smallbundles", label: "その他小バンドル", desc: "Compliance・POI画像・UGKit・Kids・PrivacyKit等。該当画面に影響する可能性", risk: "mid", ref: "約1.7MiB", test: (p) => ["TikTokComplianceSwift","TikTokPOIImage","TikTokUGKit","TikTokKids","TikTokPrivacyKit","TTKChannelAuthBiz","TikTokBizUIComponent","AWESplashKit"].some((n) => bundleHas(p, n)) },
    { id: "feat-oldfont", label: "旧TikTokSansフォント", desc: "TikTokSans-VF-v3_3.ttf のみ。表示崩れの可能性", risk: "mid", ref: "約0.4MiB", test: (p) => /TikTokSans-VF-v3_3\.ttf$/.test(p) },
    { id: "feat-internal-other", label: "その他の内部zip", desc: "残りの内部zip（live系除く）。実験的項目", risk: "high", ref: "内部zip群 合計約34.1MBの残り", test: (p) => isInternalZip(p) && !zipNameHas(p, ["promote", "ecom", "mall", "commerce", "search", "live"]) },
  ]},
  { id: "other", title: "その他", rules: [
    { id: "oth-watch", label: "Watchアプリ", desc: ".app/Watch 以下（48.1.0のIPAには無し）", risk: "safe", ref: "IPAによる", test: (p) => /\.app\/Watch\//.test(p) },
    { id: "oth-clips", label: "App Clips", desc: "AppClips 以下（48.1.0のIPAには無し）", risk: "safe", ref: "IPAによる", test: (p) => /\/AppClips\//.test(p) },
    { id: "oth-guide", label: "ウィジェットガイド画像", desc: "アプリ直下の guide 系PNG", risk: "safe", ref: "小", test: (p) => /\.app\/[^\/]*guide[^\/]*\.png$/i.test(p) },
    { id: "oth-bitcode", label: "ビットコード（.bc）", desc: "App Store再コンパイル用。実行時は使われない", risk: "safe", ref: "約0.6MiB", test: (p) => /\.bc$/i.test(p) },
    { id: "oth-privacy", label: "プライバシーマニフェスト", desc: "PrivacyInfo.xcprivacy（App Store審査用）", risk: "safe", ref: "小", test: (p) => /PrivacyInfo\.xcprivacy$/.test(p) },
    { id: "oth-tests", label: "Tests.metallib", desc: "テスト用シェーダ", risk: "safe", ref: "小", test: (p) => /\/Tests\.metallib$/.test(p) },
    { id: "oth-odr", label: "OnDemandResources.plist", desc: "オンデマンドリソース定義。一部取得に影響する可能性", risk: "high", ref: "約0.4MB", test: (p) => /\/OnDemandResources\.plist$/.test(p) },
    { id: "oth-fonts", label: "フォント（.ttf/.otf/.ttc）", desc: "表示崩れの可能性が高い実験的項目", risk: "high", ref: "数MB", test: (p) => /\.(ttf|otf|ttc)$/i.test(p) },
  ]},
];
const ALL_RULES = CATEGORIES.flatMap((c) => c.rules);
const RULE_BY_ID = Object.fromEntries(ALL_RULES.map((r) => [r.id, r]));
const PRESETS = [
  { id: "safe", title: "安全", desc: "拡張・署名だけ（言語は消さない）",
    rules: ALL_RULES.filter((r) => r.risk === "safe").map((r) => r.id) },
  { id: "feed", title: "おすすめ", desc: "視聴・検索・プロフィールを残す（安全項目のみ）",
    rules: ALL_RULES.filter((r) => r.risk === "safe").map((r) => r.id) },
  { id: "max", title: "最大・実験的", desc: "全部削る。起動しない可能性あり",
    rules: ALL_RULES.filter((r) => !r.transform).map((r) => r.id) },
  { id: "custom", title: "カスタム", desc: "項目を自分で選ぶ", rules: null },
];
const KEEP_GROUPS = [
  { label: "TikTokCore（コード本体）", test: (p) => p.includes("TikTokCore.framework/TikTokCore") },
  { label: "Frameworks 合計", test: (p) => /\.app\/Frameworks\//.test(p) },
  { label: "IESLiveMTKit.bundle（ライブ視聴）", test: (p) => bundleHas(p, "IESLiveMTKit") },
  { label: "AWEFeed.bundle（おすすめ）", test: (p) => bundleHas(p, "AWEFeed") },
  { label: "AWEUser.bundle（プロフィール）", test: (p) => bundleHas(p, "AWEUser") },
  { label: "AWESearch系バンドル（検索）", test: (p) => bundleHas(p, "AWESearch") },
  { label: "AWECommonBundle（共通）", test: (p) => bundleHas(p, "AWECommonBundle") },
  { label: "Assets.car", test: (p) => /\/Assets\.car$/.test(p) },
];
function isProtected(e) {
  if (state.infoEntry && e.index === state.infoEntry.index) return true;
  if (state.execEntry && e.index === state.execEntry.index) return true;
  if (e.name.includes("TikTokCore.framework/") &&
      !/\/(SC_Info|_CodeSignature)\//.test(e.name)) return true;
  if (["TikTokPhotoModeImpl", "IESPhoto", "TikTokMediaBox",
       "AWEMediaDownloader", "TikTokPOIImage",
       "TikTokEoyPhotoStackShaders"].some((n) => bundleHas(e.name, n)))
    return true;
  if (e.name === state.appPath || e.name === "Payload/" || e.name === "Payload") return true;
  return false;
}
function customPatternRegexes() {
  const lines = $("#customPatterns").value.split("\n").map((s) => s.trim()).filter(Boolean);
  return lines.map((line) => {
    const re = line.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
    return new RegExp(re, "i");
  });
}
function computeDeleted() {
  const deleted = new Set();
  if (!state.entries.length) return deleted;
  const activeRules = ALL_RULES.filter((r) => state.selected.has(r.id));
  const patterns = customPatternRegexes();
  for (const e of state.entries) {
    if (isProtected(e)) continue;
    if (state.customDeleted.has(e.index)) { deleted.add(e.index); continue; }
    if (activeRules.some((r) => r.test(e.name))) { deleted.add(e.index); continue; }
    if (patterns.some((re) => re.test(e.name))) deleted.add(e.index);
  }
  return deleted;
}
function ruleStats(rule) {
  if (rule.transform) {
    const has = state.entries.some((e) => e.name.includes("TikTokCore.framework/TikTokCore"));
    return { comp: has ? (rule.estBytes || 0) : 0, count: has ? 1 : 0 };
  }
  let comp = 0, count = 0;
  for (const e of state.entries) {
    if (!isProtected(e) && rule.test(e.name)) { comp += e.compSize; count++; }
  }
  return { comp, count };
}

/* ============ Mach-O: strip LC_CODE_SIGNATURE (streaming) ============ */
function patchStripHeader(head, totalSize) {
  const dv = new DataView(head.buffer, head.byteOffset, head.byteLength);
  if (head.length < 32 || dv.getUint32(0, true) !== 0xFEEDFACF) return null;
  const ncmds = dv.getUint32(16, true), sizeofcmds = dv.getUint32(20, true);
  if (!ncmds || ncmds > 4096 || 32 + sizeofcmds > head.length) return null;
  let p = 32, sigPos = -1, sigSize = 0, sigOff = 0, sigDataSize = 0, linkPos = -1;
  for (let i = 0; i < ncmds; i++) {
    if (p + 8 > 32 + sizeofcmds) return null;
    const cmd = dv.getUint32(p, true), cmdsize = dv.getUint32(p + 4, true);
    if (cmdsize < 8 || p + cmdsize > 32 + sizeofcmds) return null;
    if (cmd === 0x1d && cmdsize >= 16) {
      sigPos = p; sigSize = cmdsize;
      sigOff = dv.getUint32(p + 8, true); sigDataSize = dv.getUint32(p + 12, true);
    } else if (cmd === 0x19 && cmdsize >= 72) {
      let name = "";
      for (let j = 0; j < 16 && head[p + 8 + j]; j++) name += String.fromCharCode(head[p + 8 + j]);
      if (name === "__LINKEDIT") linkPos = p;
    }
    p += cmdsize;
  }
  if (sigPos < 0 || linkPos < 0 || !sigDataSize) return null;
  if (sigOff + sigDataSize !== totalSize) return null;
  const leFileOff = Number(dv.getBigUint64(linkPos + 40, true));
  const leFileSize = Number(dv.getBigUint64(linkPos + 48, true));
  if (leFileOff > sigOff || leFileOff + leFileSize !== totalSize) return null;
  const newLeSize = sigOff - leFileOff;
  dv.setBigUint64(linkPos + 32, BigInt(Math.ceil(newLeSize / 16384) * 16384), true);
  dv.setBigUint64(linkPos + 48, BigInt(newLeSize), true);
  const cmdsEnd = 32 + sizeofcmds;
  head.copyWithin(sigPos, sigPos + sigSize, cmdsEnd);
  head.fill(0, cmdsEnd - sigSize, cmdsEnd);
  dv.setUint32(16, ncmds - 1, true);
  dv.setUint32(20, sizeofcmds - sigSize, true);
  return { cut: sigOff, saved: sigDataSize };
}
async function stripMachOCodeSignature(file, e, log) {
  if (typeof DecompressionStream === "undefined" || typeof CompressionStream === "undefined")
    throw new Error("このブラウザはストリーム圧縮に対応していません");
  const start = await entryDataStart(file, e);
  let input = file.slice(start, start + e.compSize).stream();
  if (e.method === 8) input = input.pipeThrough(new DecompressionStream("deflate-raw"));
  else if (e.method !== 0) throw new Error("未対応の圧縮方式です");
  const cs = new CompressionStream("deflate-raw");
  const writer = cs.writable.getWriter();
  let parts = [], compSize = 0, buffered = 0;
  const pumpOut = (async () => {
    const r = cs.readable.getReader();
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      parts.push(value); compSize += value.length; buffered += value.length;
      if (buffered >= 32 * 1024 * 1024) { parts = [new Blob(parts)]; buffered = 0; }
    }
  })();
  let crc = 0xFFFFFFFF, outSize = 0, inPos = 0, cut = Infinity, saved = 0;
  let headerChunks = [], headerLen = 0, headerDone = false, nextLog = 100 * 1024 * 1024;
  const emit = async (bytes) => {
    if (!bytes.length) return;
    crc = crc32Update(crc, bytes);
    outSize += bytes.length;
    await writer.write(bytes);
  };
  try {
    const reader = input.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      let chunk = value;
      if (!headerDone) {
        headerChunks.push(chunk); headerLen += chunk.length;
        if (headerLen < 65536 && headerLen < e.uncompSize) continue;
        const head = new Uint8Array(headerLen);
        let o = 0;
        for (const c of headerChunks) { head.set(c, o); o += c.length; }
        headerChunks = [];
        const res = patchStripHeader(head, e.uncompSize);
        if (!res) throw new Error("署名の位置が想定と違うため中止");
        cut = res.cut; saved = res.saved; headerDone = true;
        chunk = head;
      }
      const room = cut - inPos;
      if (room > 0) await emit(room >= chunk.length ? chunk : chunk.subarray(0, room));
      inPos += chunk.length;
      if (log && inPos >= nextLog) { log("TikTokCore署名除去: " + fmtMB(inPos) + " / " + fmtMB(e.uncompSize)); nextLog += 100 * 1024 * 1024; }
      if (inPos >= cut) { try { await reader.cancel(); } catch (err) {} break; }
    }
    if (!headerDone || outSize !== cut) throw new Error("展開サイズが想定と違います");
    await writer.close();
    await pumpOut;
  } catch (err) {
    try { await writer.abort(err); } catch (e2) {}
    try { await pumpOut; } catch (e2) {}
    throw err;
  }
  return { blob: new Blob(parts), crc: (crc ^ 0xFFFFFFFF) >>> 0,
    compSize, uncompSize: outSize, saved };
}

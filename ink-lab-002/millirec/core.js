// ../../server/public/wordgpu/cnnjs.mjs
var BITS_OF = { MRCNN1: 8, MRCNN3: 3, MRCNN4: 4, MRCNN5: 5, MRCNN6: 6 };
function reader(buf) {
  const dv = new DataView(buf.buffer ? buf.buffer : buf, buf.byteOffset || 0, buf.byteLength);
  const u8 = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
  let o = 0;
  return {
    u32: () => {
      const v = dv.getUint32(o, true);
      o += 4;
      return v;
    },
    f32s: (n) => {
      const a = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        a[i] = dv.getFloat32(o, true);
        o += 4;
      }
      return a;
    },
    i8s: (n) => {
      const a = new Int8Array(n);
      for (let i = 0; i < n; i++) a[i] = u8[o + i] << 24 >> 24;
      o += n;
      return a;
    },
    // n-bit two's-complement fields packed LSB-first, padded to a whole byte
    ibits: (n, bits) => {
      if (bits === 8) {
        const a2 = new Int8Array(n);
        for (let i = 0; i < n; i++) a2[i] = u8[o + i] << 24 >> 24;
        o += n;
        return a2;
      }
      const a = new Int8Array(n), mask = (1 << bits) - 1, sign = 1 << bits - 1;
      for (let i = 0; i < n; i++) {
        const bp = i * bits, byte = o + (bp >> 3), sh = bp & 7;
        let v = (u8[byte] | u8[byte + 1] << 8) >> sh & mask;
        a[i] = v & sign ? v - (1 << bits) : v;
      }
      o += n * bits + 7 >> 3;
      return a;
    },
    str: (n) => {
      const s = String.fromCharCode(...u8.subarray(o, o + n));
      o += n;
      return s;
    },
    done: () => o >= dv.byteLength
  };
}
function readLinear(r, bits = 8) {
  const out = r.u32(), inn = r.u32();
  const scale = r.f32s(out), bias = r.f32s(out), q = r.ibits(out * inn, bits);
  const w = new Float32Array(out * inn);
  for (let o = 0; o < out; o++) for (let i = 0; i < inn; i++) w[o * inn + i] = q[o * inn + i] * scale[o];
  return { out, in: inn, w, bias };
}
function parseModel(buf) {
  const r = reader(buf);
  const magic = r.str(6);
  const bits = BITS_OF[magic];
  if (!bits) throw new Error("not an MRCNN1/3/4/5/6 model");
  const version = r.u32();
  if (version !== 1) throw new Error("unknown model version " + version);
  const size = r.u32(), dim = r.u32(), nConv = r.u32();
  const convs = [];
  for (let L = 0; L < nConv; L++) {
    const cout = r.u32(), cin = r.u32(), k = r.u32(), pool = r.u32();
    const scale = r.f32s(cout), bias = r.f32s(cout), q = r.ibits(cout * cin * k * k, bits);
    const w = new Float32Array(q.length);
    const per = cin * k * k;
    for (let o = 0; o < cout; o++) for (let i = 0; i < per; i++) w[o * per + i] = q[o * per + i] * scale[o];
    convs.push({ cout, cin, k, pool, w, bias });
  }
  const lin = readLinear(r, bits);
  return { size, dim, convs, lin, bits };
}
function expandToInt8(buf) {
  const u8 = new Uint8Array(buf.buffer ? buf.buffer : buf, buf.byteOffset || 0, buf.byteLength);
  const magic = String.fromCharCode(...u8.subarray(0, 6));
  const bits = BITS_OF[magic];
  if (!bits) throw new Error("not an MRCNN model");
  if (bits === 8) return u8;
  const r = reader(buf);
  r.str(6);
  const version = r.u32(), size = r.u32(), dim = r.u32(), nConv = r.u32();
  const parts = [];
  const u32 = (v) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v, true);
    return b;
  };
  const f32s = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  parts.push(new TextEncoder().encode("MRCNN1"), u32(version), u32(size), u32(dim), u32(nConv));
  for (let L = 0; L < nConv; L++) {
    const cout = r.u32(), cin = r.u32(), k = r.u32(), pool = r.u32();
    const scale2 = r.f32s(cout), bias2 = r.f32s(cout), q2 = r.ibits(cout * cin * k * k, bits);
    parts.push(u32(cout), u32(cin), u32(k), u32(pool), f32s(scale2), f32s(bias2), new Uint8Array(q2.buffer, q2.byteOffset, q2.length));
  }
  const out = r.u32(), inn = r.u32();
  const scale = r.f32s(out), bias = r.f32s(out), q = r.ibits(out * inn, bits);
  parts.push(u32(out), u32(inn), f32s(scale), f32s(bias), new Uint8Array(q.buffer, q.byteOffset, q.length));
  const total = parts.reduce((a, p) => a + p.length, 0);
  const res = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    res.set(p, o);
    o += p.length;
  }
  return res;
}
function parseHead(buf) {
  return readLinear(reader(buf));
}
function conv3(c, inp, res, out) {
  const { cout, cin, w, bias } = c;
  const plane = res * res, rm1 = res - 1;
  for (let co = 0; co < cout; co++) {
    const ob = co * plane, b = bias[co], wb = co * cin * 9;
    out.fill(b, ob, ob + plane);
    for (let ci = 0; ci < cin; ci++) {
      const ib = ci * plane, wc = wb + ci * 9;
      const w0 = w[wc], w1 = w[wc + 1], w2 = w[wc + 2];
      const w3 = w[wc + 3], w4 = w[wc + 4], w5 = w[wc + 5];
      const w6 = w[wc + 6], w7 = w[wc + 7], w8 = w[wc + 8];
      for (let y = 1; y < rm1; y++) {
        const r0 = ib + (y - 1) * res, r1 = ib + y * res, r2 = ib + (y + 1) * res, orow = ob + y * res;
        out[orow] += w1 * inp[r0] + w2 * inp[r0 + 1] + w4 * inp[r1] + w5 * inp[r1 + 1] + w7 * inp[r2] + w8 * inp[r2 + 1];
        for (let x = 1; x < rm1; x++) {
          out[orow + x] += w0 * inp[r0 + x - 1] + w1 * inp[r0 + x] + w2 * inp[r0 + x + 1] + w3 * inp[r1 + x - 1] + w4 * inp[r1 + x] + w5 * inp[r1 + x + 1] + w6 * inp[r2 + x - 1] + w7 * inp[r2 + x] + w8 * inp[r2 + x + 1];
        }
        out[orow + rm1] += w0 * inp[r0 + rm1 - 1] + w1 * inp[r0 + rm1] + w3 * inp[r1 + rm1 - 1] + w4 * inp[r1 + rm1] + w6 * inp[r2 + rm1 - 1] + w7 * inp[r2 + rm1];
      }
      {
        const r1 = ib, r2 = ib + res, orow = ob;
        out[orow] += w4 * inp[r1] + w5 * inp[r1 + 1] + w7 * inp[r2] + w8 * inp[r2 + 1];
        for (let x = 1; x < rm1; x++) {
          out[orow + x] += w3 * inp[r1 + x - 1] + w4 * inp[r1 + x] + w5 * inp[r1 + x + 1] + w6 * inp[r2 + x - 1] + w7 * inp[r2 + x] + w8 * inp[r2 + x + 1];
        }
        out[orow + rm1] += w3 * inp[r1 + rm1 - 1] + w4 * inp[r1 + rm1] + w6 * inp[r2 + rm1 - 1] + w7 * inp[r2 + rm1];
      }
      {
        const r0 = ib + (rm1 - 1) * res, r1 = ib + rm1 * res, orow = ob + rm1 * res;
        out[orow] += w1 * inp[r0] + w2 * inp[r0 + 1] + w4 * inp[r1] + w5 * inp[r1 + 1];
        for (let x = 1; x < rm1; x++) {
          out[orow + x] += w0 * inp[r0 + x - 1] + w1 * inp[r0 + x] + w2 * inp[r0 + x + 1] + w3 * inp[r1 + x - 1] + w4 * inp[r1 + x] + w5 * inp[r1 + x + 1];
        }
        out[orow + rm1] += w0 * inp[r0 + rm1 - 1] + w1 * inp[r0 + rm1] + w3 * inp[r1 + rm1 - 1] + w4 * inp[r1 + rm1];
      }
    }
    const end = ob + plane;
    for (let i = ob; i < end; i++) if (out[i] < 0) out[i] = 0;
  }
}
function pool2(inp, res, ch, out) {
  const r2 = res >> 1;
  for (let c = 0; c < ch; c++) {
    const ib = c * res * res, ob = c * r2 * r2;
    for (let y = 0; y < r2; y++) {
      const r0 = ib + (y << 1) * res, r1 = r0 + res, orow = ob + y * r2;
      for (let x = 0; x < r2; x++) {
        const i0 = r0 + (x << 1), i1 = r1 + (x << 1);
        let m = inp[i0], b = inp[i0 + 1], d = inp[i1], e = inp[i1 + 1];
        if (b > m) m = b;
        if (d > m) m = d;
        if (e > m) m = e;
        out[orow + x] = m;
      }
    }
  }
}
function embed(model, img) {
  const S = model.size;
  if (!model._bufA) {
    let maxLen = S * S, r = S;
    for (const c of model.convs) {
      if (c.cout * r * r > maxLen) maxLen = c.cout * r * r;
      if (c.pool) r >>= 1;
    }
    model._bufA = new Float32Array(maxLen);
    model._bufB = new Float32Array(maxLen);
    model._gap = new Float32Array(model.lin.in);
  }
  let cur = model._bufA, nxt = model._bufB, res = S, ch = 1;
  cur.set(img);
  for (const c of model.convs) {
    conv3(c, cur, res, nxt);
    let t = cur;
    cur = nxt;
    nxt = t;
    ch = c.cout;
    if (c.pool) {
      pool2(cur, res, ch, nxt);
      t = cur;
      cur = nxt;
      nxt = t;
      res >>= 1;
    }
  }
  const plane = res * res, invPlane = 1 / plane;
  const gap = model._gap;
  for (let c = 0; c < ch; c++) {
    let s = 0, off = c * plane;
    for (let j = 0; j < plane; j++) s += cur[off + j];
    gap[c] = s * invPlane;
  }
  const { lin } = model, lw = lin.w, lb = lin.bias, linIn = lin.in;
  const e = new Float32Array(lin.out);
  for (let o = 0; o < lin.out; o++) {
    let s = lb[o], off = o * linIn;
    for (let j = 0; j < linIn; j++) s += lw[off + j] * gap[j];
    e[o] = s;
  }
  return e;
}
function unit(e) {
  let n = 0;
  for (let i = 0; i < e.length; i++) n += e[i] * e[i];
  n = 1 / (Math.sqrt(n) + 1e-9);
  const out = new Float32Array(e.length);
  for (let i = 0; i < e.length; i++) out[i] = e[i] * n;
  return out;
}
function logits(head, e) {
  const out = new Float32Array(head.out);
  for (let o = 0; o < head.out; o++) {
    let s = head.bias[o];
    for (let j = 0; j < head.in; j++) {
      const v = e[j];
      if (v > 0) s += head.w[o * head.in + j] * v;
    }
    out[o] = s;
  }
  return out;
}
function softmax(z) {
  let m = -Infinity;
  for (const v of z) if (v > m) m = v;
  const out = new Float32Array(z.length);
  let s = 0;
  for (let i = 0; i < z.length; i++) {
    out[i] = Math.exp(z[i] - m);
    s += out[i];
  }
  for (let i = 0; i < z.length; i++) out[i] /= s;
  return out;
}
var _planeBuf = null;
function strokePlane(strokes, box = 120, lw = 7, pad = 10) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of strokes) for (const p of s) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const W = box + 2 * pad;
  const ink = _planeBuf && _planeBuf.length === W * W ? _planeBuf : _planeBuf = new Float32Array(W * W);
  ink.fill(0);
  if (!(minX <= maxX)) return { ink, W, iMinX: 0, iMaxX: -1, iMinY: 0, iMaxY: -1 };
  const sc = box / Math.max(maxX - minX, maxY - minY, 1);
  const r = lw * 0.5, rOut = r + 0.5, rIn = r - 0.5, rOut2 = rOut * rOut, rIn2 = rIn * rIn;
  let iMinX = W, iMaxX = -1, iMinY = W, iMaxY = -1;
  const drawSeg = (ax, ay, bx, by) => {
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - rOut)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + rOut));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - rOut)), y1 = Math.min(W - 1, Math.ceil(Math.max(ay, by) + rOut));
    const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy, invL2 = l2 > 1e-6 ? 1 / l2 : 0;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5 - ay, row = y * W;
      for (let x = x0; x <= x1; x++) {
        const cur = ink[row + x];
        if (cur >= 1) continue;
        const px = x + 0.5 - ax;
        let t = (px * vx + py * vy) * invL2;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        const dx = px - t * vx, dy = py - t * vy, d2 = dx * dx + dy * dy;
        if (d2 >= rOut2) continue;
        const v = d2 <= rIn2 ? 1 : rOut - Math.sqrt(d2);
        if (v > cur) {
          ink[row + x] = v;
          if (v > 0.15) {
            if (x < iMinX) iMinX = x;
            if (x > iMaxX) iMaxX = x;
            if (y < iMinY) iMinY = y;
            if (y > iMaxY) iMaxY = y;
          }
        }
      }
    }
  };
  for (const s of strokes) {
    if (!s.length) continue;
    let ax = (s[0].x - minX) * sc + pad, ay = (s[0].y - minY) * sc + pad;
    if (s.length === 1) {
      drawSeg(ax, ay, ax, ay);
      continue;
    }
    for (let i = 1; i < s.length; i++) {
      const bx = (s[i].x - minX) * sc + pad, by = (s[i].y - minY) * sc + pad;
      drawSeg(ax, ay, bx, by);
      ax = bx;
      ay = by;
    }
  }
  return { ink, W, iMinX, iMaxX, iMinY, iMaxY };
}
function normalizePlane({ ink, W, iMinX, iMaxX, iMinY, iMaxY }, size = 32, inkBox = Math.round(size * 0.75)) {
  const out = new Float32Array(size * size);
  if (iMaxX < 0) return out;
  const cw = iMaxX - iMinX + 1, ch = iMaxY - iMinY + 1;
  const s = inkBox / Math.max(ch, cw);
  const nh = Math.max(1, Math.round(ch * s)), nw = Math.max(1, Math.round(cw * s));
  const fx = cw / nw, fy = ch / nh;
  const oy = size - nh >> 1, ox = size - nw >> 1;
  for (let y = 0; y < nh; y++) {
    const y0 = y * fy, y1 = (y + 1) * fy, iy0 = Math.floor(y0), iy1 = Math.min(ch, Math.ceil(y1));
    const outRow = (y + oy) * size + ox;
    for (let x = 0; x < nw; x++) {
      const x0 = x * fx, x1 = (x + 1) * fx, ix0 = Math.floor(x0), ix1 = Math.min(cw, Math.ceil(x1));
      let ss = 0, wsum = 0;
      for (let yy = iy0; yy < iy1; yy++) {
        const wy = Math.min(y1, yy + 1) - Math.max(y0, yy);
        if (wy <= 0) continue;
        const srcRow = (yy + iMinY) * W + iMinX;
        for (let xx = ix0; xx < ix1; xx++) {
          const wx = Math.min(x1, xx + 1) - Math.max(x0, xx);
          if (wx <= 0) continue;
          const wxy = wx * wy;
          ss += ink[srcRow + xx] * wxy;
          wsum += wxy;
        }
      }
      out[outRow + x] = wsum > 0 ? ss / wsum : 0;
    }
  }
  return out;
}

// ../../library/src/assetbase.js
function assetBaseOf(base) {
  let s = base ? String(base) : "";
  if (!s) return typeof location !== "undefined" ? new URL("./", location.href).href : "";
  if (!s.endsWith("/")) s += "/";
  return typeof location !== "undefined" ? new URL(s, location.href).href : s;
}
var asStrokes = (s) => Array.isArray(s) && s.length && !Array.isArray(s[0]) ? [s] : s;
var notServed = (url2, what, base, recognizer) => new Error(`millirec: ${url2} is not ${what} \u2014 the package files are not served at ${base}; copy node_modules/millirec/dist/${recognizer}/ and pass assetBase (see README "Serving the files")`);
async function fetchAsset(url2, { as = "json", what, base, recognizer }) {
  const fail = (detail) => {
    const e = notServed(url2, what, base, recognizer);
    if (detail) e.message += ` (${detail})`;
    return e;
  };
  let r;
  try {
    r = await fetch(url2);
  } catch (e) {
    throw fail(e && e.message);
  }
  const type = r.headers && r.headers.get("content-type") || "";
  if (!r.ok) throw fail(`HTTP ${r.status}`);
  if (as === "json") {
    try {
      return await r.json();
    } catch (e) {
      throw fail(/html/i.test(type) ? "an HTML page" : e && e.message);
    }
  }
  const buf = await r.arrayBuffer();
  const head = String.fromCharCode(...new Uint8Array(buf, 0, Math.min(buf.byteLength, 16))).trimStart().toLowerCase();
  if (head.startsWith("<!doctype") || head.startsWith("<html")) throw fail("an HTML page");
  return buf;
}

// ../../library/src/char-cnn-core.js
var finitePoints = (strokes) => strokes.every((st) => Array.isArray(st) && st.every((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y)));
function scriptBase() {
  const src = typeof document !== "undefined" && document.currentScript && document.currentScript.src || "";
  return src ? src.slice(0, src.lastIndexOf("/") + 1) : "";
}
var ASSET_BASE = scriptBase();
var fetchBuf = (url2, base) => fetchAsset(url2, { as: "buf", what: "a char-cnn model file", base, recognizer: "char-cnn" });
var DESTROYED = "millirec: recognizer destroyed";
var TEACH_SHARPNESS = 18;
var NEAR_GAIN = 8;
var NEAR_FLOOR = 0.6;
var unitOf = (e) => {
  let n = 0;
  for (let i = 0; i < e.length; i++) n += e[i] * e[i];
  n = Math.sqrt(n) || 1;
  const o = new Float32Array(e.length);
  for (let i = 0; i < e.length; i++) o[i] = e[i] / n;
  return o;
};
var MillirecCharCnnCore = class {
  static async create(opts = {}) {
    const g = typeof window !== "undefined" ? window : globalThis;
    const config = { ...g.MILLIREC_CNN || {}, ...opts };
    if (!config.stages || !config.stages.length) throw new Error("MillirecCharCnn: no stages configured");
    if (typeof fetch === "undefined" || typeof document === "undefined" && typeof OffscreenCanvas === "undefined") {
      throw new Error("millirec: char-cnn needs a browser (fetch, and a canvas or OffscreenCanvas); importing is SSR-safe but call create() on the client");
    }
    const inst = new this(config);
    await inst.ready;
    if (config.examples) await inst.teach(config.examples);
    return inst;
  }
  constructor(config) {
    this.config = config;
    this.base = assetBaseOf(config.assetBase || ASSET_BASE);
    this.classes = typeof config.classes === "string" ? config.classes.split("") : config.classes;
    this.stages = [];
    this.ready = this.load();
  }
  async load() {
    const { base, config } = this;
    const loadKernel = async () => {
      const url2 = base + config.kernel;
      try {
        return (await import(
          /* @vite-ignore */
          /* webpackIgnore: true */
          url2
        )).default;
      } catch (e) {
        const err = notServed(url2, "the char-cnn kernel", base, "char-cnn");
        err.message += ` (${e && e.message})`;
        throw err;
      }
    };
    const [factory, wasmBinary, ...files] = await Promise.all([
      config.kernel ? loadKernel() : null,
      config.kernel ? fetchBuf(base + config.kernel.replace(/\.m?js$/, ".wasm"), base).catch(() => null) : null,
      ...config.stages.map((st) => Promise.all([fetchBuf(base + st.model, base), fetchBuf(base + st.head, base)]))
    ]);
    if (this.destroyed) return;
    for (const [i, st] of config.stages.entries()) {
      const [modelBuf, headBuf] = files[i];
      const head = parseHead(headBuf);
      const stage = { theta: st.theta == null ? null : st.theta, head, headNorm: st.headNorm !== false, size: 0 };
      if (factory) {
        const M = await factory(wasmBinary ? { wasmBinary } : {});
        if (this.destroyed) return;
        const bytes = expandToInt8(new Uint8Array(modelBuf));
        const ptr = M._malloc(bytes.byteLength);
        M.HEAPU8.set(bytes, ptr);
        const loaded = M._cnnLoad(ptr, bytes.byteLength);
        M._free(ptr);
        if (!loaded) throw new Error(`kernel rejected ${st.model} (channel widths must be multiples of four)`);
        const size = M._cnnSize(), dim = M._cnnDim();
        stage.size = size;
        stage.embed = (img) => {
          const ip = M._cnnInputPtr(1) >> 2;
          M.HEAPF32.set(img, ip);
          M._cnnRun(1);
          const o = M._cnnEmbedPtr(1) >> 2;
          return M.HEAPF32.slice(o, o + dim);
        };
        stage.logits = (img) => logits(stage.head, stage.embed(img));
      } else {
        const model = parseModel(modelBuf);
        stage.size = model.size;
        stage.embed = (img) => {
          const e = embed(model, img);
          return stage.headNorm ? unit(e) : e;
        };
        stage.logits = (img) => logits(stage.head, stage.embed(img));
      }
      this.stages.push(stage);
    }
  }
  /** Which engine this is (createRecognizer() picks one). */
  get engine() {
    return "char-cnn";
  }
  /** drawn strokes ([[{x,y},...],...]) -> the model input raster at `size`.
   *  The 140x140 stroke plane is computed once per recognize() call and shared
   *  by every stage; only the resample differs per size. */
  raster(strokes, size) {
    if (this._planeFor !== strokes) {
      this._plane = strokePlane(strokes);
      this._planeFor = strokes;
    }
    return normalizePlane(this._plane, size, Math.round(size * 0.75));
  }
  /**
   * -> [{char, prob} x3] (best first) with `.stage` = index of the model that decided, or null.
   * `only` (an array or Set of characters) restricts the answer to those: the softmax is taken over them alone, so a box
   * that can hold one of two letters gets the likelier of the two however the rest of the alphabet scores — and the
   * cascade runs to its last stage, since an early exit is judged on the whole alphabet's margin.
   */
  async recognize(strokes, { only = null } = {}) {
    strokes = asStrokes(strokes);
    if (!strokes || !strokes.length || !finitePoints(strokes)) return null;
    await this.ready;
    if (this.destroyed || !this.stages.length) return null;
    this._planeFor = null;
    const keep = only ? new Set(only) : null;
    if (this.taught) return this.nearest(strokes, keep);
    let z = null, used = 0;
    for (let s = 0; s < this.stages.length; s++) {
      const st = this.stages[s];
      if ((this.personal || keep) && s < this.stages.length - 1) continue;
      if (st.near) {
        const e = st.embed(this.raster(strokes, st.size)), q = unitOf(e), best = new Float32Array(this.classes.length);
        for (const [c, x] of st.near) {
          let d = -NEAR_FLOOR;
          for (let i = 0; i < q.length; i++) d += q[i] * x[i];
          if (d > best[c]) best[c] = d;
        }
        z = logits(st.head, e).map((v, c) => v + NEAR_GAIN * best[c]);
      } else z = st.logits(this.raster(strokes, st.size));
      used = s;
      if (st.theta == null || s === this.stages.length - 1) break;
      let b = -Infinity, b2 = -Infinity;
      for (const v of z) {
        if (v > b) {
          b2 = b;
          b = v;
        } else if (v > b2) b2 = v;
      }
      if (b - b2 >= st.theta) break;
    }
    let idx = [...z.keys()];
    if (keep) {
      idx = idx.filter((c) => keep.has(this.classes[c]));
      if (!idx.length) {
        const out2 = [];
        out2.stage = used;
        return out2;
      }
    }
    const p = softmax(idx.map((c) => z[c]));
    const order = [...p.keys()].sort((a, b) => p[b] - p[a]).slice(0, 3);
    const out = order.map((i) => ({ char: this.classes[idx[i]], prob: p[i] }));
    out.stage = used;
    return out;
  }
  /** recognize() once teach() has run: the drawing against every taught example, in the last stage's feature space. */
  nearest(strokes, keep) {
    const last = this.stages.length - 1, st = this.stages[last];
    const q = unitOf(st.embed(this.raster(strokes, st.size)));
    const names = [...this.taught.keys()].filter((c) => !keep || keep.has(c));
    const out = [];
    if (names.length) {
      const sim = names.map((c) => {
        let b = -2;
        for (const e of this.taught.get(c)) {
          let d = 0;
          for (let i = 0; i < q.length; i++) d += q[i] * e[i];
          if (d > b) b = d;
        }
        return b;
      });
      const p = softmax(sim.map((v) => v * TEACH_SHARPNESS));
      for (const i of [...p.keys()].sort((a, b) => p[b] - p[a]).slice(0, 3)) out.push({ char: names[i], prob: p[i] });
    }
    out.stage = last;
    return out;
  }
  /**
   * TEACH: read symbols of your own from a few drawings of each, with no training. `examples` is
   * `{ name: [drawing, …] }` — names are any strings (a letter, 'star', an emoji), a drawing is strokes as for
   * recognize(). Each drawing is kept as what the last stage's network makes of it; from then on recognize() answers
   * AMONG THE TAUGHT NAMES ONLY, by the nearest example. Three drawings of each is a good start, five is better;
   * draw the variants people really use. `{ add: true }` keeps what was taught before (new drawings of a known name
   * are added to it). Returns { classes, n } or null (nothing usable). forget() goes back to the shipped classes.
   * Works best on an option whose last stage is the larger network (`accurate`, the default, or `fast`).
   */
  teach(examples, opts) {
    const run = (this.teaching || Promise.resolve()).then(() => this.learn(examples, opts));
    this.teaching = run.catch(() => {
    });
    return run;
  }
  async learn(examples, { add = false } = {}) {
    await this.ready;
    if (this.destroyed || !this.stages.length) return null;
    const taught = add && this.taught ? new Map([...this.taught].map(([c, list]) => [c, list.slice()])) : /* @__PURE__ */ new Map();
    for (const [name, list] of Object.entries(examples || {})) {
      for (const drawing of list || []) {
        const strokes = asStrokes(drawing);
        if (!strokes || !strokes.length) continue;
        const e = unitOf(await this.embedding(strokes));
        if (this.destroyed) return null;
        if (!taught.has(name)) taught.set(name, []);
        taught.get(name).push(e);
      }
    }
    if (!taught.size) {
      if (!add) this.taught = null;
      return null;
    }
    this.taught = taught;
    return { classes: [...taught.keys()], n: [...taught.values()].reduce((a, l) => a + l.length, 0) };
  }
  /** Drop everything teach() learned: recognize() reads the shipped classes again. */
  forget() {
    this.taught = null;
  }
  /** The last stage's (unit) embedding of drawn strokes — what the head reads. */
  async embedding(strokes) {
    strokes = asStrokes(strokes);
    if (!strokes || !strokes.length) throw new TypeError("MillirecCharCnn: embedding() needs at least one stroke");
    if (!finitePoints(strokes)) throw new TypeError("MillirecCharCnn: embedding() got a point that is not a finite number");
    await this.ready;
    if (this.destroyed || !this.stages.length) throw new Error(DESTROYED);
    this._planeFor = null;
    const st = this.stages[this.stages.length - 1];
    return st.embed(this.raster(strokes, st.size));
  }
  /**
   * PERSONALIZE: lean toward one player's hand from their own samples (`{ 'A': [strokes…], … }`); one of each already
   * helps. Two things, both in the last stage's feature space:
   *   - its head (a softmax over the frozen embedding) is refit on the samples, anchored to the shipped head with a pull
   *     of prior/n. The softmax is taken over the SAMPLED classes only, so they are told apart better without gaining on
   *     the letters the player has not saved;
   *   - from then on a class gains a bonus for looking like the player's closest sample of it (NEAR_GAIN).
   * Plain gradient descent on the mean cross-entropy: a few hundred steps over a few hundred samples is ~100 ms. While
   * a personal head is in place the cascade always runs to the last stage (the tiny head is the shipped one).
   * Returns { n, classes } or null (nothing usable). `depersonalize()` restores the shipped reading.
   */
  async personalize(samples, { steps = 250, lr = 0.5, prior = 0.1 } = {}) {
    await this.ready;
    if (this.destroyed || !this.stages.length) return null;
    const st = this.stages[this.stages.length - 1];
    const H0 = st.head0 || (st.head0 = st.head);
    const X = [], Y = [];
    for (const [cls, list] of Object.entries(samples || {})) {
      const c = this.classes.indexOf(cls);
      if (c < 0) continue;
      for (const drawing of list || []) {
        const strokes = asStrokes(drawing);
        if (!strokes || !strokes.length) continue;
        X.push(await this.embedding(strokes));
        Y.push(c);
      }
    }
    if (this.destroyed) return null;
    if (!X.length) {
      st.head = H0;
      st.near = null;
      this.personal = null;
      return null;
    }
    const head = { in: H0.in, out: H0.out, w: Float32Array.from(H0.w), bias: Float32Array.from(H0.bias) };
    const own = [...new Set(Y)], n = X.length, gW = new Float32Array(head.w.length), gB = new Float32Array(head.out);
    for (let step = 0; step < steps; step++) {
      gW.fill(0);
      gB.fill(0);
      for (let i = 0; i < n; i++) {
        const x = X[i], z = logits(head, x), p = softmax(own.map((c) => z[c]));
        for (let k = 0; k < own.length; k++) {
          const o = own[k], g = (p[k] - (o === Y[i] ? 1 : 0)) / n;
          if (!g) continue;
          gB[o] += g;
          const wb = o * head.in;
          for (let j = 0; j < head.in; j++) {
            const v = x[j];
            if (v > 0) gW[wb + j] += g * v;
          }
        }
      }
      const a = prior / n;
      for (let k = 0; k < head.w.length; k++) head.w[k] -= lr * (gW[k] + a * (head.w[k] - H0.w[k]));
      for (let o = 0; o < head.out; o++) head.bias[o] -= lr * (gB[o] + a * (head.bias[o] - H0.bias[o]));
    }
    st.head = head;
    st.near = X.map((x, i) => [Y[i], unitOf(x)]);
    this.personal = { n, classes: own.map((c) => this.classes[c]).sort() };
    return this.personal;
  }
  /** Let go of the models and kernels; recognize() and personalize() return null afterwards, embedding() throws. */
  destroy() {
    this.destroyed = true;
    this.stages = [];
    this.personal = null;
    this.taught = null;
    this._plane = null;
    this._planeFor = null;
  }
  depersonalize() {
    const st = this.stages[this.stages.length - 1];
    if (st && st.head0) {
      st.head = st.head0;
      st.near = null;
    }
    this.personal = null;
  }
};
if (typeof window !== "undefined" && false) window.MillirecCharCnn = MillirecCharCnnCore;

// src/here.js
var url = (import.meta.url || "").replace(/[?#].*$/, "");
var HERE = url.slice(0, url.lastIndexOf("/") + 1);
function nodeFileUrl(url2, spec) {
  const g = globalThis;
  const node = typeof g.process !== "undefined" && g.process.versions && g.process.versions.node && typeof g.Deno === "undefined" && typeof g.Bun === "undefined";
  if (url2.startsWith("file:") && node && typeof document === "undefined" && typeof WorkerGlobalScope === "undefined") {
    throw new Error(`millirec: cannot fetch ${url2} outside a browser \u2014 in Node, import the JSON instead: import x from '${spec}' with { type: 'json' }`);
  }
}

// src/options.js
var OPTIONS = ["accurate", "fast", "small", "digits", "digits-fast", "digits-small", "lowercase", "lowercase-fast", "lowercase-small", "all", "all-fast", "all-small"];
async function loadOption(name, { assetBase = HERE } = {}) {
  if (!OPTIONS.includes(name)) throw new Error(`millirec: no CNN option "${name}" (one of ${OPTIONS.join(", ")})`);
  const base = assetBaseOf(assetBase);
  const url2 = new URL(`options/${name}.json`, base).href;
  nodeFileUrl(url2, `millirec/char-cnn/options/${name}.json`);
  return fetchAsset(url2, { what: `the ${name} CNN option`, base, recognizer: "char-cnn" });
}
async function withOption(opts) {
  if (typeof opts === "string") opts = { option: opts };
  opts = opts || {};
  if (typeof fetch === "undefined") throw new Error("millirec: char-cnn needs fetch to load its model files");
  const assetBase = assetBaseOf(opts.assetBase || HERE);
  const preset = opts.stages ? {} : await loadOption(opts.option || "accurate", { assetBase });
  return { ...preset, ...opts, assetBase };
}

// src/char-cnn-core.js
var MillirecCharCnnCore2 = class extends MillirecCharCnnCore {
  /** opts: option (one of OPTIONS: 'accurate', 'fast', 'small', 'digits', 'lowercase', 'all', each set also -fast and -small; default 'accurate') or your own
   *  { classes, stages, kernel }, plus assetBase (default: this module's folder).
   *  A string is the option's name: create('fast') = create({ option: 'fast' }). */
  static async create(opts = {}) {
    return super.create(await withOption(opts));
  }
};
export {
  MillirecCharCnnCore2 as MillirecCharCnnCore,
  OPTIONS,
  loadOption
};

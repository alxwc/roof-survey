/* Roof terrace resident survey: generic renderer. Every word, image path and option lives in
   config.js (CONFIG), which index.html loads first. */

/* ------------------------------------------------------------------ */
/* State                                                                */

const STEPS = ["cover", "about", "usage", "rectangle", "layout", "style", "elements", "committee", "thoughts"];

const state = loadDraft() || freshState();

function freshState() {
  return {
    version: CONFIG.version,
    startedAt: new Date().toISOString(),
    step: 0,
    rectangleOrder: shuffle(CONFIG.rectangle.options.map((o) => o.key)),
    layoutOrder: shuffle(CONFIG.layouts.map((o) => o.key)),
    styleOrder: shuffle(CONFIG.styles.map((o) => o.key)),
    about: { name: "", unit: "", email: "" },
    usage: { frequency: null, stopped: "", values: [], valuesOther: "" },
    rectangle: null,
    layout: null,
    style: null,
    elements: Object.fromEntries(CONFIG.elements.map((e) => [e.key, null])),
    committee: "",
    thoughts: "",
    submitted: false,
  };
}

function shuffle(a) {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d.version === CONFIG.version ? d : null;
  } catch (e) {
    return null;
  }
}

function saveDraft() {
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(state));
  } catch (e) {
    /* storage unavailable; the survey still works without resume */
  }
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */

const $ = (sel, root = document) => root.querySelector(sel);
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const img = (path) => CONFIG.imageRoot + path;

// Timers and listeners a step sets up; cleared whenever the step changes.
let teardown = [];
function onLeave(fn) { teardown.push(fn); }

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of [].concat(children)) {
    if (c == null) continue;
    node.append(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return node;
}

function imageOrPlaceholder(src, alt, placeholderText, eager = false) {
  const wrap = el("figure", { class: "img" });
  const im = el("img", { src, alt, loading: eager ? "eager" : "lazy", decoding: "async", draggable: "false" });
  const ph = el("div", { class: "img-placeholder", "aria-hidden": "true" }, [
    el("span", { text: placeholderText || "Image coming" }),
  ]);
  im.addEventListener("error", () => {
    im.remove();
    wrap.classList.add("is-placeholder");
    ph.removeAttribute("aria-hidden");
    ph.setAttribute("role", "img");
    ph.setAttribute("aria-label", `${alt}. Image not yet available.`);
  });
  wrap.append(im, ph);
  return wrap;
}

function radio(name, value, checked, onchange) {
  return el("input", { type: "radio", name, value, checked, onchange });
}

function choiceRow(name, value, label, checked, onchange, extraClass = "") {
  return el("label", { class: `choice ${extraClass}`.trim() }, [
    radio(name, value, checked, onchange),
    el("span", { class: "choice-mark", "aria-hidden": "true" }),
    el("span", { class: "choice-text", text: label }),
  ]);
}

function optionalTag(text) {
  return el("span", { class: "optional", text });
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._h);
  toast._h = setTimeout(() => t.classList.remove("show"), 4200);
}

/* ------------------------------------------------------------------ */
/* Components                                                           */

// Crossfading, swipeable slideshow. Auto-advances unless reduced motion is
// set; pauses on any interaction; a visible pause/play button satisfies the
// "pause moving content" requirement.
function slideshow(slides, intervalMs) {
  const stage = el("div", { class: "show-stage" });
  const frames = slides.map((s, i) => {
    const f = el("div", { class: "show-slide" + (i === 0 ? " is-on" : ""), "aria-hidden": i === 0 ? "false" : "true" }, [
      imageOrPlaceholder(img(s.src), s.alt, `Rendering ${i + 1} coming`, i === 0),
    ]);
    stage.append(f);
    return f;
  });
  const caption = el("p", { class: "show-caption", "aria-live": "off" });
  const dots = el("div", { class: "dots", "aria-hidden": "true" }, slides.map((_, i) => el("span", { class: "dot" + (i === 0 ? " is-on" : "") })));
  let idx = 0;
  let playing = !reduceMotion() && slides.length > 1;
  let timer = null;

  const setIdx = (i, announce) => {
    idx = (i + slides.length) % slides.length;
    frames.forEach((f, j) => {
      f.classList.toggle("is-on", j === idx);
      f.setAttribute("aria-hidden", j === idx ? "false" : "true");
    });
    dots.querySelectorAll(".dot").forEach((d, j) => d.classList.toggle("is-on", j === idx));
    caption.setAttribute("aria-live", announce ? "polite" : "off");
    caption.textContent = `${idx + 1} of ${slides.length}. ${slides[idx].caption || ""}`.trim();
  };
  const schedule = () => {
    clearInterval(timer);
    if (playing) timer = setInterval(() => setIdx(idx + 1, false), intervalMs);
  };
  const pauseBtn = el("button", { type: "button", class: "arrow arrow-small", onclick: () => { playing = !playing; syncPause(); schedule(); } });
  const syncPause = () => {
    pauseBtn.textContent = playing ? "❚❚" : "▶";
    pauseBtn.setAttribute("aria-label", playing ? "Pause the slideshow" : "Play the slideshow");
  };
  const userGo = (i) => { playing = false; syncPause(); schedule(); setIdx(i, true); };

  const prev = el("button", { type: "button", class: "arrow", "aria-label": "Previous rendering", onclick: () => userGo(idx - 1) }, "‹");
  const next = el("button", { type: "button", class: "arrow", "aria-label": "Next rendering", onclick: () => userGo(idx + 1) }, "›");

  // Horizontal swipe; vertical scrolling stays with the page (touch-action: pan-y).
  let x0 = null, y0 = null;
  stage.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; });
  stage.addEventListener("pointerup", (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) userGo(idx + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener("pointercancel", () => { x0 = null; });

  setIdx(0, false);
  syncPause();
  schedule();
  onLeave(() => clearInterval(timer));
  document.addEventListener("visibilitychange", function vis() {
    if (!stage.isConnected) { document.removeEventListener("visibilitychange", vis); return; }
    if (document.hidden) clearInterval(timer); else schedule();
  });

  const controls = slides.length > 1
    ? el("div", { class: "show-foot" }, [prev, el("div", { class: "show-mid" }, [dots, caption]), next, pauseBtn])
    : el("div", { class: "show-foot" }, [el("div", { class: "show-mid" }, [caption])]);
  return el("div", { class: "show", role: "region", "aria-roledescription": "slideshow", "aria-label": "Renderings of the roof" }, [stage, controls]);
}

// Before/after comparison with a draggable handle. The handle is a
// role="slider" element: arrow keys move 5%, Page keys 25%, Home/End to ends.
function beforeAfter(item, labels) {
  let pct = 50;
  const before = imageOrPlaceholder(img(item.before), `${labels.before}: ${item.caption}`, "Photo of today coming");
  const after = imageOrPlaceholder(img(item.after), `${labels.after}: ${item.caption}`, "Concept render coming");
  before.classList.add("ba-layer", "ba-before");
  after.classList.add("ba-layer", "ba-after");
  const tagB = el("span", { class: "frame-tag frame-tag-today ba-tag-before", text: labels.before });
  const tagA = el("span", { class: "frame-tag ba-tag-after", text: labels.after });
  const handle = el("div", {
    class: "ba-handle", role: "slider", tabindex: "0",
    "aria-label": "Divider between today and the concept",
    "aria-valuemin": "0", "aria-valuemax": "100",
  }, [el("span", { class: "ba-grip", "aria-hidden": "true" }, "‹ ›")]);
  const box = el("div", { class: "ba" }, [before, after, tagB, tagA, handle]);

  const set = (v) => {
    pct = Math.max(0, Math.min(100, v));
    box.style.setProperty("--ba", `${pct}%`);
    handle.setAttribute("aria-valuenow", String(Math.round(pct)));
    handle.setAttribute("aria-valuetext", `${Math.round(pct)}% today, ${100 - Math.round(pct)}% concept`);
  };
  const fromEvent = (e) => {
    const r = box.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  // Mouse and pen drag at once. Touch waits for a clearly horizontal move so a
  // vertical scroll that starts on the image does not jump the divider.
  let dragging = false, pending = null;
  box.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && e.target !== handle && !handle.contains(e.target)) {
      pending = { x: e.clientX, y: e.clientY, id: e.pointerId };
      return;
    }
    dragging = true;
    box.setPointerCapture(e.pointerId);
    fromEvent(e);
  });
  box.addEventListener("pointermove", (e) => {
    if (pending && e.pointerId === pending.id) {
      const dx = e.clientX - pending.x, dy = e.clientY - pending.y;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        pending = null;
        dragging = true;
        box.setPointerCapture(e.pointerId);
      } else if (Math.abs(dy) > 8) {
        pending = null;
      }
    }
    if (dragging) fromEvent(e);
  });
  const end = () => { dragging = false; pending = null; };
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", end);
  handle.addEventListener("keydown", (e) => {
    const map = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -25, PageUp: 25 };
    if (e.key in map) { e.preventDefault(); set(pct + map[e.key]); }
    if (e.key === "Home") { e.preventDefault(); set(0); }
    if (e.key === "End") { e.preventDefault(); set(100); }
  });
  set(50);
  return el("figure", { class: "ba-wrap" }, [box, el("figcaption", { class: "hint", text: item.caption })]);
}

// Image choice cards for a single-choice question (rectangle, layout, style).
function imageCards({ name, legend, items, selected, onPick, noViewLabel, placeholder }) {
  const fs = el("fieldset", { class: "cards" }, [el("legend", { class: "visually-hidden", text: legend })]);
  for (const it of items) {
    const images = it.images || [];
    let media;
    if (images.length > 1) {
      media = carousel(it, images, placeholder);
    } else {
      media = imageOrPlaceholder(img(images[0] || ""), `${it.label}, rendering`, placeholder);
    }
    fs.append(
      el("label", { class: "card" }, [
        radio(name, it.key, selected === it.key, () => onPick(it.key)),
        el("span", { class: "card-body" }, [
          media,
          el("span", { class: "card-title" }, [el("span", { class: "choice-mark", "aria-hidden": "true" }), it.label]),
          el("span", { class: "card-text", text: it.blurb }),
          it.planKey ? el("span", { class: "card-key" }, [
            el("span", { class: "card-key-label", text: CONFIG.matrix.planKeyLabel }),
            ...it.planKey.map(([n, name]) => el("span", { class: "card-key-item" }, [el("b", { text: n }), " " + name])),
          ]) : null,
        ]),
      ])
    );
  }
  fs.append(choiceRow(name, "no-view", noViewLabel, selected === "no-view", () => onPick("no-view"), "choice-plain"));
  return fs;
}

// Swipeable carousel for an option with several views. The buttons sit inside the card's <label>, so their
// clicks call preventDefault: that stops the label from activating (and toggling) its radio.
function carousel(it, images, placeholder) {
  const caps = it.captions || [];
  const track = el("span", { class: "car-track" }, images.map((src, i) =>
    el("span", { class: "car-slide" }, [
      imageOrPlaceholder(img(src), `${it.label}: ${caps[i] || "view " + (i + 1)}`, placeholder),
      caps[i] ? el("span", { class: "car-cap", text: caps[i] }) : null,
    ])));
  const count = el("span", { class: "car-count", "aria-live": "polite", text: `1 / ${images.length}` });
  const dots = el("span", { class: "car-dots", "aria-hidden": "true" },
    images.map((_, i) => el("span", { class: "car-dot" + (i ? "" : " on") })));
  let cur = 0;
  const go = (i) => {
    cur = Math.max(0, Math.min(images.length - 1, i));
    track.scrollTo({ left: cur * track.clientWidth, behavior: "smooth" });
  };
  const btn = (cls, label, d) => el("button", {
    type: "button", class: "car-btn " + cls, "aria-label": `${label} view of ${it.label}`,
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); go(cur + d); },
  }, [d < 0 ? "‹" : "›"]);
  track.addEventListener("scroll", () => {
    const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    cur = i;
    count.textContent = `${i + 1} / ${images.length}`;
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i));
  }, { passive: true });
  return el("span", { class: "car" }, [track, btn("prev", "Previous", -1), btn("next", "Next", 1),
    el("span", { class: "car-meta" }, [dots, count])]);
}

/* ------------------------------------------------------------------ */
/* Section renderers                                                    */

function renderCover() {
  const c = CONFIG.cover;
  const sec = el("section", { class: "step step-cover", "aria-labelledby": "h-cover" }, [
    slideshow(CONFIG.coverImages, c.crossfadeMs),
    el("h1", { id: "h-cover", class: "display", text: c.heading }),
    el("p", { class: "lead", text: c.paragraph }),
    el("p", { class: "hint", text: c.meta }),
  ]);
  if (CONFIG.beforeAfter.length) {
    sec.append(
      el("h2", { class: "h-sub", text: c.beforeAfterHeading }),
      el("p", { class: "hint", text: c.beforeAfterHint }),
      ...CONFIG.beforeAfter.map((item) => beforeAfter(item, { before: c.beforeLabel, after: c.afterLabel }))
    );
  }
  return sec;
}

function textField({ id, label, tag, value, type = "text", attrs = {}, oninput, describedBy }) {
  const input = el("input", { type, id, ...attrs, "aria-describedby": describedBy, oninput });
  input.value = value || "";
  return el("div", { class: "field" }, [
    el("label", { for: id, class: "q" }, [label, tag]),
    input,
  ]);
}

function renderAbout() {
  const a = CONFIG.about;
  return el("section", { class: "step", "aria-labelledby": "h-about" }, [
    el("h2", { id: "h-about", text: a.heading }),
    el("p", { class: "hint", id: "about-note", text: a.note }),
    textField({
      id: "name", label: a.nameLabel, tag: el("span", { class: "required", text: a.required }), value: state.about.name,
      attrs: { autocomplete: "name", maxlength: 80, required: true, "aria-required": "true" },
      describedBy: "name-error",
      oninput: (e) => { state.about.name = e.target.value; clearError("name"); saveDraft(); },
    }),
    el("p", { class: "field-error", id: "name-error" }),
    textField({
      id: "unit", label: a.unitLabel, tag: el("span", { class: "required", text: a.required }), value: state.about.unit,
      attrs: { autocomplete: "off", autocapitalize: "characters", maxlength: 8, required: true, "aria-required": "true" },
      describedBy: "unit-error about-note",
      oninput: (e) => { state.about.unit = e.target.value.trim(); clearError("unit"); saveDraft(); },
    }),
    el("p", { class: "field-error", id: "unit-error" }),
    textField({
      id: "email", type: "email", label: a.emailLabel, tag: el("span", { class: "required", text: a.required }), value: state.about.email,
      attrs: { autocomplete: "email", inputmode: "email", maxlength: 120, autocapitalize: "off", spellcheck: "false", required: true, "aria-required": "true" },
      describedBy: "email-error",
      oninput: (e) => { state.about.email = e.target.value.trim(); clearError("email"); saveDraft(); },
    }),
    el("p", { class: "field-error", id: "email-error" }),
  ]);
}

function setError(id, msg) {
  const input = document.getElementById(id);
  const err = document.getElementById(`${id}-error`);
  if (input) input.setAttribute("aria-invalid", "true");
  if (err) err.textContent = msg;
  if (input) input.focus();
}
function clearError(id) {
  const input = document.getElementById(id);
  const err = document.getElementById(`${id}-error`);
  if (input) input.removeAttribute("aria-invalid");
  if (err) err.textContent = "";
}

function renderUsage() {
  const u = CONFIG.usage;
  const freq = el("fieldset", { class: "choices" }, [
    el("legend", { class: "q", text: u.frequencyLabel }),
    ...u.frequencyOptions.map((opt) =>
      choiceRow("frequency", opt, opt, state.usage.frequency === opt, () => { state.usage.frequency = opt; saveDraft(); })),
  ]);

  const otherWrap = el("div", { class: "field other-field" });
  const syncOther = () => {
    const on = state.usage.values.includes("other");
    otherWrap.hidden = !on;
  };
  const otherInput = el("input", {
    type: "text", id: "values-other", maxlength: 120,
    oninput: (e) => { state.usage.valuesOther = e.target.value; saveDraft(); },
  });
  otherInput.value = state.usage.valuesOther || "";
  otherWrap.append(el("label", { for: "values-other", class: "q q-small", text: u.otherLabel }), otherInput);

  const values = el("fieldset", { class: "choices chips", "aria-describedby": "values-hint" }, [
    el("legend", { class: "q", text: u.valuesLabel }),
    el("p", { class: "hint", id: "values-hint", text: u.valuesHint }),
    el("div", { class: "chip-grid" }, u.values.map((v) =>
      el("label", { class: "choice choice-check" }, [
        el("input", {
          type: "checkbox", name: "values", value: v.key, checked: state.usage.values.includes(v.key),
          onchange: (e) => {
            const set = new Set(state.usage.values);
            if (e.target.checked) set.add(v.key); else set.delete(v.key);
            state.usage.values = u.values.map((x) => x.key).filter((k) => set.has(k));
            saveDraft();
            syncOther();
            if (v.key === "other" && e.target.checked) otherInput.focus();
          },
        }),
        el("span", { class: "choice-mark choice-mark-box", "aria-hidden": "true" }),
        el("span", { class: "choice-text", text: v.label }),
      ]))),
    otherWrap,
  ]);
  syncOther();

  const ta = el("textarea", {
    id: "stopped", rows: 3, placeholder: u.stoppedPlaceholder,
    oninput: (e) => { state.usage.stopped = e.target.value; saveDraft(); },
  });
  ta.value = state.usage.stopped || "";

  return el("section", { class: "step", "aria-labelledby": "h-usage" }, [
    el("h2", { id: "h-usage", text: u.heading }),
    freq,
    el("div", { class: "field" }, [
      el("label", { for: "stopped", class: "q" }, [u.stoppedLabel, optionalTag(u.optional)]),
      ta,
    ]),
    values,
  ]);
}

function renderRectangle() {
  const s = CONFIG.rectangle;
  const items = state.rectangleOrder.map((k) => {
    const o = s.options.find((x) => x.key === k);
    return { key: o.key, label: o.name, blurb: o.text, images: [s.image(o)] };
  });
  return el("section", { class: "step", "aria-labelledby": "h-rect" }, [
    el("h2", { id: "h-rect", text: s.heading }),
    el("p", { class: "lead", text: s.lead }),
    imageCards({
      name: "rectangle", legend: s.heading, items, selected: state.rectangle,
      onPick: (k) => { state.rectangle = k; saveDraft(); },
      noViewLabel: s.noViewLabel, placeholder: "Rendering coming",
    }),
  ]);
}

// imagesFor(option) returns [{src, cap}] for the branch the resident is on (see surveyImages in config.js).
function renderPick(stepCfg, list, orderKey, stateKey, hid, imagesFor) {
  const items = state[orderKey].map((k) => list.find((x) => x.key === k)).filter(Boolean).map((o) => {
    const ims = imagesFor(o);
    const plan = ims.find((i) => i.key);
    return { ...o, images: ims.map((i) => i.src), captions: ims.map((i) => i.cap), planKey: plan ? plan.key : null };
  });
  const note = (stepCfg.branchNote || {})[state.rectangle];
  return el("section", { class: "step", "aria-labelledby": hid }, [
    el("h2", { id: hid, text: stepCfg.heading }),
    el("p", { class: "lead", text: stepCfg.lead }),
    note ? el("p", { class: "hint", text: note }) : null,
    el("p", { class: "nonbinding", text: stepCfg.nonBinding }),
    imageCards({
      name: stateKey, legend: stepCfg.heading, items, selected: state[stateKey],
      onPick: (k) => { state[stateKey] = k; saveDraft(); },
      noViewLabel: stepCfg.noViewLabel, placeholder: "Rendering coming",
    }),
  ]);
}

const renderLayout = () => renderPick(CONFIG.layoutStep, CONFIG.layouts, "layoutOrder", "layout", "h-layout",
  (o) => surveyImages(CONFIG.matrix.layoutViews, state.rectangle, o.key, CONFIG.matrix.layoutStyle));
const renderStyle = () => renderPick(CONFIG.styleStep, CONFIG.styles, "styleOrder", "style", "h-style", (o) => {
  const layout = CONFIG.layouts.some((l) => l.key === state.layout) ? state.layout : CONFIG.matrix.fallbackLayout;
  return surveyImages(CONFIG.matrix.styleViews, state.rectangle, layout, o.key);
});

function renderElements() {
  const e = CONFIG.elementsStep;
  const list = el("div", { class: "likert-list" });
  for (const item of CONFIG.elements) {
    const name = `el-${item.key}`;
    list.append(
      el("fieldset", { class: "likert" }, [
        el("legend", { class: "likert-label", text: item.label }),
        typeof ELEMENT_FILES !== "undefined" && ELEMENT_FILES.includes(item.key)
          ? el("img", { class: "likert-pic", src: img(e.imageRoot + item.key + ".jpg"), alt: "", loading: "lazy", decoding: "async" })
          : null,
        el("div", { class: "likert-row" }, e.scale.map((label, i) => {
          const v = i + 1;
          return el("label", { class: "likert-opt" }, [
            radio(name, String(v), state.elements[item.key] === v, () => { state.elements[item.key] = v; saveDraft(); }),
            el("span", { class: "likert-box" }, [
              el("span", { class: "likert-tick", "aria-hidden": "true" }),
              el("span", { class: "likert-text", text: label }),
            ]),
          ]);
        })),
      ])
    );
  }
  return el("section", { class: "step", "aria-labelledby": "h-elements" }, [
    el("h2", { id: "h-elements", text: e.heading }),
    el("p", { class: "lead", text: e.question }),
    list,
  ]);
}

function renderCommittee() {
  const c = CONFIG.committee;
  if (typeof state.committee !== "string") state.committee = "";
  const ta = el("textarea", {
    id: "committee-text", rows: 6, maxlength: 2000, "aria-describedby": "committee-hint",
    oninput: (e) => { state.committee = e.target.value; saveDraft(); },
  });
  ta.value = state.committee;
  return el("section", { class: "step", "aria-labelledby": "h-committee" }, [
    el("h2", { id: "h-committee", text: c.heading }),
    el("div", { class: "field" }, [
      el("label", { for: "committee-text", class: "q", text: c.question }),
      el("p", { class: "hint", id: "committee-hint", text: c.optional }),
      ta,
    ]),
  ]);
}

function renderThoughts() {
  const t = CONFIG.thoughts;
  const ta = el("textarea", { id: "thoughts", rows: 6, oninput: (e) => { state.thoughts = e.target.value; saveDraft(); } });
  ta.value = state.thoughts || "";
  return el("section", { class: "step", "aria-labelledby": "h-thoughts" }, [
    el("h2", { id: "h-thoughts", text: t.heading }),
    el("div", { class: "field" }, [
      el("label", { for: "thoughts", class: "q" }, [t.label, optionalTag(t.optional)]),
      ta,
    ]),
  ]);
}

function renderThanks() {
  const t = CONFIG.thanks;
  return el("section", { class: "step step-thanks", "aria-labelledby": "h-thanks" }, [
    el("h1", { id: "h-thanks", class: "display", text: t.heading }),
    el("p", { class: "lead", text: t.body }),
    el("button", { type: "button", class: "btn btn-quiet", onclick: () => { localStorage.removeItem(CONFIG.storageKey); location.reload(); } }, t.again),
  ]);
}

const RENDER = {
  cover: renderCover,
  about: renderAbout,
  usage: renderUsage,
  rectangle: renderRectangle,
  layout: renderLayout,
  style: renderStyle,
  elements: renderElements,
  committee: renderCommittee,
  thoughts: renderThoughts,
};

/* ------------------------------------------------------------------ */
/* Validation. Name, unit and email are required; single-choice design questions need a  */
/* pick (each has "No strong view"); unrated elements get one nudge.    */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
let elementsNudged = false;

function validate(stepKey) {
  if (stepKey === "about") {
    if (!state.about.name.trim()) { setError("name", CONFIG.about.nameError); return CONFIG.about.nameError; }
    if (!state.about.unit) { setError("unit", CONFIG.about.unitError); return CONFIG.about.unitError; }
    if (!state.about.email) { setError("email", CONFIG.about.emailMissing); return CONFIG.about.emailMissing; }
    if (!EMAIL_RE.test(state.about.email)) { setError("email", CONFIG.about.emailError); return CONFIG.about.emailError; }
  }
  const pick = 'Please pick one option, or "No strong view".';
  if (stepKey === "rectangle" && !state.rectangle) return pick;
  if (stepKey === "layout" && !state.layout) return pick;
  if (stepKey === "style" && !state.style) return pick;
  if (stepKey === "elements") {
    const missing = Object.values(state.elements).filter((v) => v == null).length;
    if (missing && !elementsNudged) { elementsNudged = true; return CONFIG.elementsStep.skipNudge(missing); }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Navigation                                                           */

const main = $("#main");
const btnBack = $("#btn-back");
const btnNext = $("#btn-next");

function show() {
  teardown.forEach((fn) => fn());
  teardown = [];
  elementsNudged = false;
  main.replaceChildren();
  $("#toast").classList.remove("show");
  if (state.submitted) {
    main.append(renderThanks());
    $("#footer-nav").hidden = true;
    setProgress(STEPS.length, STEPS.length);
    return;
  }
  $("#footer-nav").hidden = false;
  const key = STEPS[state.step];
  main.append(RENDER[key]());
  btnBack.hidden = state.step === 0;
  btnNext.textContent = state.step === 0 ? CONFIG.startLabel
    : state.step === STEPS.length - 1 ? CONFIG.thoughts.submit : "Continue";
  setProgress(state.step + 1, STEPS.length);
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

function setProgress(i, n) {
  $("#building-name").textContent = CONFIG.building;
  $("#step-label").textContent = CONFIG.stepLabel(i, n);
  const pct = Math.round((i / n) * 100);
  $("#progress").setAttribute("aria-valuenow", String(pct));
  $("#progress-fill").style.width = `${pct}%`;
}

btnBack.addEventListener("click", () => {
  if (state.step > 0) { state.step--; saveDraft(); show(); }
});

btnNext.addEventListener("click", async () => {
  const msg = validate(STEPS[state.step]);
  if (msg) { toast(msg); return; }
  if (state.step < STEPS.length - 1) {
    state.step++; saveDraft(); show();
  } else {
    await submit();
  }
});

/* ------------------------------------------------------------------ */
/* Submit                                                               */

function payload() {
  return {
    version: CONFIG.version,
    submittedAt: new Date().toISOString(),
    startedAt: state.startedAt,
    name: state.about.name.trim() || null,
    unit: state.about.unit || null,
    email: state.about.email || null,
    usage: {
      frequency: state.usage.frequency,
      stopped: state.usage.stopped,
      values: state.usage.values,
      valuesOther: state.usage.values.includes("other") ? state.usage.valuesOther : "",
    },
    rectangle: state.rectangle,
    rectangleOrder: state.rectangleOrder,
    layout: state.layout,
    layoutOrder: state.layoutOrder,
    style: state.style,
    styleOrder: state.styleOrder,
    elements: state.elements,
    committee: state.committee,
    thoughts: state.thoughts,
    userAgent: navigator.userAgent.slice(0, 120),
  };
}

async function submit() {
  btnNext.disabled = true;
  btnNext.textContent = "Sending";
  const sb = CONFIG.supabase || {};
  const data = payload();
  try {
    const res = sb.url
      ? await fetch(`${sb.url.replace(/\/+$/, "")}/rest/v1/${sb.table}`, {
          method: "POST",
          // Insert-only: the table's row-level security lets the anon key add a row and read nothing back.
          headers: { "Content-Type": "application/json", apikey: sb.anonKey, Authorization: `Bearer ${sb.anonKey}`, Prefer: "return=minimal" },
          body: JSON.stringify({ version: data.version, unit: data.unit, payload: data }),
        })
      : await fetch(CONFIG.endpoint || "submit", {
          method: "POST",
          // text/plain avoids a CORS preflight, which Apps Script cannot answer.
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(data),
        });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.submitted = true;
    saveDraft();
    btnNext.disabled = false;
    show();
  } catch (e) {
    toast("Could not send. Check your connection and try again; your answers are saved on this device.");
    btnNext.disabled = false;
    btnNext.textContent = CONFIG.thoughts.submit;
  }
}

show();

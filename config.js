/* Roof terrace resident survey: all copy, images, options and the submit endpoint.
   Loaded before survey.js (the generic renderer) and by ../review/ (the final-review page).
   Swap content here without touching index.html or survey.js. */

const R = "renders/survey/"; // under imageRoot

const CONFIG = {
  building: "Roof terrace survey",
  version: "2026-12-09-v6",

  // Where responses go, first match wins:
  //   1. supabase.url set: insert into the Supabase table (see supabase.sql; the key is the public anon key).
  //   2. endpoint set: POST to that URL (the Google Apps Script alternative in README.md).
  //   3. neither: the local dev server (POST ./submit).
  supabase: { url: "", anonKey: "", table: "roof_survey_responses" },
  endpoint: "",

  // Image paths below are relative to imageRoot, which is relative to app/roof/survey/.
  imageRoot: "",

  /* 1. Cover ------------------------------------------------------------ */
  cover: {
    heading: "Roof Terrace Improvement Survey",
    paragraph:
      "We're a few of your neighbours on the roof committee, and we think the roof could be a much nicer place to spend time. " +
      "The pictures here are early ideas, not decisions. Before anything goes further, we'd like to hear from every household: " +
      "how you use the roof today, what you'd change, and what would get you up there more often. " +
      "There are no wrong answers, so tell us what you'd actually like.",
    meta: "About five minutes. Your answers save on this device as you go.",
    crossfadeMs: 6500,
    beforeAfterHeading: "Same view, today and one idea",
    beforeAfterHint: "Drag the handle, or focus it and use the arrow keys.",
    beforeLabel: "Today",
    afterLabel: "Concept",
  },
  coverImages: [
    { src: R + "cover-1.jpg", alt: "Rendering of the lounge strip along the south railing: two sofa groups with low tables under a large square umbrella, trees in planters on the left, the skyline beyond the glass rail", caption: "The lounge strip as sofa groups under shade" },
    { src: R + "cover-2.jpg", alt: "Rendering of the dining area seen across the sedum bed: three wooden tables under a dark slatted pergola with woven lanterns and heaters, planters between the tables", caption: "Dining under a pergola by the grill" },
    { src: R + "cover-3.jpg", alt: "Rendering of the west end paved and furnished: two sofas around a gas fire table, a second sofa group behind it, copper-toned planters with trees and grasses, dining tables under umbrellas to the right", caption: "The planted rectangle as a paved fire-table lounge" },
    { src: R + "cover-4.jpg", alt: "Rendering of the terrace at dusk: string lights and lanterns under the pergola, lit planters, a fire table near the railing and under-bench lighting along the parapet", caption: "The roof after dark, with lighting and fire" },
  ],
  beforeAfter: [
    {
      before: R + "before-after/V4-today.jpg",
      after: R + "before-after/V4-after.jpg",
      caption: "The dining area and the west end. Left of the handle is the roof today; right is one idea, with the planted bed paved and furnished.",
    },
  ],

  /* 2. About you -------------------------------------------------------- */
  about: {
    heading: "About you",
    nameLabel: "Your name",
    unitLabel: "Unit number",
    emailLabel: "Email",
    required: "Required",
    note: "Your unit lets us count one response per home. Your name and email are only so the committee can follow up, and results are shared as totals, never by unit.",
    nameError: "Enter your name to continue.",
    unitError: "Enter your unit number to continue.",
    emailMissing: "Enter your email to continue.",
    emailError: "That email does not look complete.",
  },

  /* 3. Roof use --------------------------------------------------------- */
  usage: {
    heading: "How you use the roof now",
    frequencyLabel: "In the warmer months, when the roof is in season, about how often do you go up?",
    frequencyOptions: ["Never", "Once or twice a month", "About once a week", "Several times a week"],
    stoppedLabel: "If you went up less than you would like, what stopped you?",
    stoppedPlaceholder: "Too hot, nowhere comfortable to sit, nothing to do up there, did not think of it...",
    valuesLabel: "What do you value most about the roof today?",
    valuesHint: "Pick any that apply.",
    values: [
      { key: "views", label: "Views" },
      { key: "sun", label: "Sun" },
      { key: "pool", label: "Pool" },
      { key: "grilling", label: "Grilling" },
      { key: "quiet", label: "Quiet" },
      { key: "socialising", label: "Socialising" },
      { key: "other", label: "Other" },
    ],
    otherLabel: "What else do you value?",
    optional: "Optional",
  },

  /* 4. The planted rectangle (shuffled per respondent) ------------------ */
  rectangle: {
    heading: "The planted rectangle",
    lead: "The 17 by 45 foot sedum bed at the west end is the roof's largest single open area. Here are four things that could happen to it. Pick the one you would most like.",
    noViewLabel: "No strong view",
    image: (o) => `${R}rectangle/${o.key}.jpg`,
    options: [
      { key: "keep", name: "Keep it as it is", text: "The sedum stays as planted. Keeps the green view and a cooler surface; the area stays something to look at rather than use." },
      { key: "turf", name: "Replace it with artificial turf", text: "A flat lawn for games, kids and yoga. Removes the planted view, and turf runs much hotter than planting in summer sun." },
      { key: "pave", name: "Pave it to match and furnish it", text: "Paving like the rest of the roof, furnished as separate conversation areas: a fire-table sofa group and a second lounge behind it, divided by copper-toned planters. Adds usable floor; the planting goes for good." },
      { key: "deck", name: "Build a raised deck over it", text: "A wood platform on top, furnished like the turf option with a lounge group and a row of chaises, with no roof-membrane work. Covers the planting while it is in place." },
    ],
  },

  /* 5. Layout (shuffled). Images come from the branch matrix below: they follow the
        resident's rectangle pick. */
  layoutStep: {
    heading: "Layout: where things go",
    lead: "Each option arranges seating, dining and shade differently. This is about arrangement only; style comes next.",
    nonBinding: "Nothing here is binding. Your pick tells the committee which ideas to develop further.",
    noViewLabel: "No strong view",
    // Shown under the lead when the resident picked a replacement for the planted rectangle.
    branchNote: {
      turf: "The pictures show the west end with the lawn you picked.",
      pave: "The pictures show the west end paved and furnished, as you picked.",
      deck: "The pictures show the west end with the raised deck you picked.",
    },
  },
  layouts: [
    { key: "a", label: "Rooms along the railing", blurb: "The lounge strip becomes three separate rooms (a spot for two, a sofa group for six, a fire room); dining stays by the grill at tables for eight, six and four under umbrellas." },
    { key: "b", label: "Covered dining by the grill", blurb: "Dining stays next to the grills, at tables for eight, six and four under a new slatted pergola with heaters and big woven lanterns; the railing side becomes one long lounge of sofas, a fire table and daybeds." },
  ],

  /* 6. Style (shuffled). Images follow the rectangle pick and the layout pick. */
  styleStep: {
    heading: "Style: how it looks and feels",
    lead: "The same roof in different materials and colours. Pick the one you would most like to see, whatever layout you chose.",
    nonBinding: "Non-binding, like the layout question.",
    noViewLabel: "No strong view",
  },
  styles: [
    { key: "warm-teak", label: "Warm teak", blurb: "Honey-toned teak, oatmeal and sand cushions, bronze metal, olive trees in corten planters. Bright and natural by day." },
    { key: "evening-bronze", label: "Evening bronze", blurb: "Dark bronze frames, slate and charcoal cushions, wool throws, warm low lighting. Made for the evening." },
  ],

  /* 7. Elements: five-point scale per item ------------------------------ */
  elementsStep: {
    imageRoot: R + "elements/",   // <key>.jpg, shown when matrix.js lists the key in ELEMENT_FILES
    heading: "What would make the roof better?",
    question: "How much would this improve your rooftop experience?",
    scale: ["Not at all", "A little", "Somewhat", "A lot", "Essential"],
    skipNudge: (n) => `${n} ${n === 1 ? "item is" : "items are"} not rated yet. Rate ${n === 1 ? "it" : "them"}, or tap Continue again to skip.`,
  },
  elements: [
    { key: "heaters", label: "Heaters for cooler months" },
    { key: "fire-tables", label: "Gas fire tables" },
    { key: "shade", label: "Shade (sails or umbrellas)" },
    { key: "tables-6", label: "Tables for six" },
    { key: "tables-4", label: "Tables for four" },
    { key: "tables-2", label: "Tables for two" },
    { key: "sofas", label: "Sofas and lounge groups" },
    { key: "daybeds", label: "Daybeds" },
    { key: "planting", label: "More planting" },
    { key: "lighting", label: "Evening lighting" },
  ],

  /* 9. Committee -------------------------------------------------------- */
  committee: {
    heading: "The roof committee",
    question: "If you're interested in joining the roof committee, please explain why you're interested and why you feel you would be a good fit.",
    optional: "Optional. Leave blank if you're not interested.",
  },

  /* 10. General thoughts ------------------------------------------------ */
  thoughts: {
    heading: "Anything else?",
    label: "General thoughts on the roof, the ideas here, or this survey",
    optional: "Optional",
    submit: "Send my answers",
  },

  thanks: {
    heading: "Thank you",
    body: "Your answers are in. We do not show running totals, so nobody is nudged by what others picked. The committee will share the results and its reasoning with every resident once the survey closes.",
    again: "Start a new response on this device",
  },

  /* Branch images: every layout x style frame exists once per rectangle outcome, as
     <rectangle>/<layout>/<style>/<view>.jpg under matrix.root. matrix.js (generated) lists the files
     that exist. The layout question shows each layout in layoutStyle; the style question shows each
     style on the layout the resident picked (fallbackLayout if they had no view). */
  matrix: {
    root: R + "m/",
    layoutStyle: "warm-teak",
    fallbackLayout: "a",
    layoutViews: ["est", "plan", "lounge", "rect", "dining", "dusk"],
    styleViews: ["est", "lounge", "dining", "dusk"],
    showsBed: ["est", "plan", "rect", "dining", "dusk"],   // views where the rectangle is in frame
    planKeyLabel: "On the floor plan:",
    bedName: { keep: "the planted bed", turf: "lawn with lounge chairs and chaises", pave: "paved, with a fire-table group and a second lounge", deck: "raised deck with lounge chairs and chaises" },
    captions: {
      est: "from the south-west corner", plan: "floor plan, north at the top", lounge: "the lounge strip", dining: "the dining area", dusk: "at dusk",
      rect: { keep: "across the planted area", turf: "across the lawn", pave: "across the paved west end", deck: "across the deck" },
    },
  },

  startLabel: "Start the survey",
  stepLabel: (i, n) => `Part ${i} of ${n}`,
  storageKey: "roof-survey-draft",
};

/* The images for one option: [{src, cap}] for the given views on a rectangle outcome, layout and style.
   A view that shows the rectangle is dropped when its frame for that outcome does not exist, so a
   resident who picked paving is never shown the planted bed; other views fall back to the as-is frame. */
function surveyImages(views, rect, layout, style) {
  const m = CONFIG.matrix;
  const have = new Set(typeof MATRIX_FILES === "undefined" ? [] : MATRIX_FILES);
  const r = !rect || rect === "no-view" ? "keep" : rect;
  const out = [];
  for (const v of views) {
    const file = (rr) => (v === "plan" ? `${rr}/${layout}/plan.jpg` : `${rr}/${layout}/${style}/${v}.jpg`);
    let f = file(r);
    if (!have.has(f)) {
      if (r !== "keep" && m.showsBed.includes(v)) continue;
      f = file("keep");
      if (!have.has(f)) continue;
    }
    const item = { src: m.root + f, cap: v === "rect" ? m.captions.rect[r] : m.captions[v] };
    if (v === "plan" && typeof PLAN_LEGEND !== "undefined" && PLAN_LEGEND[layout]) {
      item.key = PLAN_LEGEND[layout].map(([n, name]) => [n, name === "__bed__" ? m.bedName[r] : name]);
    }
    out.push(item);
  }
  return out;
}

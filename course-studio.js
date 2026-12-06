/* Design studio briefs (R8). A classic script: it defines the STUDIO_BRIEFS global and
   must load after the course files (it points at lessons and scenes by id) and before
   course-quizzes.js. Every stage is checked deterministically against the reference
   below; there is no free text and nothing is sent anywhere.

   Stage shapes (see studio.js for the scoring):
     requirements  pick 3 of the six promises
     numbers       type estimates; a hit is within a factor of 3 of `ref`
     boxes         tap components onto a canvas and draw arrows between them
     bottleneck / tradeoffs / failure   one question with four reasoned options
   `after` is the lesson that unlocks the brief; `sceneTitle` names its step that holds the reference scene (by title, because the app injects quiz steps and shifts indexes). */
var STUDIO_BRIEFS = [];
(function () {
  function C(t, ok, why) { return { t: t, ok: !!ok, why: why || "" }; }

  STUDIO_BRIEFS.push({
    id: "url-shortener",
    title: "Design a URL shortener",
    after: "design-url-shortener",
    sceneTitle: "The finished design",
    brief: "Build a service like bit.ly: paste a long URL, get a short one, and anyone who opens it is redirected. Redirects must be fast and almost never fail.",
    stages: {
      requirements: {
        title: "What must it promise?",
        prompt: "Every design starts with promises, not boxes. Pick the three that matter most for a link shortener.",
        options: [
          { id: "latency", label: "Low latency" },
          { id: "throughput", label: "High throughput" },
          { id: "availability", label: "Availability" },
          { id: "durability", label: "Durability" },
          { id: "consistency", label: "Strong consistency" },
          { id: "cost", label: "Lowest cost" }
        ],
        ref: ["latency", "availability", "durability"],
        notes: {
          latency: "A redirect sits in front of every page view, so it has to be fast.",
          availability: "A broken short link breaks every place it was shared.",
          durability: "A created link must never vanish; the long URL cannot be recovered from the code.",
          throughput: "Real, but the numbers in the next stage are modest; it is a sizing question, not a promise to rank.",
          consistency: "A brand-new link may take a moment to show up everywhere; nobody is hurt by that.",
          cost: "Always a constraint, but it does not decide this design the way the other three do."
        }
      },
      numbers: {
        title: "Put numbers on it",
        prompt: "Work it out on paper, then type your estimates. A number counts as a hit within a factor of 3.",
        given: [
          "100 million new links a month.",
          "Each link is opened about 100 times, spread over its life.",
          "Peak traffic is about 3 times the average.",
          "Links are kept 5 years, at about 500 bytes each."
        ],
        fields: [
          { id: "writes", label: "New links per second", unit: "per second", ref: 40,
            work: "100,000,000 ÷ (30 × 86,400 s) ≈ 40 a second." },
          { id: "peak", label: "Peak redirects per second", unit: "per second", ref: 12000,
            work: "40 × 100 reads per write ≈ 4,000 a second on average, and about 3 × that at peak: 12,000." },
          { id: "storage", label: "Storage after 5 years", unit: "TB", ref: 3,
            work: "100 million × 12 × 5 = 6 billion links; × 500 bytes ≈ 3 TB." }
        ]
      },
      boxes: {
        title: "Draw the boxes",
        prompt: "Tap the parts your design needs, then draw an arrow wherever one part talks to another. The people clicking links are already on the canvas.",
        palette: [
          { id: "app", label: "API servers", role: "need",
            note: "Stateless servers answer both create and redirect.",
            ent: { type: "block", x: 0, y: -4, color: "blue", glyph: "server", label: ["API", "Servers"] } },
          { id: "cache", label: "Cache", role: "need",
            note: "100 reads for every write: a code → URL cache absorbs about 90% of redirects.",
            ent: { type: "block", x: -12, y: -4, color: "green", glyph: "zap", label: ["Cache"], sub: "code → URL" } },
          { id: "kv", label: "Key–value store", role: "need",
            note: "Every query is “get this one code”, and 3 TB must spread across machines.",
            ent: { type: "db", x: 12, y: -4, r: 1.6, glyph: "database", label: "key–value store" } },
          { id: "ids", label: "ID blocks", role: "need",
            note: "A counter service hands each server a block of ids, so codes never collide.",
            ent: { type: "block", x: -7, y: 10, color: "yellow", glyph: "hash", s: 3.4, h: 34, label: ["ID", "Blocks"] } },
          { id: "stream", label: "Click stream", role: "need",
            note: "Click events go on a stream so counting never slows a redirect.",
            ent: { type: "block", x: 8, y: 10, color: "orange", glyph: "waves", s: 3.4, h: 34, label: ["Click", "Stream"] } },
          { id: "counts", label: "Click counts", role: "need",
            note: "A consumer adds the events into per-link counts every few seconds.",
            ent: { type: "db", x: 16, y: 10, r: 1.6, glyph: "chart", label: "click counts" } },
          { id: "lb", label: "Load balancer", role: "ok",
            note: "Reasonable: stateless servers sit behind one. The reference folds it into the API servers.",
            ent: { type: "block", x: -12, y: -12, color: "blue", glyph: "balancer", label: ["Load", "Balancer"] } },
          { id: "sql", label: "Single SQL database", role: "skip",
            note: "Fine for version one, but it will not spread 3 TB of one-key lookups; a key–value store fits.",
            ent: { type: "db", x: 12, y: 4, r: 1.6, glyph: "database", label: "SQL database" } },
          { id: "search", label: "Search index", role: "skip",
            note: "Nothing here searches by text; every lookup is by code.",
            ent: { type: "block", x: -16, y: 4, color: "violet", glyph: "search", label: ["Search", "Index"] } },
          { id: "mq", label: "Queue for new links", role: "skip",
            note: "Only about 40 creates a second; nobody waits long enough to need a queue.",
            ent: { type: "block", x: 0, y: 4, color: "orange", glyph: "waves", label: ["Create", "Queue"] } },
          { id: "cdn", label: "CDN", role: "skip",
            note: "Every redirect is a tiny per-link answer. The cache already takes the load.",
            ent: { type: "block", x: 12, y: -12, color: "teal", glyph: "globe", label: ["CDN"] } }
        ],
        links: [["app", "cache"], ["app", "kv"], ["app", "ids"], ["app", "stream"], ["stream", "counts"]]
      },
      bottleneck: {
        title: "Find the bottleneck",
        q: "At 12,000 redirects a second, what do you worry about first?",
        choices: [
          C("Reads: 100 of them for every write", true, "With 12,000 reads against 40 writes a second, reads are the load. That is why the cache comes first."),
          C("Writes from people creating links", false, "Only about 40 a second, which one small store handles without effort."),
          C("The 3 TB being too big for any database", false, "Key–value stores spread it by hashing the code. Size is a sharding job, not a blocker."),
          C("Generating a unique code each time", false, "A counter hands out blocks of ids, so most codes need no coordination at all.")
        ]
      },
      tradeoffs: {
        title: "Weaken one promise",
        q: "Which promise do you weaken on purpose?",
        choices: [
          C("Click counts may lag", true, "Counting is a by-product. Taking it off the redirect path costs a little freshness and protects speed."),
          C("Redirects may fail now and then", false, "The redirect is the product. Availability is one of the promises you protect."),
          C("A brand-new link may be lost if a server crashes", false, "A lost link breaks every share. Durability stays strong."),
          C("Redirects may take a second", false, "Slow redirects hurt every page that links through you. Latency stays strong.")
        ]
      },
      failure: {
        title: "Plan for failure",
        q: "Every cache server restarts at once. What should happen?",
        choices: [
          C("Redirects fall back to the store", true, "The store holds every link. Misses are slower, and a short TTL plus a warm-up avoids a stampede."),
          C("Redirects return errors until every cache server is back up", false, "The cache is a copy. Treating it as the source of truth makes it a single point of failure."),
          C("Unknown codes get a permanent 404", false, "A cold cache does not mean the link is gone. Only the store can say that."),
          C("Click events are used to rebuild links", false, "Click events hold counts, not destinations.")
        ]
      }
    },
    decisions: [
      { q: "Codes", d: "Scrambled counter, base 62", b: "Unique with no checks" },
      { q: "Read path", d: "Cache + 302", b: "100 reads per write" },
      { q: "Storage", d: "Key–value, hash-partitioned", b: "One-key lookups, 3 TB" },
      { q: "Clicks", d: "Events on a stream", b: "Off the critical path" },
      { q: "Abuse", d: "Limits, checks, expiry", b: "Protect the domain" }
    ],
    reflect: [
      "I missed a part the reference needs",
      "I drew something the reference leaves out",
      "I would rank the promises differently"
    ]
  });
})();

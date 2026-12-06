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
        crowd: "people clicking links", entry: "app",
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
            ent: { type: "block", x: -12, y: -11, color: "blue", glyph: "balancer", label: ["Load", "Balancer"] } },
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
            ent: { type: "block", x: 12, y: -11, color: "teal", glyph: "globe", label: ["CDN"] } }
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

  /* ---------------- news feed ---------------- */
  STUDIO_BRIEFS.push({
    id: "news-feed",
    title: "Design a news feed",
    after: "design-news-feed",
    sceneTitle: "The finished design",
    brief: "A social app where people follow each other. The home screen shows recent posts from everyone you follow, newest first. Opening it must feel instant, and a new post may take a few seconds to reach followers.",
    stages: {
      requirements: {
        title: "What must it promise?",
        prompt: "Pick the three promises that shape this feed most.",
        options: [
          { id: "latency", label: "Low latency" },
          { id: "throughput", label: "High throughput" },
          { id: "availability", label: "Availability" },
          { id: "durability", label: "Durability" },
          { id: "consistency", label: "Strong consistency" },
          { id: "cost", label: "Lowest cost" }
        ],
        ref: ["latency", "throughput", "availability"],
        notes: {
          latency: "The feed is the home screen, and the brief says it must feel instant.",
          throughput: "Tens of thousands of feed loads a second, each far heavier than a post, is what the design is sized around.",
          availability: "If the feed will not load, the app looks broken to everyone.",
          durability: "Posts must be kept, but feed lists are derived data that can be rebuilt, so it is not what shapes this design.",
          consistency: "Eventual is fine here. A post that shows up five seconds late harms nobody.",
          cost: "Always a constraint. It does not decide the design the way the three above do."
        }
      },
      numbers: {
        title: "Put numbers on it",
        prompt: "Work it out on paper, then type your estimates. A number counts as a hit within a factor of 3.",
        given: [
          "200 million people open the feed about 10 times a day.",
          "They write 50 million posts a day.",
          "A typical person follows 200 accounts.",
          "Assume the load is spread evenly over the day."
        ],
        fields: [
          { id: "reads", label: "Feed loads per second", unit: "per second", ref: 23000,
            work: "200 million × 10 = 2 billion a day ÷ 86,400 s ≈ 23,000 a second." },
          { id: "writes", label: "New posts per second", unit: "per second", ref: 600,
            work: "50,000,000 ÷ 86,400 s ≈ 580, about 600 a second." },
          { id: "pull", label: "Lookups per second if every feed is built on read", unit: "per second", ref: 4600000,
            work: "23,000 loads a second × 200 followed accounts ≈ 4.6 million lookups a second." }
        ]
      },
      boxes: {
        title: "Draw the boxes",
        prompt: "Tap the parts your design needs, then draw an arrow wherever one part talks to another. The people opening the app are already on the canvas.",
        crowd: "people opening the feed", entry: "api",
        palette: [
          { id: "api", label: "API servers", role: "need",
            note: "Stateless servers take posts and answer feed reads.",
            ent: { type: "block", x: 0, y: -4, color: "blue", glyph: "server", label: ["API", "Servers"] } },
          { id: "feeds", label: "Feed lists", role: "need",
            note: "A ready-made list of post ids per person turns a feed load into one read.",
            ent: { type: "block", x: -12, y: -4, color: "green", glyph: "zap", label: ["Feed", "Lists"] } },
          { id: "posts", label: "Post store", role: "need",
            note: "One copy of every post, so an edit or delete happens in one place.",
            ent: { type: "db", x: 12, y: -4, r: 1.6, glyph: "database", label: "post store" } },
          { id: "jobs", label: "Fan-out queue", role: "need",
            note: "A queue lets a post return at once while delivery to followers happens behind it.",
            ent: { type: "block", x: 0, y: 9, color: "orange", glyph: "waves", s: 3.4, h: 34, label: ["Fan-out", "Queue"] } },
          { id: "workers", label: "Fan-out workers", role: "need",
            note: "Workers add each new post id to every active follower's list.",
            ent: { type: "block", x: -12, y: 9, color: "yellow", glyph: "cpu", label: ["Fan-out", "Workers"] } },
          { id: "graph", label: "Follow graph", role: "need",
            note: "Workers must look up who follows the author.",
            ent: { type: "db", x: 12, y: 9, r: 1.6, glyph: "share", label: "follow graph" } },
          { id: "lb", label: "Load balancer", role: "ok",
            note: "Reasonable in front of stateless servers. The reference folds it into the API servers.",
            ent: { type: "block", x: -7, y: -11, color: "blue", glyph: "balancer", label: ["Load", "Balancer"] } },
          { id: "celeb", label: "Celebrity timelines", role: "ok",
            note: "Reasonable: the hybrid pulls the few very large accounts at read time. The reference reads them from the post store.",
            ent: { type: "block", x: 12, y: -11, color: "violet", glyph: "user", label: ["Celebrity", "Timelines"] } },
          { id: "sql", label: "One SQL join for feeds", role: "skip",
            note: "Joining 200 authors on every load is the pull model's cost, repeated 23,000 times a second.",
            ent: { type: "db", x: 0, y: 19, r: 1.6, glyph: "database", label: "SQL join" } },
          { id: "search", label: "Search index", role: "skip",
            note: "Nothing in this brief searches by text.",
            ent: { type: "block", x: -18, y: 4, color: "violet", glyph: "search", label: ["Search", "Index"] } },
          { id: "cdn", label: "CDN", role: "skip",
            note: "Every feed is personal, so there is nothing shared to cache at the edge.",
            ent: { type: "block", x: 20, y: 4, color: "teal", glyph: "globe", label: ["CDN"] } }
        ],
        links: [["api", "feeds"], ["api", "jobs"], ["jobs", "workers"], ["workers", "feeds"], ["workers", "graph"], ["api", "posts"]]
      },
      bottleneck: {
        title: "Find the bottleneck",
        q: "Building each feed when it is opened would take 4.6 million lookups a second. Where is the real problem?",
        choices: [
          C("The costly work sits on the path that runs 40 times more often", true, "Reads outnumber posts about 40 to 1, so the work belongs on the write side, done once per post."),
          C("Posts are written too often for one store", false, "About 600 writes a second is small. The writes are not the problem."),
          C("People follow too few accounts to fill a feed", false, "Two hundred accounts is plenty. The cost comes from visiting all of them."),
          C("The follow graph is too large to store", false, "Edges are small and shard well. Size is not what hurts here.")
        ]
      },
      tradeoffs: {
        title: "Weaken one promise",
        q: "Which promise do you weaken on purpose?",
        choices: [
          C("A new post may appear a few seconds late", true, "Delivery runs behind a queue. A little delay buys a feed that opens with one read."),
          C("Feeds may sometimes fail to load", false, "The feed is the product. Availability stays strong."),
          C("Posts may be lost if a worker crashes", false, "Posts are the source of truth and cannot be rebuilt. Durability stays strong."),
          C("Opening the feed may take a few seconds", false, "Instant opening is the brief's first promise. Latency stays strong.")
        ]
      },
      failure: {
        title: "Plan for failure",
        q: "A bad deploy wipes the whole feed cache. What should happen?",
        choices: [
          C("Rebuild lazily from posts when each person opens the app", true, "Posts and the follow graph are the source of truth. Lazy, capped rebuilds avoid a stampede."),
          C("Rebuild every feed at once so nobody ever waits", false, "Millions of rebuilds at the same moment would knock over the post store."),
          C("Show everyone an empty feed until an engineer restores a backup", false, "Feed lists are derived data. Nothing is lost, and waiting for a manual restore is needless downtime."),
          C("Stop accepting new posts until the cache is warm again", false, "Posts go to the post store, not the cache, so writes can carry on.")
        ]
      }
    },
    decisions: [
      { q: "Building feeds", d: "On write (push)", b: "Reads are about 40 times more common" },
      { q: "Celebrities", d: "Pull, merged at read", b: "50 million writes per post is too many" },
      { q: "Feed entries", d: "Post ids, capped", b: "One copy of each post" },
      { q: "Idle users", d: "No fan-out; rebuild on return", b: "Unread lists cost memory" },
      { q: "Scrolling", d: "Cursors", b: "New posts would shift page numbers" }
    ],
    reflect: [
      "I missed a part the reference needs",
      "I drew something the reference leaves out",
      "I would rank the promises differently"
    ]
  });

  /* ---------------- chat ---------------- */
  STUDIO_BRIEFS.push({
    id: "chat",
    title: "Design a chat app",
    after: "design-chat",
    sceneTitle: "The finished design",
    brief: "One-to-one and small-group chat like WhatsApp. Messages arrive instantly when the other person is online, wait when they are not, and show up on all of their devices. No message may be lost, and each must appear once, in order.",
    stages: {
      requirements: {
        title: "What must it promise?",
        prompt: "Pick the three promises that matter most for chat.",
        options: [
          { id: "latency", label: "Low latency" },
          { id: "throughput", label: "High throughput" },
          { id: "availability", label: "Availability" },
          { id: "durability", label: "Durability" },
          { id: "consistency", label: "Strong consistency" },
          { id: "cost", label: "Lowest cost" }
        ],
        ref: ["durability", "consistency", "latency"],
        notes: {
          durability: "No message may be lost, so each is stored before anyone is told it was sent.",
          consistency: "Order and exactly-once are consistency promises: the server decides the order, not the phones.",
          latency: "Under about 200 ms when both people are online, but never at the cost of the two above.",
          availability: "Important, and reconnect plus sync handle the gaps. The brief ranks trust above it.",
          throughput: "About 23,000 small messages a second is modest. Open connections are the unusual number.",
          cost: "Always a constraint. It does not shape the design the way the other three do."
        }
      },
      numbers: {
        title: "Put numbers on it",
        prompt: "Work it out on paper, then type your estimates. A number counts as a hit within a factor of 3.",
        given: [
          "50 million people use it a day and send 40 messages each.",
          "A message is about 200 bytes.",
          "A gateway server can hold about 200,000 open connections.",
          "At peak, 20 million people are connected."
        ],
        fields: [
          { id: "rate", label: "Messages per second", unit: "per second", ref: 23000,
            work: "50 million × 40 = 2 billion a day ÷ 86,400 s ≈ 23,000 a second." },
          { id: "storage", label: "Message storage per year", unit: "TB", ref: 150,
            work: "2 billion × 200 bytes = 400 GB a day; × 365 ≈ 146 TB." },
          { id: "gateways", label: "Gateway servers for the peak", unit: "servers", ref: 100,
            work: "20,000,000 connections ÷ 200,000 per server = 100." }
        ]
      },
      boxes: {
        title: "Draw the boxes",
        prompt: "Tap the parts your design needs, then draw an arrow wherever one part talks to another. The people chatting are already on the canvas.",
        crowd: "people chatting", entry: "gw",
        palette: [
          { id: "gw", label: "Gateways", role: "need",
            note: "They do nothing but hold the open connections, so the logic can stay stateless.",
            ent: { type: "block", x: -12, y: -4, color: "orange", glyph: "network", s: 3.6, h: 38, label: ["Gateways"] } },
          { id: "chat", label: "Chat service", role: "need",
            note: "Stateless logic: store, number, route and deliver each message.",
            ent: { type: "block", x: 0, y: -4, color: "blue", glyph: "server", label: ["Chat", "Service"] } },
          { id: "reg", label: "Connection registry", role: "need",
            note: "Maps each person to the gateway holding their connection, kept honest by heartbeats.",
            ent: { type: "block", x: 0, y: -11, color: "green", glyph: "zap", label: ["Registry"], sub: "user → gateway" } },
          { id: "store", label: "Message store", role: "need",
            note: "A durable store, written before delivery, so a crash cannot lose a message.",
            ent: { type: "db", x: 12, y: -4, r: 1.6, glyph: "database", label: "message store" } },
          { id: "notifier", label: "Push notifier", role: "need",
            note: "Wakes the phone of someone who is offline; the message is already safe in the store.",
            ent: { type: "block", x: 0, y: 8, color: "yellow", glyph: "bell", label: ["Push", "Notifier"] } },
          { id: "lb", label: "Load balancer", role: "ok",
            note: "Reasonable: it spreads new and reconnecting connections over the gateways. The reference leaves it implicit.",
            ent: { type: "block", x: -12, y: -11, color: "blue", glyph: "balancer", label: ["Load", "Balancer"] } },
          { id: "poll", label: "Polling service", role: "skip",
            note: "Asking every second wastes requests and adds delay. A held connection lets the server push.",
            ent: { type: "block", x: -12, y: 8, color: "red", glyph: "refresh", label: ["Polling", "Service"] } },
          { id: "cdn", label: "CDN", role: "skip",
            note: "Messages are private and per person; there is nothing shared to cache at the edge.",
            ent: { type: "block", x: 12, y: -11, color: "teal", glyph: "globe", label: ["CDN"] } },
          { id: "search", label: "Search index", role: "skip",
            note: "Searching old messages is a feature this brief does not ask for.",
            ent: { type: "block", x: 12, y: 8, color: "violet", glyph: "search", label: ["Search", "Index"] } }
        ],
        links: [["gw", "chat"], ["chat", "reg"], ["chat", "store"], ["chat", "notifier"]]
      },
      bottleneck: {
        title: "Find the bottleneck",
        q: "20 million people are online at once. What breaks first on one big server?",
        choices: [
          C("The number of open connections", true, "Chat is pushed, so each online person holds a connection. A hundred servers are needed just to hold them."),
          C("Disk space for 150 TB of messages a year", false, "That is large, but it grows slowly and spreads across machines by conversation."),
          C("The 23,000 messages a second", false, "Small messages at that rate are modest for a handful of servers."),
          C("Picking an id for each message", false, "A per-conversation counter does it cheaply.")
        ]
      },
      tradeoffs: {
        title: "Weaken one promise",
        q: "Which promise do you weaken on purpose?",
        choices: [
          C("Typing and online status may be briefly stale", true, "Presence is ephemeral and expensive. Nothing is lost if a dot is a few seconds behind."),
          C("A message may occasionally be lost in a crash", false, "Trust is the product. Messages are stored before delivery."),
          C("Messages may arrive in a different order", false, "The server stamps a sequence number so every device sees the same order."),
          C("A resent message may show up twice", false, "Unique ids from the app make a retry harmless. Exactly-once stays.")
        ]
      },
      failure: {
        title: "Plan for failure",
        q: "A gateway dies and 200,000 connections drop at once. What keeps the system healthy?",
        choices: [
          C("Backoff with jitter, then sync from cursors", true, "Apps reconnect spread over time, each registers its new gateway and fetches what it missed. Nothing was lost."),
          C("Every app reconnects the instant it notices the drop", false, "All 200,000 would hit the surviving gateways in the same second and could knock them over."),
          C("The server keeps resending each message until it is acknowledged, forever", false, "Messages are already stored. Reconnecting apps catch up by cursor, with no endless resends."),
          C("The registry is rebuilt from the clocks on each phone", false, "Phone clocks disagree. The registry is rebuilt as devices reconnect and heartbeat.")
        ]
      }
    },
    decisions: [
      { q: "Transport", d: "WebSockets on gateways", b: "The server must push; 20 million connections" },
      { q: "Routing", d: "Registry: user → gateway", b: "Connections are stateful" },
      { q: "Durability", d: "Store first, then deliver", b: "Never lose a message" },
      { q: "Order and duplicates", d: "Server sequence and message ids", b: "Clocks and retries lie" },
      { q: "Offline", d: "Push plus sync by cursor", b: "One path for every gap" }
    ],
    reflect: [
      "I missed a part the reference needs",
      "I drew something the reference leaves out",
      "I would rank the promises differently"
    ]
  });

  /* ---------------- rate limiter ---------------- */
  STUDIO_BRIEFS.push({
    id: "rate-limiter",
    title: "Design a rate limiter",
    after: "rate-limiting",
    sceneTitle: "Many gateways, one budget",
    brief: "Protect a public API: one runaway client must not starve everyone else, yet well-behaved clients must never notice the limiter. It runs on every request, so it has to be fast and must not become a new way to go down.",
    stages: {
      requirements: {
        title: "What must it promise?",
        prompt: "Pick the three promises that matter most for a limiter that sits in front of every request.",
        options: [
          { id: "latency", label: "Low latency" },
          { id: "throughput", label: "High throughput" },
          { id: "availability", label: "Availability" },
          { id: "durability", label: "Durability" },
          { id: "consistency", label: "Strong consistency" },
          { id: "cost", label: "Lowest cost" }
        ],
        ref: ["latency", "throughput", "availability"],
        notes: {
          latency: "The check runs before every request, so any delay it adds is paid by everyone.",
          throughput: "It sees the full request rate of the API, so it must keep up with it.",
          availability: "If the limiter fails, it must not take the whole API down with it.",
          durability: "A lost counter just means a fresh budget a moment early. Nothing important is lost.",
          consistency: "A count that is off by a few requests harms nobody. An atomic increment is enough.",
          cost: "Always a constraint. It does not decide the design the way the three above do."
        }
      },
      numbers: {
        title: "Put numbers on it",
        prompt: "Work it out on paper, then type your estimates. A number counts as a hit within a factor of 3.",
        given: [
          "The API peaks at 50,000 requests a second.",
          "Each client may send 10 requests a second.",
          "There are 10 gateways, each counting only what it sees.",
          "2 million clients are active, with about 100 bytes of counter state each."
        ],
        fields: [
          { id: "ops", label: "Counter operations per second at peak", unit: "per second", ref: 50000,
            work: "Each request does one atomic increment, so 50,000 a second." },
          { id: "local", label: "Real limit per client if each gateway counts alone", unit: "per second", ref: 100,
            work: "A client spread over 10 gateways gets 10 × 10 = 100 requests a second." },
          { id: "memory", label: "Memory for all the counters", unit: "MB", ref: 200,
            work: "2,000,000 × 100 bytes = 200 MB." }
        ]
      },
      boxes: {
        title: "Draw the boxes",
        prompt: "Tap the parts your design needs, then draw an arrow wherever one part talks to another. The clients sending requests are already on the canvas.",
        crowd: "clients sending requests", entry: "gw",
        palette: [
          { id: "gw", label: "Gateways with the limiter", role: "need",
            note: "The check lives at the front door, so rejected requests cost the API nothing.",
            ent: { type: "block", x: -8, y: -4, color: "orange", glyph: "gauge", label: ["Gateways"], sub: "limiter" } },
          { id: "redis", label: "Shared counter store", role: "need",
            note: "One fast shared store keeps a single budget per client across every gateway.",
            ent: { type: "db", x: 8, y: -4, r: 1.6, glyph: "zap", label: "counter store" } },
          { id: "api", label: "API servers", role: "need",
            note: "They only ever see requests that were within budget.",
            ent: { type: "block", x: 0, y: 8, color: "blue", glyph: "server", label: ["API", "Servers"] } },
          { id: "lb", label: "Load balancer", role: "ok",
            note: "Reasonable in front of several gateways. The reference leaves it implicit.",
            ent: { type: "block", x: -8, y: -11, color: "blue", glyph: "balancer", label: ["Load", "Balancer"] } },
          { id: "local", label: "Counters inside each gateway", role: "skip",
            note: "Ten gateways counting alone give a client ten times its limit.",
            ent: { type: "block", x: -16, y: 4, color: "red", glyph: "hash", label: ["Local", "Counters"] } },
          { id: "sql", label: "SQL database for counters", role: "skip",
            note: "A durable write on every request is far too slow for this path.",
            ent: { type: "db", x: 16, y: 4, r: 1.6, glyph: "database", label: "SQL counters" } },
          { id: "queue", label: "Queue for rejected requests", role: "skip",
            note: "Rejected requests should get a 429 at once. Queueing them just moves the flood.",
            ent: { type: "block", x: 8, y: 8, color: "orange", glyph: "waves", label: ["Reject", "Queue"] } },
          { id: "cdn", label: "CDN", role: "skip",
            note: "Limits are per client and per request. There is nothing shared to cache at the edge.",
            ent: { type: "block", x: 8, y: -11, color: "teal", glyph: "globe", label: ["CDN"] } }
        ],
        links: [["gw", "redis"], ["gw", "api"]]
      },
      bottleneck: {
        title: "Find the bottleneck",
        q: "All 50,000 requests a second pass through the limiter. What do you worry about first?",
        choices: [
          C("Every request now waits on the counter store", true, "The limiter adds one shared lookup to every request, so its speed and reliability matter most."),
          C("Memory for two million counters", false, "That is about 200 MB, which one small store holds easily."),
          C("The runaway client's 5,000 requests a second", false, "Rejecting them early at the gateway is the point, and it is cheap."),
          C("Choosing between a token bucket and a window", false, "Both work. It is a detail next to putting a shared lookup on every request.")
        ]
      },
      tradeoffs: {
        title: "Weaken one promise",
        q: "Which promise do you weaken on purpose?",
        choices: [
          C("Counts may be off by a few requests", true, "A small error in a shared count is harmless and lets the store stay fast."),
          C("The limiter may add 100 ms to each request", false, "Every client pays that delay on every call. Latency stays strong."),
          C("A client may be rejected while under its budget", false, "Punishing well-behaved clients breaks the purpose of a fair limit."),
          C("The limiter may sometimes take the API down", false, "A protective layer must not add a new way to fail. Availability stays strong.")
        ]
      },
      failure: {
        title: "Plan for failure",
        q: "The shared counter store goes down. What should the gateways do?",
        choices: [
          C("Fail open with a coarse local cap", true, "Keep serving, and use each gateway's own rough cap so a runaway script still cannot flood the API."),
          C("Reject every request until the store returns", false, "That turns a limiter outage into a full outage for everyone."),
          C("Allow everything with no limit at all until someone notices", false, "Failing open is right, but with no cap one bad client could take the API down."),
          C("Hold requests in memory and replay them when the store returns", false, "A pile of waiting requests would add delay and could overwhelm the API on return.")
        ]
      }
    },
    decisions: [
      { q: "Where", d: "At the gateway, before the API", b: "Rejects cost the API nothing" },
      { q: "Algorithm", d: "Token bucket", b: "Allows bursts, caps the average" },
      { q: "Counters", d: "Shared fast store", b: "One budget across many gateways" },
      { q: "Response", d: "429 with Retry-After", b: "Clients can back off sensibly" },
      { q: "Store down", d: "Fail open, local cap", b: "The limiter must not cause an outage" }
    ],
    reflect: [
      "I missed a part the reference needs",
      "I drew something the reference leaves out",
      "I would rank the promises differently"
    ]
  });
})();

/* The blank brief (R8c): the learner writes their own one-line system and works the same six
   stages on paper. There is no reference to score against, so each stage is a generic
   self-check. It opens after the `afterUnit` exam is passed. The one-liner is kept in its own
   localStorage key (never in the progress file); only the ticks are saved with progress. */
var STUDIO_BLANK = {
  id: "blank",
  blank: true,
  title: "Design your own system",
  afterUnit: "design",
  brief: "Pick any product you could build, such as a photo-sharing app, a ride-hailing app or a ticket shop, and write it in one line. Then work the same six stages on paper and tick what you covered.",
  stages: {
    requirements: {
      title: "What must it promise?",
      prompt: "Write who uses it and what they do. Then rank the three promises that matter most, and the one you will weaken.",
      items: [
        "I said who uses it and what they do",
        "I ranked three promises from the six in Guarantees Before Components",
        "I gave the top promise a number, such as under 200 ms",
        "I named one promise I will weaken on purpose"
      ]
    },
    numbers: {
      title: "Put numbers on it",
      prompt: "Work on paper: users to requests per second, then peak, then storage over the time you keep data.",
      items: [
        "I turned users a day into requests per second",
        "I found a peak, about 2 to 3 times the average",
        "I estimated storage for the time I keep data",
        "I worked out the read-to-write ratio"
      ]
    },
    boxes: {
      title: "Draw the boxes",
      prompt: "Sketch the parts and the arrows between them. Every part must earn its place from your numbers.",
      items: [
        "Every box has a job I can say in one line",
        "Every arrow is a request or a flow of data I can name",
        "Stateless servers are separate from the data they use",
        "I left out parts my numbers do not need"
      ]
    },
    bottleneck: {
      title: "Find the bottleneck",
      prompt: "At your peak number, name the first thing that breaks and say why.",
      items: [
        "I named the first part to break",
        "I backed it with one of my own numbers",
        "I picked a fix, such as a cache, shards, a queue or a replica",
        "I said what that fix costs"
      ]
    },
    tradeoffs: {
      title: "Weaken one promise",
      prompt: "Say which promise you weaken, what a user would notice, and what pays for it.",
      items: [
        "I chose exactly one promise to weaken",
        "I said what a user would notice",
        "I named the technique that pays for it",
        "I checked my strongest promise is still strong"
      ]
    },
    failure: {
      title: "Plan for failure",
      prompt: "Pick one box to lose and describe what happens next.",
      items: [
        "I picked one box to lose",
        "I said what users see while it is down",
        "I said how it recovers without a person",
        "I checked for a stampede or a retry storm"
      ]
    }
  },
  reflect: [
    "I would redo my numbers",
    "I would redraw the boxes",
    "I would compare with a finished design"
  ]
};

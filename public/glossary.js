/* Glossary and search (R9). Pure data and functions, no DOM and no app state, so node:test can
   drive them. Every entry points at the lesson that teaches it; tests check the ids. */
export const GLOSSARY = [
  { t: "Latency", d: "How long one request takes, from sending it to getting the answer.", l: "latency-throughput" },
  { t: "Throughput", d: "How many requests a system handles per second.", l: "latency-throughput" },
  { t: "Percentile (p99)", d: "The time under which 99% of requests finish. It shows the slow tail that averages hide.", l: "latency-throughput" },
  { t: "Napkin math", d: "Quick estimates with rounded numbers, to see whether a design is even in the right range.", l: "napkin-math" },
  { t: "TCP", d: "A connection that resends lost data and keeps it in order, at the cost of setup time and waiting.", l: "tcp-udp" },
  { t: "UDP", d: "Sends packets with no promise of delivery or order, which keeps live video and games fast.", l: "tcp-udp" },
  { t: "DNS", d: "The phone book that turns a name like example.com into an IP address.", l: "dns" },
  { t: "TTL", d: "How long an answer may be cached before it must be looked up again.", l: "dns" },
  { t: "Reverse proxy", d: "A server in front of your servers that receives requests on their behalf.", l: "proxies" },
  { t: "TLS termination", d: "Decrypting HTTPS once at the edge so backends do not each need certificates.", l: "proxies" },
  { t: "API gateway", d: "One front door for many services, handling authentication, limits and routing.", l: "api-gateway" },
  { t: "BFF", d: "Backend for frontend: a separate backend shaped for one kind of client, such as mobile.", l: "api-gateway" },
  { t: "Vertical scaling", d: "Making one machine bigger. Simple, but it has a ceiling and one point of failure.", l: "vertical-horizontal" },
  { t: "Horizontal scaling", d: "Adding more machines and sharing the work between them.", l: "vertical-horizontal" },
  { t: "Autoscaling", d: "Adding or removing servers automatically as load changes. It reacts, so it lags a spike.", l: "vertical-horizontal" },
  { t: "Load balancer", d: "Spreads requests across servers and stops sending to ones that fail health checks.", l: "load-balancing" },
  { t: "Health check", d: "A small request a balancer sends to see whether a server is fit to receive traffic.", l: "load-balancing" },
  { t: "Draining", d: "Letting a server finish its in-flight requests before taking it out of rotation.", l: "load-balancing" },
  { t: "Stateless", d: "A server that keeps nothing between requests, so any server can answer any request.", l: "stateless" },
  { t: "Sticky session", d: "Routing a user to the same server every time because it holds their state.", l: "scaling-judgement" },
  { t: "Cache", d: "A fast copy of data kept close to where it is used, to avoid slower work.", l: "caching" },
  { t: "Cache stampede", d: "Many requests miss at once when a hot key expires, and all hit the database.", l: "caching" },
  { t: "Cache penetration", d: "Requests for keys that do not exist, so every one misses and reaches the database.", l: "caching" },
  { t: "CDN", d: "A network of servers around the world that serve copies of content close to users.", l: "cdn" },
  { t: "Relational database (SQL)", d: "Tables with fixed columns, joins and transactions.", l: "sql-nosql" },
  { t: "NoSQL", d: "Stores that trade joins and rigid schemas for scale or flexible shapes of data.", l: "sql-nosql" },
  { t: "Normalization", d: "Storing each fact once, in one place, and linking to it elsewhere.", l: "normalization" },
  { t: "Denormalization", d: "Copying data into several places so reads are fast, at the cost of keeping copies in sync.", l: "normalization" },
  { t: "Index", d: "A sorted lookup structure that finds rows without scanning the whole table.", l: "indexes" },
  { t: "B-tree", d: "The balanced, sorted tree most database indexes are built on.", l: "indexes" },
  { t: "Write-ahead log (WAL)", d: "A log written to disk before the data changes, so a crash can be recovered.", l: "storage-engines" },
  { t: "LSM tree", d: "A storage design that buffers writes in memory and merges sorted files later, favouring writes.", l: "storage-engines" },
  { t: "Geohash", d: "A short string naming a cell on the map, so nearby points share a prefix.", l: "geohashing" },
  { t: "Quadtree", d: "A map divided into four, and again where it is busy, so dense areas get finer cells.", l: "geohashing" },
  { t: "Replication", d: "Keeping copies of data on several machines for safety and for spreading reads.", l: "replication" },
  { t: "Replication lag", d: "How far a follower is behind its leader, which is why a read may be stale.", l: "replication" },
  { t: "Failover", d: "Promoting a replica to take over when the leader fails.", l: "replication" },
  { t: "Sharding", d: "Splitting data across machines by a key, so each holds only part of it.", l: "sharding" },
  { t: "Hot key", d: "One key that gets far more traffic than the rest, overloading its shard.", l: "sharding" },
  { t: "Consistent hashing", d: "A way to place keys on servers so adding or removing one moves only a small share.", l: "consistent-hashing" },
  { t: "Snowflake id", d: "A unique id built from a timestamp, a machine id and a sequence number.", l: "unique-ids" },
  { t: "CAP theorem", d: "During a network partition you must choose between consistency and availability.", l: "cap" },
  { t: "Eventual consistency", d: "Copies may disagree for a moment, but they converge if writes stop.", l: "cap" },
  { t: "Quorum", d: "A majority of copies that must agree, so reads and writes overlap.", l: "cap" },
  { t: "Consensus", d: "How a group of machines agrees on one value or leader even when some fail.", l: "consensus" },
  { t: "Fencing token", d: "A rising number that lets storage reject writes from a stale leader.", l: "consensus" },
  { t: "ACID", d: "Atomic, consistent, isolated, durable: the promises of a database transaction.", l: "transactions" },
  { t: "Deadlock", d: "Two transactions each waiting for a lock the other holds.", l: "transactions" },
  { t: "Presigned URL", d: "A temporary link that lets a client upload or download one object directly.", l: "files" },
  { t: "REST", d: "An API style built on resources, URLs and the standard HTTP verbs.", l: "apis" },
  { t: "Cursor pagination", d: "Paging by “the items after this one” instead of an offset, so deep pages stay fast.", l: "apis" },
  { t: "Message queue", d: "Holds work until a consumer is ready, so producer and consumer need not run at the same speed.", l: "queues" },
  { t: "Dead-letter queue", d: "Where messages go after repeated failures, so they stop blocking the rest.", l: "queues" },
  { t: "Publish/subscribe", d: "One event is delivered to every subscriber, with the publisher knowing none of them.", l: "pubsub" },
  { t: "Transactional outbox", d: "Saving an event in the same transaction as the data, then relaying it, so neither is lost.", l: "pubsub" },
  { t: "WebSocket", d: "A long-lived two-way connection, so a server can push to a client.", l: "realtime" },
  { t: "Redundancy", d: "Spare copies of parts so one failure does not stop the system.", l: "redundancy" },
  { t: "Single point of failure", d: "A part whose failure stops everything.", l: "redundancy" },
  { t: "Rate limiting", d: "Capping how many requests a client may make in a period.", l: "rate-limiting" },
  { t: "Token bucket", d: "A limiter that allows bursts up to the bucket size and refills at a steady rate.", l: "rate-limiting" },
  { t: "Timeout", d: "A limit on how long to wait for an answer before giving up.", l: "timeouts-retries" },
  { t: "Exponential backoff", d: "Waiting longer after each failed retry, usually with random jitter.", l: "timeouts-retries" },
  { t: "Idempotency", d: "Doing something twice has the same effect as doing it once, so retries are safe.", l: "idempotency" },
  { t: "Circuit breaker", d: "Stops calling a failing dependency for a while so the failure does not spread.", l: "circuit-breaker" },
  { t: "Backpressure", d: "Pushing back on senders, or shedding load, when a system cannot keep up.", l: "backpressure" },
  { t: "Load shedding", d: "Rejecting some requests on purpose so the rest are served well.", l: "backpressure" },
  { t: "SLO", d: "A target for how well a service should work, such as 99.9% of requests under 300 ms.", l: "observability" },
  { t: "Tracing", d: "Following one request across services to see where its time went.", l: "observability" },
  { t: "Microservices", d: "A system split into small services that deploy independently.", l: "microservices" },
  { t: "Service discovery", d: "How services find the current addresses of the services they call.", l: "service-discovery" },
  { t: "Saga", d: "A long operation split into steps, each with a compensating undo step.", l: "sagas" },
  { t: "Compensation", d: "An action that undoes the effect of an earlier saga step.", l: "sagas" },
  { t: "Batch processing", d: "Working through a large stored dataset in a scheduled job.", l: "batch-stream" },
  { t: "Stream processing", d: "Handling events continuously as they arrive.", l: "batch-stream" },
  { t: "Watermark", d: "A stream processor’s estimate of how far event time has safely advanced.", l: "batch-stream" },
  { t: "HyperLogLog", d: "A tiny sketch that estimates how many distinct items were seen.", l: "batch-stream" },
  { t: "Event sourcing", d: "Storing every change as an immutable event and deriving current state from them.", l: "event-sourcing" },
  { t: "Authentication", d: "Proving who you are.", l: "authentication" },
  { t: "Authorization", d: "Deciding what an authenticated user may do.", l: "authorization" },
  { t: "Confused deputy", d: "A service tricked into using its own authority on someone else’s behalf.", l: "authorization" },
  { t: "Encryption", d: "Scrambling data so only holders of the key can read it.", l: "encryption" },
  { t: "Tokenization", d: "Replacing sensitive data, like a card number, with a harmless stand-in.", l: "encryption" },
  { t: "Flaky test", d: "A test that sometimes fails with no change in the code.", l: "testing" },
  { t: "CI/CD", d: "Automatically building, testing and releasing every change.", l: "cicd" },
  { t: "Expand and contract", d: "Changing a schema in steps so old and new code both work throughout a deploy.", l: "cicd" },
  { t: "HLD", d: "High-level design: the main parts and how they connect.", l: "hld-lld" },
  { t: "LLD", d: "Low-level design: the classes, data shapes and details inside one part.", l: "hld-lld" },
  { t: "Fan-out on write", d: "Pushing a new post into every follower’s feed when it is written.", l: "design-news-feed" },
  { t: "Gateway (chat)", d: "A server that only holds open connections, so chat logic can stay stateless.", l: "design-chat" },
  { t: "Virtual payment address", d: "A UPI ID like bob@okaxis that maps to a bank account without revealing its number; the handle names the PSP bank that issued it.", l: "upi-in-india" },
  { t: "PSP bank", d: "Payment service provider bank: connects a UPI app to NPCI and issues or maps its users' virtual payment addresses.", l: "upi-in-india" },
  { t: "Remitter bank", d: "The payer's bank in a transfer: it verifies authorisation and debits the payer's account.", l: "upi-in-india" },
  { t: "Beneficiary bank", d: "The payee's bank in a transfer: it credits the payee's account.", l: "upi-in-india" },
  { t: "Typeahead", d: "Autocomplete: suggestions as you type, served from a prefix index or trie inside a tight latency budget.", l: "how-search-engines-work" }
];

const norm = (s) => String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
export const tokens = (q) => norm(q).split(" ").filter(Boolean);

/* Inline <span class="term"> text rarely matches a glossary title exactly: case,
   plurals ("percentiles"), parentheticals ("Percentile (p99)", "Gateway (chat)")
   and a few course-specific variants. lookupTerm resolves those, longest match
   first, and returns null for unknown terms so they render unchanged. */
const TERM_ALIASES = {
  "pub sub": "Publish/subscribe",
  "autoscaler": "Autoscaling",
  "idempotent": "Idempotency",
  "rate limiter": "Rate limiting",
  "relational": "Relational database (SQL)",
  "high level design": "HLD",
  "low level design": "LLD",
  "cursor": "Cursor pagination",
  "snowflake": "Snowflake id",
  "autocomplete": "Typeahead",
  "type ahead": "Typeahead",
  "psp": "PSP bank",
  "vpa": "Virtual payment address"
};
const singular = (w) => w.length > 3 && w.endsWith("ies") ? w.slice(0, -3) + "y"
  : w.length > 3 && /(ses|xes|zes|ches|shes)$/.test(w) ? w.slice(0, -2)
  : w.length > 2 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
const normTerm = (s) => norm(s).split(" ").filter(Boolean).map(singular).join(" ");
function termKeys(g) {
  const keys = [normTerm(g.t)];
  const paren = /\(([^)]+)\)/.exec(g.t);
  if (paren) {
    keys.push(normTerm(g.t.replace(/\([^)]+\)/g, " "))); /* "Percentile (p99)" -> "percentile" */
    keys.push(normTerm(paren[1])); /* ... and "p99" */
  }
  return keys.filter(Boolean);
}
export function lookupTerm(text, list) {
  const src = list || GLOSSARY;
  let want = normTerm(String(text == null ? "" : text).replace(/<[^>]+>/g, " "));
  if (!want) return null;
  if (TERM_ALIASES[want]) want = normTerm(TERM_ALIASES[want]);
  let best = null, bestScore = -1;
  src.forEach((g) => {
    termKeys(g).forEach((k) => {
      /* Exact beats a whole-phrase prefix ("cache" is Cache, not Cache
         stampede); among prefixes the longest key wins ("idempotency key"
         -> Idempotency). The reverse (term shorter than the title) is not
         matched: "token" must not resolve to Token bucket. */
      const score = k === want ? 1000 + k.length
        : want.indexOf(k + " ") === 0 ? k.length : -1;
      if (score > bestScore) { best = g; bestScore = score; }
    });
  });
  return best;
}

/* Terms whose name or definition contains every word; names that start with the query come first. */
export function searchGlossary(q, list) {
  const ts = tokens(q), src = list || GLOSSARY;
  if (!ts.length) return src.slice().sort((a, b) => a.t.localeCompare(b.t));
  const hits = [];
  src.forEach((g) => {
    const name = norm(g.t), all = name + " " + norm(g.d);
    if (!ts.every((t) => all.indexOf(t) >= 0)) return;
    hits.push({ g: g, rank: name.indexOf(ts[0]) === 0 ? 0 : (ts.every((t) => name.indexOf(t) >= 0) ? 1 : 2) });
  });
  hits.sort((a, b) => a.rank - b.rank || a.g.t.localeCompare(b.g.t));
  return hits.map((h) => h.g);
}

/* One count line for a search, covering every section actually listed
   (notes, lessons, glossary) so the total never disagrees with the page. */
export function searchResultLabel(noteCount, lessonCount, termCount) {
  const parts = [];
  const add = (n, one, many) => { if (n > 0) parts.push(n + " " + (n === 1 ? one : many)); };
  add(noteCount, "note", "notes");
  add(lessonCount, "lesson", "lessons");
  add(termCount, "glossary term", "glossary terms");
  const total = noteCount + lessonCount + termCount;
  return total + (total === 1 ? " result" : " results") +
    (parts.length > 1 ? ": " + parts.join(" \u00b7 ") : "");
}

/* Lessons containing every word, searching title, summary, goals and step
   titles first, then step body, callouts and changes lines (R16: a term
   taught only in body text, e.g. a named system in a Case step, must still
   find its lesson). Ranking: all words in the title (or the shorter
   course-map title, passed as altTitles) first, then all in the head
   fields, then matches that need the body. The normalised index is cached
   per lessons object so typing does not re-strip 71 lessons per keystroke. */
const stripHtml = (s) => String(s == null ? "" : s)
  .replace(/<[^>]+>/g, " ")
  .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39|#x27);/g, " ");
const lessonIndexCache = new WeakMap();
function lessonIndex(lessons) {
  let idx = lessonIndexCache.get(lessons);
  if (idx) return idx;
  idx = Object.keys(lessons).map((id) => {
    const L = lessons[id], steps = L.steps || [];
    const head = norm([L.summary].concat(
      (L.goals || []).map((g) => g.text),
      steps.map((s) => s.title), steps.map((s) => s.short)).join(" "));
    const body = norm(steps.map((s) => [].concat(s.body || [],
      s.callout && s.callout.text, s.changes || []).map(stripHtml).join(" ")).join(" "));
    return { id: id, title: norm(L.title), head: head, body: body };
  });
  lessonIndexCache.set(lessons, idx);
  return idx;
}
export function searchLessons(q, lessons, limit, altTitles) {
  const ts = tokens(q);
  if (!ts.length) return [];
  const hits = [];
  lessonIndex(lessons).forEach((e) => {
    const alt = altTitles && altTitles[e.id] ? norm(altTitles[e.id]) : "";
    const inTitle = ts.every((t) => e.title.indexOf(t) >= 0 || alt.indexOf(t) >= 0);
    const inHead = inTitle || ts.every((t) => (e.title + " " + alt + " " + e.head).indexOf(t) >= 0);
    if (!inHead && !ts.every((t) => (e.title + " " + alt + " " + e.head + " " + e.body).indexOf(t) >= 0)) return;
    hits.push({ id: e.id, rank: inTitle ? 0 : inHead ? 1 : 2 });
  });
  hits.sort((a, b) => a.rank - b.rank || lessons[a.id].title.localeCompare(lessons[b.id].title));
  return hits.slice(0, limit || 12).map((h) => h.id);
}

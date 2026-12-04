/* ============================================================
   Boxes & Arrows — quiz bank
   One or two Duolingo-style checkpoints per lesson, grounded in
   the lesson content. Exposes QUIZ_BANK (also used by Review).
   Loaded after the course files and before app.js.
   ============================================================ */
(function(){
"use strict";
function C(t,ok,why){return{t:t,ok:!!ok,why:why||""};}
function Q(q,cs){return{q:q,choices:cs};}
/* R5: a typed question tagged to a lesson goal. kind: estimate | order | diagram | tradeoff | diagnose.
   goal = index into the lesson's goals[]. sceneStep (diagram kind) = index of the lesson step whose
   scene is shown with the question. Append new questions: indexes are saved in progress. */
/* R6: H() is X() for a held-out question. It is never shown inline in a lesson; it only feeds the
   section exam (state.js examPool) and, once answered there, Review. Append like any other. */
function H(kind,goal,q,cs,sceneStep){var o=X(kind,goal,q,cs,sceneStep);o.held=true;return o;}
function X(kind,goal,q,cs,sceneStep){var o=Q(q,cs);o.kind=kind;o.goal=goal;if(sceneStep!=null)o.sceneStep=sceneStep;return o;}

var QUIZ_BANK={

/* ---------- Unit 01 · Foundations ---------- */
"request-lifecycle":[
 Q("Round-trip time (RTT) is set mainly by…",[
  C("how fast your server's CPU is",false,"RTT is a property of the network path, not the server."),
  C("distance and the network",true,"Distance and the network set RTT; a faster server can't beat physics."),
  C("the size of the response",false,"Size affects transfer time, but the round trip itself is distance and network."),
  C("the browser's cache",false,"Caching avoids the round trip rather than setting it.")]),
 Q("In the 'one slow query' case, where does the fix belong?",[
  C("the database",true,"The network was fine; the cost was a slow query — fix it with an index."),
  C("the load balancer",false,"The balancer was not the bottleneck."),
  C("the user's browser",false,"The browser was not the problem."),
  C("the CDN",false,"There was no static-asset issue.")])],
"latency-throughput":[
 Q("Plan to run at about what utilization at peak?",[
  C("90–95%",false,"Too tight — the hockey stick bites almost immediately."),
  C("60–70%",true,"Keep headroom so latency stays flat when a new request arrives."),
  C("30–40%",false,"Wasteful; you are paying for capacity you don't need."),
  C("100%",false,"At full utilization latency explodes.")])
],
"napkin-math":[
 Q("Handy shortcut: 1M requests per day ≈ how many requests per second?",[
  C("~12",true,"1,000,000 / 86,400 ≈ 12 rps."),
  C("~100",false,"That would be about 8.6M requests a day."),
  C("~1,000",false,"That would be about 86M requests a day."),
  C("~1M",false,"That is the daily figure, not per second.")])
],
/* ---------- Unit 02 · Scaling ---------- */
"vertical-horizontal":[
 Q("Why is scaling up (vertical) a good first move?",[
  C("It removes the single point of failure",false,"One bigger box is still one box."),
  C("Zero code changes and nothing new to operate",true,"A great first move while it is cheap and simple."),
  C("It scales writes without limit",false,"Vertical scaling has a hard ceiling."),
  C("It is always cheaper than scaling out",false,"At the top of the range the price grows faster than the power.")])
],
"load-balancing":[
 Q("Which strategy sends each request to the server with the fewest active connections?",[
  C("Round robin",false,"Round robin takes turns without looking at busyness."),
  C("Least connections",true,"It looks at how busy each server actually is."),
  C("IP hash",false,"IP hash pins a client to one server, not the least busy one."),
  C("Power of two choices",false,"That picks two at random and uses the less busy — a different trick.")])
],
"stateless":[
 Q("What is the recommended fix for state in a horizontally scaled system?",[
  C("Sticky sessions on every server",false,"Sticky users can't be moved and each server becomes a small SPOF."),
  C("Move the state out to a shared store or a token",true,"Then any server can serve any request."),
  C("Keep state in memory and hope for the best",false,"Every other server is then useless for that user."),
  C("Disable autoscaling",false,"That gives up the benefit you scaled out for.")])
],
"caching":[
 Q("A cache stampede happens when…",[
  C("the cache is too small, so entries are evicted early",false,"Size affects hit rate, not a stampede."),
  C("a popular key expires and many requests refill it at once",true,"Let one request refill it (single-flight) so the rest wait."),
  C("the database is down, so every read to it fails for a while",false,"That is a different failure."),
  C("two different keys collide on the same hash slot",false,"Collisions are not a stampede.")])
],
"cdn":[
 Q("Why give every asset version a new name (a content hash)?",[
  C("to make the files smaller and cheaper to cache at the edge",false,"Hashing does not compress."),
  C("so updates appear immediately despite long TTLs",true,"A new URL is a new cache key, so the new logo shows up at once."),
  C("to hide the asset from users",false,"The opposite — it is a public URL."),
  C("to reduce the number of requests",false,"It does not change request count.")])
],
/* ---------- Unit 03 · Data & Storage ---------- */
"sql-nosql":[
 Q("In ACID, the 'I' stands for…",[
  C("Isolated",true,"No half-done views of another transaction."),
  C("Indexed",false,"Indexes are separate from ACID."),
  C("Immutable",false,"Not part of ACID."),
  C("Immediate",false,"Durability covers the 'saved' promise.")])
],
"indexes":[
 Q("A table with 6 indexes performs how many writes per insert?",[
  C("1",false,"That would ignore the indexes."),
  C("6",false,"The table row itself is also written."),
  C("7",true,"Six index updates plus the table row."),
  C("12",false,"Only the indexes you defined are maintained.")])
],
"storage-engines":[
 Q("What does the write-ahead log (WAL) give you?",[
  C("Faster reads, because the log is kept sorted by key for lookups",false,"The WAL is about not losing writes."),
  C("Durability — committed writes survive a crash",true,"After a crash the engine replays the log."),
  C("Compression, so the data files shrink on disk",false,"Not its job."),
  C("Automatic sharding, so data spreads across machines",false,"Not its job.")])
],
"replication":[
 Q("Sending reads to followers does NOT help which workload?",[
  C("Read-heavy",false,"That is exactly what followers help."),
  C("Write-heavy",true,"Every write still goes through one leader."),
  C("Reporting",false,"Followers can carry heavy read scans."),
  C("Global reads",false,"Followers in other regions help read latency.")])
],
"sharding":[
 Q("A shard key must spread…",[
  C("only the data, since traffic follows it automatically",false,"Traffic matters as much as data."),
  C("both the data and the traffic",true,"Otherwise you get hot spots."),
  C("only the traffic",false,"Data must also be spread."),
  C("the indexes",false,"Indexes follow the data.")])
],
"consistent-hashing":[
 Q("Adding a server with consistent hashing moves about…",[
  C("all of the keys, because every hash value changes",false,"That is hash % N when N changes."),
  C("1/N of the keys — the minimum possible",true,"Only the arc the new server takes over moves."),
  C("half of the keys",false,"Far more than necessary."),
  C("none of the keys",false,"Some keys must move to use the new server.")])
],
"unique-ids":[
 Q("Why put the time at the front of an id (e.g. UUIDv7)?",[
  C("to make the id unguessable, so it can be shown safely in public URLs",false,"Randomness gives secrecy, not order."),
  C("so ids sort by creation time and indexes stay append-friendly",true,"New ids land at the right edge of the B-tree."),
  C("to make the id smaller than a random UUID, saving storage on every row",false,"It does not shrink the id."),
  C("to remove the need for a primary key on the table",false,"You still need a key.")])
],
"cap":[
 Q("When a network partition happens, CAP forces a choice between…",[
  C("consistency and availability",true,"You can be right or reachable, not both, during a split."),
  C("cost and latency",false,"That is a different trade-off."),
  C("durability and throughput",false,"Not the CAP trade-off."),
  C("security and scale",false,"Not the CAP trade-off.")])
],
"consensus":[
 Q("In consensus, nothing counts without…",[
  C("a majority (quorum)",true,"The minority side gives up so the data stays consistent."),
  C("every node answering",false,"That would make the system fragile."),
  C("the fastest node",false,"Speed is irrelevant."),
  C("a wall-clock timestamp",false,"Nodes must not compare clocks.")])
],
"transactions":[
 Q("ACID's 'I' (isolation) is best described as…",[
  C("a switch that is always on",false,"A transaction alone does not stop races."),
  C("a dial — an isolation level you choose",true,"Read committed, repeatable read, serializable…"),
  C("a constraint on the schema",false,"Constraints are a separate safety net."),
  C("a property of the network",false,"Isolation is a database behaviour.")])
],
"files":[
 Q("Where do file bytes belong?",[
  C("In the database, in a blob column right next to the facts",false,"Shipping megabytes through the database is expensive."),
  C("In object storage; the facts stay in the database",true,"The standard split."),
  C("On each server's local disk",false,"Local disk disappears for every other server."),
  C("In the browser's cache",false,"That is not durable storage.")])
],
/* ---------- Unit 04 · Communication ---------- */
"apis":[
 Q("GraphQL shines when…",[
  C("you need strict typing inside the data centre",false,"That is gRPC's strength."),
  C("many different clients each need slightly different data",true,"Each client asks for exactly what it needs."),
  C("you want the simplest possible contract",false,"REST is simpler to start with."),
  C("browsers must call it without a proxy",false,"gRPC, not GraphQL, has that browser limitation.")])
],
"queues":[
 Q("A queue turns 'too much work right now' into…",[
  C("'a bit more waiting later'",true,"That is load levelling."),
  C("'the work disappears'",false,"A queue buys time, not capacity."),
  C("'faster responses'",false,"It often adds a little latency."),
  C("'stronger consistency'",false,"Queues are about decoupling, not consistency.")])
],
"pubsub":[
 Q("Queue vs topic?",[
  C("Queue: 'someone do this.' Topic: 'this happened.'",true,"A queue assigns work; a topic announces a fact."),
  C("Queue: 'this happened.' Topic: 'someone do this.'",false,"That is the reverse."),
  C("They are the same thing",false,"They differ in who consumes."),
  C("Queues are faster",false,"Speed is not the distinction.")])
],
"realtime":[
 Q("Use WebSockets when…",[
  C("the client talks back often (chat, games, collaborative editing)",true,"You need a two-way, long-lived connection."),
  C("data changes slowly, like a build status or a nightly report",false,"Plain polling is fine there."),
  C("you only ever send one-way updates from the server to the page",false,"Server-Sent Events cover one-way streams."),
  C("you need the simplest possible fallback that works behind any proxy",false,"Long polling is the simple fallback.")])
],
/* ---------- Unit 05 · Reliability ---------- */
"redundancy":[
 Q("Two 99.9% copies in parallel give about…",[
  C("99.9%",false,"Parallel copies multiply failure chances."),
  C("99.9999% on paper",true,"Real pairs do worse because failover takes time and copies share risks."),
  C("99.95%",false,"That is the cautious real-world figure for a pair."),
  C("100%",false,"Nothing is 100%.")])
],
"rate-limiting":[
 Q("The token bucket has two numbers:",[
  C("bucket size (burst) and refill rate (average)",true,"Two knobs, easy to explain."),
  C("CPU and memory used by each request",false,"Those are capacity, not rate limiting."),
  C("latency and throughput of the whole service",false,"Not the bucket's knobs."),
  C("connections and worker threads available per server",false,"Not the bucket's knobs.")])
],
"timeouts-retries":[
 Q("Only retry errors that…",[
  C("are 400 Bad Request errors caused by a malformed call",false,"Retrying a 400 just fails again."),
  C("might succeed next time (timeouts, 503s)",true,"Transient faults are worth another try."),
  C("are authentication failures",false,"Those will keep failing."),
  C("happened more than once",false,"Repetition is not the criterion.")])
],
"observability":[
 Q("Metrics tell you something is wrong; traces show where; logs explain…",[
  C("why",true,"You need all three."),
  C("who",false,"Identity is part of the story, not the third pillar's role."),
  C("when",false,"The timeline is in the metrics/traces."),
  C("how much it cost",false,"Cost is a separate concern.")])
],
/* ---------- Unit 06 · Architecture ---------- */
"microservices":[
 Q("Split a system by…",[
  C("technical layer (a 'database service', a 'UI service')",false,"That just moves the coupling around."),
  C("business capability",true,"Each service owns a coherent area of the business."),
  C("team size",false,"Team shape follows the split, not the reverse."),
  C("programming language",false,"Language is not a boundary.")])
],
"service-discovery":[
 Q("Instances come and go, so…",[
  C("write addresses into config",false,"Any config address goes stale."),
  C("use a service registry",true,"Instances register and heartbeat; callers look them up."),
  C("give every service a fixed IP",false,"Autoscaling breaks that."),
  C("restart everything on change",false,"That is not discovery.")])
],
"sagas":[
 Q("A saga trades…",[
  C("availability for isolation",false,"It trades isolation for availability — the reverse."),
  C("isolation for availability",true,"No locks are held across services; the system is briefly between states."),
  C("consistency for cost",false,"Not the saga trade-off."),
  C("latency for durability",false,"Not the saga trade-off.")])
],
"batch-stream":[
 Q("Batch answers 'what happened?'. Stream processing answers…",[
  C("'what is happening?'",true,"Compute as events arrive."),
  C("'what will happen?'",false,"That is prediction, not stream processing."),
  C("'who did it?'",false,"Audit, not streaming."),
  C("'how much did it cost?'",false,"Cost analysis, not streaming.")])
],
/* ---------- Unit 07 · Security ---------- */
"authentication":[
 Q("Store passwords as…",[
  C("MD5 or SHA-256",false,"Fast hashes are the wrong tool — a GPU tries billions per second."),
  C("a slow, salted hash (bcrypt/Argon2)",true,"Slow and salted resists cracking."),
  C("plain text, encrypted at rest",false,"Assume the database leaks."),
  C("a reversible cipher",false,"Reversible means stealable.")])
],
"authorization":[
 Q("Hiding a button in the UI is…",[
  C("authorization, because the user can no longer see or click it",false,"Attackers call your API directly."),
  C("not authorization; check ownership on every request",true,"Check server-side, every time."),
  C("a complete security model if the button is also disabled",false,"Far from it."),
  C("the same as a random id, because both hide things",false,"A random id helps but is no substitute for the check.")])
],
"encryption":[
 Q("A secret that touched git should be treated as…",[
  C("safe, if the repo is private",false,"History, forks and laptops keep it."),
  C("compromised",true,"Rotate it."),
  C("fine after 30 days",false,"No amount of time un-leaks it."),
  C("only a problem if it was a password",false,"Any secret counts.")])
],
/* ---------- Unit 08 · Shipping ---------- */
"testing":[
 Q("The test pyramid warns against…",[
  C("mostly unit tests",false,"That is the wide base you want."),
  C("mostly end-to-end tests",true,"An upside-down pyramid is slow and flaky."),
  C("any integration tests",false,"The middle layer matters."),
  C("testing at all",false,"The opposite of the lesson.")])
],
"cicd":[
 Q("Build once, promote…",[
  C("the same artifact",true,"Never rebuild for production — you might ship a different program."),
  C("a fresh build for each environment",false,"That is the anti-pattern."),
  C("only the config",false,"Config is not the artifact."),
  C("whatever is fastest",false,"Speed is not the point.")])
],
/* ---------- Unit 09 · Whole Systems ---------- */
"hld-lld":[
 Q("A good high-level design fits on…",[
  C("one page",true,"If a box needs a paragraph, that belongs in its LLD."),
  C("a 40-page document",false,"Too deep for an HLD."),
  C("a whiteboard only",false,"It should be written down."),
  C("as many diagrams as possible",false,"Brevity is the point.")])
],
"design-url-shortener":[
 Q("A shortener's reads dominate, so…",[
  C("cache them",true,"100 reads per write says cache."),
  C("shard more",false,"Reads are not the sharding problem."),
  C("compress the URLs",false,"Not the bottleneck."),
  C("use a column store",false,"Not the point.")])
],
"design-news-feed":[
 Q("When reads far outnumber writes, move the work to…",[
  C("write time",true,"Push posts to followers when they are written."),
  C("read time",false,"That is the slow first draft."),
  C("a nightly batch",false,"Feeds need to be fresh."),
  C("the client",false,"The client just renders.")])
],
"design-chat":[
 Q("Chat's real protocol is…",[
  C("store, then sync",true,"Live delivery is only an optimisation that makes the sync sooner."),
  C("live delivery only",false,"A tunnel breaks that."),
  C("polling only",false,"Too slow for chat."),
  C("fire and forget",false,"Messages must arrive.")])
],
/* ---------- Unit 10 · Design Judgement ---------- */
"guarantees-tradeoffs":[
 Q("A design doc that opens with Kafka and Kubernetes is missing…",[
  C("the guarantees",true,"Start with what the system promises and what happens when it breaks."),
  C("the diagrams",false,"Diagrams come after the guarantees."),
  C("the cost estimate",false,"Cost is one of the guarantees."),
  C("the team list",false,"Not the missing piece.")])
],
"consistency-in-practice":[
 Q("Which is NOT one of the six promises?",[
  C("Latency",false,"One of the six."),
  C("Popularity",true,"Popularity is not a system guarantee."),
  C("Availability",false,"One of the six."),
  C("Durability",false,"One of the six.")])
],
"scaling-judgement":[
 Q("Vertical first, then horizontal: scale the … tier.",[
  C("stateless",true,"Keep state in one careful place."),
  C("database",false,"The database is the careful place."),
  C("cache",false,"Caches scale separately."),
  C("CDN",false,"The CDN is already distributed.")])
],
/* ---------- Unit 11 · Networking & the Edge ---------- */
"tcp-udp":[
 Q("Use UDP when…",[
  C("every byte must arrive, in order",false,"That is TCP."),
  C("late data is worse than lost data",true,"Live video, voice, game state."),
  C("you are sending a file",false,"Files need every byte."),
  C("you need a handshake",false,"UDP has none.")])
],
"dns":[
 Q("In a DNS lookup, who does the legwork?",[
  C("the recursive resolver",true,"It chases referrals and caches the answer."),
  C("the root server",false,"Roots only point to TLDs."),
  C("the authoritative server",false,"It gives the final answer but does no legwork."),
  C("the browser's cache only",false,"The cache helps, but the resolver does the work.")])
],
"proxies":[
 Q("A reverse proxy hides…",[
  C("the client from the servers",false,"That is a forward proxy."),
  C("the servers from the clients",true,"Clients only ever see the proxy."),
  C("the load balancer",false,"A reverse proxy can be a load balancer."),
  C("DNS",false,"Unrelated.")])
],
"api-gateway":[
 Q("The gateway's composition job is to…",[
  C("fan out to services and return one response",true,"One client call instead of many."),
  C("replace the database with a shared service cache",false,"No."),
  C("generate and rotate API keys, and nothing else",false,"That is one small feature."),
  C("cache every request, whatever the method and headers",false,"Caching is one feature, not the point.")])
],
/* ---------- Unit 12 · Patterns & Data Modelling ---------- */
"idempotency":[
 Q("Which operation is idempotent?",[
  C("balance += 10",false,"Each repeat changes the result."),
  C("set email = a@example.com",true,"Same result every time."),
  C("create a new row",false,"Each call creates another row."),
  C("advance to the next status",false,"Each call moves it again.")])
],
"circuit-breaker":[
 Q("In the OPEN state, the breaker…",[
  C("passes calls through and counts failures",false,"That is CLOSED."),
  C("fails fast and makes no calls",true,"It protects the sick service and the callers."),
  C("lets every request through",false,"That is CLOSED."),
  C("shuts down the service",false,"It stops calling, not the service.")])
],
"backpressure":[
 Q("A bounded queue that is full should…",[
  C("keep growing in memory",false,"That is the trap."),
  C("reject new work with 503",true,"The queued jobs keep good throughput."),
  C("drop the oldest jobs silently",false,"Silent drops are worse."),
  C("restart the consumer",false,"Not the answer.")])
],
"event-sourcing":[
 Q("Event sourcing stores…",[
  C("the current state, overwritten each time",false,"That is a normal update."),
  C("every change in an append-only log",true,"State is derived by replaying events."),
  C("only the last event",false,"You need the whole history."),
  C("events for communication between services",false,"That is EDA, a different idea.")])
],
"normalization":[
 Q("Normalization removes…",[
  C("redundancy and anomalies",true,"Each fact lives in one place."),
  C("joins",false,"Normalization creates the need for joins."),
  C("primary keys",false,"Keys remain."),
  C("the schema",false,"It shapes the schema.")])
],
"geohashing":[
 Q("Two locations with a longer shared geohash prefix are…",[
  C("farther apart",false,"The opposite."),
  C("closer together",true,"Proximity becomes a prefix match."),
  C("in different time zones",false,"Unrelated."),
  C("exactly the same point",false,"A shared prefix means nearby, not identical.")])
],

/* ---------- Unit 13 · Build the Giants: Messaging ---------- */
"whatsapp":[
 Q("A message is stored before it is put on the sync queue. Why?",[
  C("so the sender's ack can be sent sooner",false,"That is a useful side effect, not the reason."),
  C("so no consumer sees a message the store does not have",true,"Publish only after the commit — the queue must never get ahead of the record."),
  C("so the sequencing service can be skipped",false,"The ID is assigned before the write."),
  C("so push notifications are guaranteed",false,"Push stays best-effort even with a durable queue.")]),
 Q("Bob is offline when Alice sends. What happens to the message?",[
  C("It is dropped and retried next time Bob opens the app",false,"It is never dropped — it is already in the store."),
  C("It waits in Alice's phone until Bob is seen online",false,"A phone is an endpoint, not the authority."),
  C("It stays in the store and Bob replays from the last ID he saw",true,"Push is a hint; the message log is the truth."),
  C("The sequencer holds it for Bob's next socket",false,"The sequencer only assigns order.")])
],
"discord-messages":[
 Q("Why move off Cassandra at trillion-message scale?",[
  C("Cassandra could not store that many rows however the cluster was sized",false,"Capacity was not the wall — predictability was."),
  C("Reads were costly, compaction and GC pauses hurt p99, and upkeep grew",true,"The LSM read path plus compaction, pauses and maintenance compounded."),
  C("Cassandra lost support for the channel and message data model entirely",false,"The compatible engine kept that model."),
  C("MongoDB became cheaper again, so they moved back to it",false,"MongoDB was the store before Cassandra.")]),
 Q("Why partition messages by channel and time bucket?",[
  C("so each message can be indexed by its author",false,"That is not the hot read."),
  C("so 'newest N in this channel' is one contiguous scan",true,"Key the store for the read you do most often."),
  C("so the messages can be encrypted",false,"Encryption is independent of partitioning."),
  C("so every read fans out across every bucket",false,"You want the opposite of that.")])
],
"slack-message":[
 Q("Which server decides which Channel Server owns a channel?",[
  C("WebApp, the server that handles API calls",false,"WebApp is the client API."),
  C("Admin Server, using consistent hashing on channel ID",true,"Mapping channel IDs to owners is the Admin Server's job."),
  C("Gateway Server, which holds all the client WebSocket connections",false,"Gateways hold device subscriptions, not channel ownership."),
  C("Envoy, the proxy in front of the servers",false,"Envoy is the edge proxy.")]),
 Q("Why WebSocket rather than SSE for a chat client?",[
  C("SSE cannot push from server to browser, so it only works for polling",false,"SSE does push — it is just one-way."),
  C("WebSocket is full duplex, so both sides can send with low latency",true,"Chat needs replies and pushes over one cheap channel."),
  C("WebSocket needs no connection upgrade, so it works over any plain HTTP request",false,"It begins with an upgrade."),
  C("SSE is not supported in any modern browser, only in native apps",false,"It is supported; the limitation is direction.")])
],

/* ---------- Unit 14 · Build the Giants: Media ---------- */
"youtube-uploads":[
 Q("Why did YouTube build VCUs instead of just adding more general-purpose servers?",[
  C("VCUs are cheap, off-the-shelf parts that any data center already stocks",false,"Custom silicon is an investment, not a bargain-bin component."),
  C("Encoding is one narrow, huge job, and VCUs do it far more efficiently",true,"Hardware built for transcoding delivered the reported 20–33× efficiency gain."),
  C("VCUs remove the need to store several renditions of each uploaded video",false,"The ladder still has to be produced and stored."),
  C("Software cannot produce 720p or 4K video at all, only hardware can",false,"Software can — the problem was cost and speed.")]),
 Q("Why transcode an upload into a ladder of resolutions and bitrates?",[
  C("so every device downloads the same number of bytes",false,"The whole point is that the renditions differ in size."),
  C("so the player can pick a rung that suits its screen and connection",true,"Renditions are the raw material of adaptive bitrate playback."),
  C("so the original source file can be deleted immediately",false,"The source is usually kept as well."),
  C("so the CDN does not have to cache the video",false,"CDNs cache the renditions — that is how they stay fast.")])
],
"live-streaming":[
 Q("Why cut a live video into segments only a few seconds long?",[
  C("so each piece can be fetched quickly and recovered from a hiccup",true,"Short, keyframe-aligned segments give fast start and quick recovery."),
  C("to make the video smaller on disk, since short segments compress better",false,"Compression does that; segmentation does not."),
  C("to avoid producing multiple bitrates for different network speeds and screens",false,"Several bitrates are produced alongside segmentation."),
  C("to remove the need for a CDN, as segments are tiny and cheap",false,"Segments are exactly what CDNs distribute to viewers.")]),
 Q("A viewer's bandwidth drops mid-broadcast. What keeps the stream playing?",[
  C("the server resends the whole video at a lower resolution",false,"There is no finished video in a live stream — only recent segments."),
  C("the player switches to a lower-bitrate rung listed in the manifest",true,"Adaptive bitrate streaming is built from the ladder made during encoding."),
  C("the CDN grows the buffer until bandwidth returns",false,"A bigger buffer adds delay rather than fixing the drop."),
  C("the viewer switches from HLS to RTC",false,"RTC is for conversations, not broadcast delivery.")])
],
"netflix-caching":[
 Q("Which EVCache use makes the cache the only store read online?",[
  C("Lookaside caching, where the cache sits beside the database",false,"In lookaside, the database is still the source of truth."),
  C("Home pages precomputed nightly and read as a primary store",true,"The home page is built offline, and online services only read EVCache."),
  C("Playback session state, kept while a title is streaming",false,"Sessions are transient state shared across services."),
  C("UI strings and translations, served to every device",false,"Those are async-published, high-volume data — not the whole read path.")]),
 Q("In a lookaside cache, what happens when a key is missing?",[
  C("the request fails until somebody manually refills the cache entry",false,"The request continues to the backend."),
  C("the service reads the database and fills the cache for next time",true,"Miss → backend service → database → cache fill."),
  C("the cache silently returns an empty home page",false,"That is the failure mode of a primary-store cache, not a lookaside one."),
  C("the viewer is redirected to another region",false,"Regions do not fix a cache miss.")])
],

/* ---------- Unit 15 · Build the Giants: Social & Mail ---------- */
"twitter-for-you":[
 Q("Why cut roughly 500 million candidate tweets down to about 1,500 before ranking?",[
  C("so the ranking model can see only posts from people you follow",false,"Follow graph is only one candidate source — the cut is about cost, not ownership."),
  C("the heavy scorer can only afford a small pool, so cheap rules prune first",true,"Global filtering throws away most of the pool so the neural ranker sees a manageable set."),
  C("because a neural network cannot process more than 1,500 inputs at all, whatever hardware it runs on",false,"The limit is a latency and cost choice, not a hard model limit."),
  C("so that ads can be inserted before the tweets are scored",false,"Ads are injected at the final mixing stage, after ranking.")]),
 Q("A ranked feed is dominated by the same author and the same story. Which stage should fix that?",[
  C("candidate sourcing, the first stage of the pipeline",false,"Sourcing adds choices; it does not remove repetition from the chosen set."),
  C("feature hydration, which attaches data before scoring",false,"Hydration gathers signals for scoring; it does not enforce variety."),
  C("diversity filtering (caps repeat authors)",true,"That is exactly the job of the second filtering stage."),
  C("global filtering, applied to every tweet alike",false,"Global filtering happens before ranking and checks eligibility, not variety.")])
],
"design-gmail":[
 Q("Alice sends a message to Bob's Gmail address. How does Bob's client normally read it?",[
  C("SMTP pushes it from Gmail straight onto Bob's screen as soon as it arrives",false,"SMTP moves mail between servers; clients retrieve it another way."),
  C("through IMAP or POP3, pulling from the mailbox stored on Gmail's servers",true,"Retrieval is a pull from a mailbox that has already been filled."),
  C("by querying DNS MX records each time it opens",false,"MX records tell senders where to deliver, not recipients how to read."),
  C("the message waits in Alice's client until Bob comes online",false,"The sender's server accepts and stores it; Alice can go offline.")]),
 Q("The next mail server is down for an hour. What should the sending MTA do?",[
  C("drop the message and ask Alice to send it again once the server is back",false,"A mail server queues and retries rather than discarding accepted mail."),
  C("deliver it to a CDN edge instead",false,"CDNs are not part of the SMTP relay path here."),
  C("hold it in a durable queue and retry until it can be accepted",true,"Store-and-forward makes an outage a delay, not a loss."),
  C("forward it to Bob's phone directly over IMAP",false,"IMAP is a retrieval protocol to a client, not a relay mechanism.")])
],
"reddit-architecture":[
 Q("Why are votes and link submissions sent through RabbitMQ instead of being handled inline?",[
  C("so requests return fast and workers absorb bursts and retry work",true,"The guide describes expensive operations being deferred to async job workers."),
  C("because Postgres cannot store votes at all, even at small scale",false,"Postgres is Reddit's core data store; the queue is about load and latency."),
  C("so that Fastly can cache the vote response at the edge for every other reader of the thread",false,"A CDN caches reads, not user writes."),
  C("because GraphQL Federation requires a message queue between every pair of subgraphs",false,"Federation and the write path are independent choices.")]),
 Q("What problem does Debezium's change data capture solve in Reddit's stack?",[
  C("it replaces Postgres with Cassandra for all the core entities Reddit stores",false,"The two stores coexist for different workloads."),
  C("it compresses memcached entries so more fit in memory",false,"Compression is not what CDC is for."),
  C("it streams DB changes so caches and replicas stay consistent after writes",true,"CDC publishes changes from the source database instead of relying on multiple coordinated writes."),
  C("it authenticates GraphQL queries from mobile apps",false,"Authentication is not the role of CDC.")])
],

/* ---------- Unit 16 · Mobility & Commerce ---------- */
"uber-api-layer":[
 Q("In the guide’s first-generation Uber architecture, what did the dispatch service do?",[
  C("It stored the long-term records of users and trips",false,"That was the API service’s job."),
  C("It connected a rider with a driver",true,"The dispatch service did the live rider–driver match."),
  C("It was the all-encompassing API gateway",false,"The single gateway belongs to the second generation."),
  C("It indexed nearby restaurants with geohash",false,"Geohash belongs to the separate proximity guide.")
 ]),
 Q("Why does the proximity guide encode locations as geohash prefixes?",[
  C("So a radius search can use an index instead of computing distance to every row",true,"Prefix lookups shrink the candidate set before any precise distance work."),
  C("Because latitude and longitude cannot be stored in a SQL database",false,"They can; the problem is the cost of scanning all of them."),
  C("To make every grid cell hold roughly the same number of restaurants",false,"The guide explicitly notes that skew between dense and empty cells remains."),
  C("To remove the need for any distance calculation at all",false,"An exact distance check is still applied to the finalists.")
 ])
],
"airbnb-soa":[
 Q("Which Airbnb service role is the entry point for all reads and writes of a data entity?",[
  C("The data service",true,"Data services sit at the bottom layer and own the entity."),
  C("The derived data service",false,"Derived services read from data services and apply light logic."),
  C("The middle-tier service",false,"The middle tier holds logic that does not fit at the data layers."),
  C("The presentation service",false,"Presentation services aggregate results for clients.")
 ]),
 Q("What had to happen before Airbnb could eliminate the Monorail?",[
  C("All reads and writes had to move to the new services",true,"The guide says the monolith was removed after the full migration."),
  C("It had to be kept on as a read replica",false,"Keeping a second owner for the same data is the problem, not the fix."),
  C("Every service had to be rewritten in Ruby on Rails",false,"Rails was the old monolith, not a migration requirement."),
  C("The gateway had to be moved inside it",false,"The gateway fronts the services; it is not part of the monolith.")
 ])
],
"ecommerce-workflow":[
 Q("In the e-commerce workflow, what happens just before the customer pays?",[
  C("Order management reserves stock in the inventory system",true,"The guide reserves stock first and then takes payment."),
  C("Transportation ships the parcel",false,"The outbound order comes after payment."),
  C("The promotion system defines coupons",false,"Promotions are set up earlier, before the customer orders."),
  C("Procurement settles invoices with suppliers",false,"That is a separate business-area flow.")
 ]),
 Q("In Amazon’s Brazil build system, what is a version set?",[
  C("A private set of package versions for a package’s dependencies",true,"Version sets give teams an isolated space for their dependency choices."),
  C("A list of planned release dates for each package in the build",false,"It is a collection of package versions, not a schedule."),
  C("The ARM build target that CI compiles every package for",false,"ARM is one of the platforms the package builder supports."),
  C("The public CI schedule that decides when master commits are built",false,"The public default space is called ‘live’, not a version set.")
 ])
],

/* ---------- Unit 17 · Payments ---------- */
"payment-system-design":[
 Q("What triggers the payment service to call more than one payment executor?",[
  C("A single checkout can contain items from several sellers",true,"The guide gives a multi-seller checkout as its example: one payment event, one executor per payment order."),
  C("Each seller runs a separate payment service",false,"There is one payment service; it fans the event out to executors."),
  C("The wallet is updated once per seller",false,"Wallet updates happen after execution, not before the fan-out."),
  C("Settlement files arrive in several parts",false,"Settlement files arrive nightly and are unrelated to the fan-out.")
 ]),
 Q("Which mismatch is treated as a temporary break in reconciliation?",[
  C("An internal record at 23:59:55 appearing as 00:00:30 externally",true,"The guide labels this cut-off case a temporary break and re-checks it against the next day's records."),
  C("A buyer debit that has no matching seller credit anywhere in the ledger",false,"That is a real bookkeeping error, not a cut-off break."),
  C("Two systems using different date formats",false,"Format differences are handled by a normalisation layer."),
  C("A PSP that never sends any settlement file",false,"That is a missing file, not a cut-off mismatch.")
 ])
],
"upi-in-india":[
 Q("What does NPCI do when Bob links his SBI account to bob@axis?",[
  C("Acts as a switch and resolves the VPA to the issuing bank",true,"The guide describes NPCI switching between acquiring and issuing banks to resolve account details from a VPA."),
  C("Creates the VPA on its own without involving any bank or app",false,"The payment app creates the VPA with the acquiring bank."),
  C("Moves Bob's money into an NPCI wallet that holds it until he pays",false,"The rail coordinates accounts; the money stays at the banks."),
  C("Removes the need for a PIN",false,"Bob still sets a PIN for two-factor authentication at the issuing bank.")
 ]),
 Q("Which two account movements does NPCI instruct in the direct-payment example?",[
  C("Debit Alice's HDFC account and credit Bob's SBI account",true,"The guide lists the debit of INR 100 at HDFC and the instruction to add INR 100 at SBI."),
  C("Debit the acquiring bank and credit the payment app",false,"Acquiring banks carry the request, not the money being moved."),
  C("Debit PhonePe and credit NPCI",false,"Neither is where the payer's or payee's money sits."),
  C("Credit Alice and debit Bob",false,"That reverses the direction of the payment.")
 ])
],
"avoiding-double-payment":[
 Q("How does the guide build an exactly-once payment?",[
  C("Retry for at least once, plus an idempotency check for at most once",true,"Exactly-once is defined as the combination of the two guarantees."),
  C("Send every payment twice and compare both results before charging the buyer",false,"That would create duplicates rather than prevent them."),
  C("Remove retries so each request is sent only once",false,"That gives at-most-once but loses the at-least-once guarantee."),
  C("Let the PSP decide how many times to charge",false,"The design places the responsibility on the payment system's own API.")
 ]),
 Q("Where does the idempotency key come from and how is it sent?",[
  C("A client-generated UUID carried in an Idempotency-Key HTTP header",true,"The guide recommends a client-generated UUID sent as an HTTP header."),
  C("A value the PSP assigns to each card",false,"The key belongs to a request, not to a card."),
  C("A timestamp the server invents after receiving the request",false,"The key must be generated by the client so retries can reuse it."),
  C("The buyer's UPI ID",false,"A UPI ID identifies an account, not a single payment attempt.")
 ])
],

/* ---------- Unit 18 · Search & Maps ---------- */
"how-search-engines-work":[
 Q("Which set of stages matches the search guide's three core processes?",[
  C("Crawling, indexing, and serving",true,"The guide splits search into discovery, organising the index, and answering queries."),
  C("DNS, TCP, and rendering",false,"Those are the browser-journey guide's steps, not the search engine's three processes."),
  C("Geocoding, routing, and tiles",false,"Those are the three parts of the Maps design."),
  C("WebSocket, queue, and transform",false,"Those belong to the collaborative editor design.")
 ]),
 Q("After a browser cache miss, what happens next in the 'type google.com' guide?",[
  C("A DNS lookup through root, TLD and authoritative servers",true,"The guide sends a cache miss into DNS resolution, which returns the IP address."),
  C("The page is rendered immediately from the cache",false,"A cache miss means the browser has to go and find the address first."),
  C("The authoritative DNS server draws the page",false,"DNS resolves a name to an IP; it never produces page content."),
  C("A crawler downloads the page into the index",false,"Crawling belongs to the search-engine guide, not the browser journey.")
 ])
],
"design-google-maps":[
 Q("Why does the Maps guide serve tiles through a CDN?",[
  C("Tiles are static and rarely change, so caching them near users is cheap",true,"The guide calls tiles static and recommends a CDN backed by cloud storage."),
  C("Every user needs a uniquely generated tile, so nothing could be reused or cached",false,"The same static tile serves every user; that is what makes caching worthwhile."),
  C("The CDN recomputes the best route for each user’s request",false,"Routing is the navigation service's job, not the tile path's."),
  C("Tiles are encrypted separately for each viewer by the CDN edge",false,"Nothing in the design calls for per-viewer tile encryption.")
 ]),
 Q("What does the route planner do first in the navigation flow?",[
  C("Calculate the top-K shortest paths between A and B",true,"The guide lists three steps in order: shortest paths, time estimates, then ranking."),
  C("Rank the paths by predicted travel time",false,"Ranking is the third step, after estimating each path's time."),
  C("Resolve the address to latitude and longitude",false,"That is the separate geocoding service's job."),
  C("Blur faces and plates in street imagery",false,"That is an entirely different Maps feature, not part of routing.")
 ])
],
"how-google-docs-works":[
 Q("Where are editing operations persisted before they are transformed?",[
  C("In a message queue",true,"The guide says operations are persisted in a message queue before the file operation server consumes them."),
  C("In a temporary buffer in the browser",false,"A client-side buffer would vanish on disconnect; the guide puts the queue on the server side."),
  C("In a CDN edge cache",false,"The CDN has no role in the collaborative editing pipeline."),
  C("In the geocoding index",false,"That belongs to the Maps design.")
 ]),
 Q("Which conflict-resolution algorithm does the guide say Google Docs uses?",[
  C("Operational transformation (OT)",true,"The guide cites its Wikipedia page for the claim that Google Docs uses OT."),
  C("CRDT, to the exclusion of the others",false,"The guide calls CRDT an active research area rather than the reported choice."),
  C("Differential synchronisation only",false,"It is listed as one common approach, not the one attributed to Google Docs."),
  C("None — the last edit always wins",false,"Blind last-write-wins is exactly the conflict problem the algorithms address.")
 ])
]
};


/* ---------- Predict-before-reveal (R4) ----------
   Ungraded "what breaks next?" prompts for "Case:" steps, shown before the step's body and
   diagram. Keyed by lesson id, then the exact step title. Not part of QUIZ_BANK: they never
   feed exams, Review or XP. Add a prompt by adding an entry; steps without one are unchanged. */
function P(q,cs){return{q:q,choices:cs};}
var PREDICT_BANK={
"vertical-horizontal":{
 "Case: the flash sale":P("Two servers handle noon traffic fine. A flash sale makes traffic jump 5× in two minutes, and the autoscaler starts new servers that take about three minutes to boot. What happens in those first minutes?",[
  C("Two servers cover only part of the load, so users see errors",true,"Autoscaling reacts; it cannot predict. Capacity arrives after the spike does."),
  C("Nothing, because the autoscaler adds capacity instantly and for free",false,"New servers need minutes to boot and warm up, so the gap is real."),
  C("The database scales itself up to absorb the extra traffic on its own",false,"The bottleneck is the app tier that is still booting, not the database.")])},
"load-balancing":{
 "Case: deploying without downtime":P("You must ship version 2 to three servers behind a load balancer without users seeing an error. What should the balancer do with the first server before it is updated?",[
  C("Drain it: no new requests, finish in-flight ones, then update",true,"Draining lets in-flight requests complete; the server rejoins after it passes its health check."),
  C("Restart it immediately and let the clients’ retries sort it out",false,"Cutting live requests off mid-flight shows users errors."),
  C("Update every server at the same moment so that versions never mix",false,"Updating all at once removes all capacity and guarantees downtime.")])},
"stateless":{
 "Case: files on a local disk":P("Alice uploads a new avatar. Server A saves the file to its own disk and shows it fine. Her next page load is served by Server B. What does she see?",[
  C("A broken image, because Server B does not have the file",true,"Files are state too: a local disk belongs to one server only."),
  C("The avatar, because the load balancer copies files between servers",false,"Load balancers route requests; they do not replicate disks."),
  C("Her old avatar, because B caches every upload automatically",false,"B never received the upload, so there is nothing for it to cache.")])},
"caching":{
 "Case: the cache stampede":P("The home page is the hottest cache key: 2,000 reads a second, and the database sits at 8% load. The key's TTL runs out. What happens in the next instant?",[
  C("Every request misses at once and the database stalls",true,"One expiry turns into a wall of identical queries: a cache stampede."),
  C("The cache quietly refills the key from the database once, and everyone waits",false,"Nothing coordinates a single refill, so each request fetches for itself."),
  C("The database ignores the repeats, because they are identical queries and merged",false,"The database runs each one; identical queries are not merged for you.")]),
 "Case: asking for what isn’t there":P("A crawler requests product IDs that do not exist, one after another. Each request misses the cache and the database finds no row. What does the cache do for these requests?",[
  C("Nothing: with no row to store, every repeat is a miss",true,"With nothing to cache, the cache gives no protection: cache penetration."),
  C("It stores the empty answer automatically after the very first miss",false,"Plain caches only store what they are given; an empty result is not stored by default."),
  C("It blocks the crawler once it notices the pattern of requests",false,"A cache has no notion of abusive callers; that is not its job.")])},
"cdn":{
 "Case: never cache someone’s cart":P("A config change tells the CDN to cache every page for 5 minutes, including cart pages. Bob opens his cart, then Alice opens hers a second later. What does Alice get?",[
  C("Bob's cart, served from the edge copy",true,"Pages that depend on who is asking must be marked Cache-Control: private or no-store."),
  C("Her own cart, because the CDN reads her session cookie",false,"A cache keys on the URL unless told otherwise; it will not vary by user by itself."),
  C("An error, because two people cannot open one cached page",false,"Edges happily serve one cached copy to many people, which is exactly the problem.")])},
"sql-nosql":{
 "Case: “red running shoes”":P("Shoppers type free text into a search box and SQL answers with WHERE name LIKE '%red%' over millions of rows. What is wrong with that approach?",[
  C("It is slow and cannot rank, forgive typos or match “shoes”",true,"A search engine builds an inverted index: for each word, the documents containing it."),
  C("It returns wrong rows, because LIKE is case sensitive everywhere",false,"Case handling is a detail; the real limits are speed and relevance."),
  C("It cannot run at all on tables with millions of rows, so it times out",false,"It runs, just slowly, and with no ranking or typo tolerance.")])},
"indexes":{
 "Case: queries the index can’t help":P("There is an index on email. Marketing runs WHERE email LIKE '%@gmail.com'. What does the database do?",[
  C("A full scan: the index is sorted by the start of each email",true,"A leading wildcard defeats a sorted index; so do functions like LOWER(email) on a plain index."),
  C("It uses the index and finds every Gmail address quickly, in order",false,"The index orders values by their beginning, not their ending."),
  C("It builds a new index on the fly for this one query, then drops it",false,"Databases do not create indexes for you mid-query.")]),
 "Case: the index nobody uses":P("Support queries WHERE country = 'US', and 40% of the 20 million rows match. You add an index on country. Will the database use it?",[
  C("Probably not: a full read of the table is cheaper",true,"An index pays off when it is selective, narrowing the search to a small fraction of rows."),
  C("Yes, an index always speeds up an equality filter, whatever the data",false,"With so many matches, following the index costs more than a plain scan."),
  C("Yes, and it also makes every insert cheaper than before",false,"Every extra index makes each insert do more work, for nothing here.")])},
"storage-engines":{
 "Case: a firehose of writes":P("A B-tree database now takes 200,000 small writes a second, each for a different key. The log keeps up because it is sequential. What becomes the limit?",[
  C("Flushing scattered dirty pages: slow random disk writes",true,"Checkpoints fall behind; throughput is capped by random write speed."),
  C("The log, which cannot append that fast even though it is sequential",false,"The log is sequential, so it keeps up easily."),
  C("Memory, because the keys cannot be hashed fast enough on the CPU",false,"The cost is flushing pages, not computing hashes.")]),
 "Case: where is my key?":P("In an LSM tree, a key last written long ago, or one that does not exist, could be in any SSTable. Checking newest to oldest, what does a lookup cost?",[
  C("A search of every file, hence Bloom filters per file",true,"A Bloom filter says “definitely not in this file” without touching the disk."),
  C("Nothing extra, because the memtable always holds every key ever written",false,"The memtable holds only recent writes."),
  C("One read, because all keys are stored together in a single sorted file",false,"Writes create many SSTables; one sorted file exists only after merging them.")]),
 "Case: rows or columns?":P("An analyst runs SELECT SUM(price) over two billion orders with 40 columns. In a row store, how much of the data does the query read?",[
  C("All 40 columns of every row, just to add up one",true,"A column store reads only price, about a fortieth of the data, and compresses it well."),
  C("Only the price column, because the engine skips the rest",false,"A row store keeps each row together, so it cannot skip columns on disk."),
  C("Just the index, because aggregates are stored there",false,"A plain index does not hold running sums for arbitrary queries.")])},
"replication":{
 "Case: the 20-minute report":P("Finance points a 20-minute report at a follower that also serves the app's reads. What happens to that follower?",[
  C("It grinds to a halt and falls minutes behind",true,"Give heavy queries a dedicated analytics replica the app never reads from."),
  C("Nothing, because followers are only ever used for backups and failover",false,"Followers serve reads, which is why this one is shared with the app."),
  C("The leader takes over the report automatically and finishes it faster",false,"Replication does not move queries to the leader.")]),
 "Case: the migration with no WHERE":P("A deploy runs UPDATE users SET email = NULL with no WHERE clause. The leader obeys. What do the followers do?",[
  C("Copy the mistake to every replica within a second",true,"Replicas protect against a machine failing, not a bad write; you need backups and point-in-time recovery."),
  C("Refuse the change because it affects too many rows at once",false,"Followers apply whatever the leader sends."),
  C("Keep the old emails until an administrator confirms the change",false,"Replication has no confirmation step.")])},
"sharding":{
 "Case: the celebrity":P("Hashing spreads keys evenly across shards A to D. A pop star with 50 million followers lives on shard C like any other user. What happens to shard C?",[
  C("It melts under their traffic; the others stay fine",true,"Hashing spreads keys, not traffic: a hot key, or the celebrity problem."),
  C("Nothing, because an even spread of keys means an even load",false,"Even keys do not mean even traffic when one key is far hotter."),
  C("All four shards slow down equally as the load is shared out",false,"The load lands on the one shard that owns the key.")])}
};


/* ---------- R5 additions: typed questions tagged to lesson goals ----------
   Appended with push() so existing question indexes (saved in progress) never move.
   kind: estimate | order | diagram | tradeoff | diagnose; goal indexes the lesson's goals[]. */
QUIZ_BANK["caching"].push(
 X("estimate",2,"Without a cache the database serves 2,000 reads a second. With a 90% hit rate, about how many reads still reach it?",[
  C("About 200 a second",true,"Only the 10% of reads that miss go to the database: 10% of 2,000."),
  C("About 1,800 a second",false,"That is the hits, not the misses. Hits never reach the database."),
  C("About 20 a second",false,"That would be a 99% hit rate."),
  C("Still about 2,000 a second",false,"The cache absorbs every hit, so database load drops sharply.")]),
 X("diagram",1,"In this diagram, which statement is true about the app server?",[
  C("It talks to the cache and to the database",true,"The cache-aside pattern: the app checks the cache, and on a miss reads the database itself."),
  C("It talks only to the cache, and the cache reads the database",false,"In cache-aside the cache never reads the database; the app does."),
  C("The users talk to the cache directly",false,"Users reach the app server; the app server uses the cache."),
  C("The database writes into the cache by itself",false,"Nothing links the database to the cache; the app fills the cache.")],2),
 X("tradeoff",3,"You cut every TTL from 10 minutes to 10 seconds. What is the main trade-off?",[
  C("Fresher data, but more misses and more database load",true,"Short TTLs shrink staleness and lower the hit rate, so more reads reach the database."),
  C("Staler data, but fewer database reads",false,"A shorter TTL makes data fresher, not staler."),
  C("No change, because TTLs only affect eviction order",false,"A TTL sets when an entry expires; eviction order is a separate policy (LRU)."),
  C("Fewer misses, because entries are replaced sooner",false,"Entries expiring sooner means more misses, not fewer.")]),
 X("diagnose",4,"500 keys were cached at deploy time with the same 60-second TTL, and the database spikes every minute. What fixes it?",[
  C("Add random jitter to each TTL",true,"Jitter stops many keys from expiring in the same moment."),
  C("Use a bigger cache",false,"Size is not the problem; the keys all expire together."),
  C("Switch eviction from LRU to LFU",false,"Eviction decides what to drop when full. These keys expire by TTL."),
  C("Remove the TTL from every key",false,"Without TTLs, stale data would never disappear if an invalidation were missed.")])
);
QUIZ_BANK["load-balancing"].push(
 X("estimate",2,"Three servers each handle 100 requests a second. Health checks pull one out. What can the pool handle now?",[
  C("About 200 requests a second",true,"Two healthy servers remain, 2 × 100."),
  C("Still 300, because the balancer makes up for it",false,"A balancer spreads load; it does not create capacity."),
  C("About 100 requests a second",false,"Two servers are still in the pool, not one."),
  C("Nothing, because the pool stops accepting traffic",false,"Pulling a dead server out is exactly what keeps the pool serving.")]),
 X("diagnose",1,"Every third request is a heavy export, and under round robin they all land on Server B. What helps most?",[
  C("Least connections",true,"A server stuck on slow work holds more open connections, so it gets less new work."),
  C("More round-robin rotations per second",false,"Round robin counts requests, not work, however fast it turns."),
  C("Remove the health checks",false,"Health checks detect failure; they do not affect how work is split."),
  C("Add a second DNS record",false,"That adds another front door but does not fix uneven request costs.")]),
 X("diagram",3,"In this diagram, what is the Standby LB there for?",[
  C("To take over the shared address if the active LB fails",true,"They exchange heartbeats; the standby claims the virtual IP when they stop."),
  C("To serve half of the traffic alongside the active LB",false,"Active-passive means the standby carries no traffic until failover."),
  C("To store copies of the requests for later",false,"A load balancer forwards requests; it is not a store."),
  C("To check the health of Servers A, B and C",false,"Health checks are the active balancer's job; the standby watches the active LB.")],7),
 X("tradeoff",4,"You want /api/* on one server pool and /images/* on another. What do you need?",[
  C("A layer 7 balancer",true,"Only layer 7 reads the HTTP path, so it can route by it."),
  C("A layer 4 balancer",false,"Layer 4 sees only IP addresses and ports, so it cannot tell the paths apart."),
  C("Round robin across all servers",false,"That would send images and API calls to the same servers."),
  C("Least connections",false,"That is a choice of server, not a way to read the URL path.")])
);
QUIZ_BANK["indexes"].push(
 X("estimate",1,"Halving 50 million sorted entries until one is left takes roughly how many steps?",[
  C("About 26",true,"2²⁶ is about 67 million, so about 26 halvings narrow 50 million down to one."),
  C("About 500",false,"Halving shrinks the range far faster than that."),
  C("About 50,000",false,"That is closer to reading a thousandth of the table; halving needs far fewer steps."),
  C("About 25 million",false,"That is the number of steps if you checked half the rows one by one.")]),
 X("diagnose",4,"There is an index on email, yet WHERE LOWER(email) = 'a@b.com' scans the whole table. Why?",[
  C("The index stores the original values, not lowercased ones",true,"A function on the column hides the stored order, so a plain index cannot help."),
  C("Indexes only work on numbers",false,"B-trees index text just fine."),
  C("The table is too small for an index",false,"The table is large; the scan is the problem."),
  C("LOWER cannot run inside a WHERE clause",false,"It runs fine, just without using the plain index.")]),
 X("tradeoff",2,"A table takes 5,000 inserts a second and few queries, and someone adds 8 indexes “just in case”. What do you mostly get?",[
  C("Slower inserts and more disk and memory use",true,"Every insert must also update each index, which also takes space."),
  C("Faster inserts, because rows are sorted",false,"Sorting is work done at write time, which slows inserts down."),
  C("Nothing at all, because unused indexes are free",false,"They cost write time and space whether or not queries use them."),
  C("Faster inserts and queries together",false,"Indexes help queries and cost inserts.")]),
 X("diagnose",3,"A table has an index on (country, city). Which query can use it?",[
  C("WHERE country = 'US'",true,"The index is sorted by country first, so the leftmost column works on its own."),
  C("WHERE city = 'Paris'",false,"Without the leftmost column the index cannot narrow the search, so it falls back to a scan."),
  C("Neither, composite indexes cannot be used alone",false,"The leftmost column on its own is exactly what it supports."),
  C("Any query on either column",false,"Order matters: it works from the leftmost column.")])
);
QUIZ_BANK["replication"].push(
 X("estimate",1,"One leader is 90% busy, mostly with reads, and you add two followers that take all the reads. Roughly what is the leader's load afterwards?",[
  C("Much lower, near the share spent on writes",true,"The reads move away, leaving mainly the writes."),
  C("Still about 90%, since writes follow reads",false,"Writes stay on the leader but reads leave it."),
  C("About 30% of the original, split evenly between three machines",false,"The leader still takes every write, so it is not an even three-way split."),
  C("Zero, because followers take over all work",false,"The leader still takes every write.")]),
 X("diagram",0,"In this diagram, what flows out of the leader?",[
  C("Replication to each follower",true,"The leader streams every change to the followers."),
  C("Reads from the app",false,"The app sends reads to the followers in this picture."),
  C("Writes to the users",false,"Writes come into the leader from the app; they do not go out to users."),
  C("Nothing, the followers copy it on their own",false,"The leader ships the changes through the replication log.")],2),
 X("diagnose",2,"Alice renames herself, reloads, and sees her old name. What is going on?",[
  C("The read hit a follower that has not caught up yet",true,"Async replication ships changes a moment later, so followers can lag."),
  C("The leader lost the write",false,"The leader confirmed the write, so it has the new name."),
  C("The cache of her browser is broken",false,"This is the classic replication-lag symptom, not a browser fault."),
  C("Followers refuse writes from the leader",false,"Followers replay the leader's changes; they do not refuse them.")]),
 X("tradeoff",3,"The leader dies and a follower that was a few seconds behind is promoted. What can happen?",[
  C("Writes the old leader had not shipped may be lost",true,"Async followers can be behind, so the last few changes may vanish."),
  C("Nothing, because followers are always identical",false,"Asynchronous followers can lag behind the leader."),
  C("Reads stop working until the old leader returns",false,"Reads keep working because the followers still have the data."),
  C("The new leader refuses writes forever",false,"After promotion the app points its writes at it and writes resume.")])
);
QUIZ_BANK["sharding"].push(
 X("estimate",3,"A query that must ask every one of 8 shards and merge the answers is as slow as…",[
  C("The slowest shard",true,"Scatter–gather waits for every shard to answer."),
  C("The fastest shard",false,"The merge cannot finish until all shards have replied."),
  C("The average of the shards",false,"A single slow shard holds up the whole answer."),
  C("One shard, divided by 8",false,"Splitting does not make this query 8 times faster; it waits for the last reply.")]),
 X("estimate",4,"You grow from 4 shards to 5 with hash % N. About what share of users change shard?",[
  C("About 80%",true,"For most keys the remainder changes when N changes from 4 to 5."),
  C("About 20%",false,"That is the share that stays put, not the share that moves."),
  C("None, only new users move",false,"The formula changes for existing keys too."),
  C("Only the users on the new shard",false,"The new shard starts empty; most keys change their remainder.")]),
 X("diagnose",1,"New signups all land on the last shard and it is overloaded, while the first sits idle. Which shard key was likely used?",[
  C("A range of user id",true,"Ids grow with time, so the newest range gets all the new writes."),
  C("A hash of user id",false,"Hashing scatters consecutive ids across shards."),
  C("A random number per row",false,"Random placement would spread load rather than pile it up."),
  C("The row's timezone",false,"That is not what the lesson describes; ordered ids create this hot spot.")]),
 X("diagnose",2,"A pop star's like counter melts one shard. Which fix suits a write-hot key?",[
  C("Split the counter into several keys and add them up on read",true,"Writes spread across shards, and a read sums the pieces."),
  C("Put a cache in front of the counter",false,"A cache helps read-hot keys, not a counter that is written constantly."),
  C("Add followers to the shard",false,"Followers help reads; every write still goes through the leader."),
  C("Move the pop star to range partitioning",false,"Ranges tend to create hot spots rather than remove them.")])
);


/* ---------- R6 additions: held-out exam questions (never shown inline) ---------- */
QUIZ_BANK["vertical-horizontal"].push(
 H("estimate",0,"A server can serve 400 requests a second and 480 arrive every second. About what share of requests cannot be served?",[
  C("About 17%",true,"80 of the 480 arriving requests exceed capacity, so 80 ÷ 480."),
  C("About 20%",false,"That divides by capacity (80 ÷ 400) instead of by what arrives."),
  C("About 83%",false,"That is the share that can be served, not the share that cannot."),
  C("None, because requests simply queue forever",false,"Queues grow, latency balloons and some requests time out, so some are lost.")]),
 H("tradeoff",2,"Four 96-vCPU servers or one huge machine: what do you mainly gain from the four?",[
  C("No hard ceiling, and failures are partial",true,"Scaling out adds servers freely and each is a small slice of the whole."),
  C("No code changes at all",false,"That is the appeal of scaling up; scaling out needs some code changes, such as stateless servers."),
  C("Faster single requests",false,"One request still runs on one server, so it is not faster."),
  C("Cheaper at every size",false,"Mid-size machines are good value, but the lesson makes no such claim at every size.")]),
 H("diagnose",3,"A shop's servers sit near 5% CPU every night yet cost the same as at the 8 p.m. peak. What addresses the waste?",[
  C("An autoscaler that scales in overnight",true,"It follows demand, scaling in overnight (never below two) and out again in the evening."),
  C("Buying a larger machine",false,"A bigger machine would be idle even more of the time."),
  C("Adding a standby for every server",false,"Standbys add cost rather than remove it."),
  C("Turning off the load balancer at night",false,"The balancer is what lets traffic reach the remaining servers.")])
);
QUIZ_BANK["load-balancing"].push(
 H("diagnose",2,"Server C crashed and users noticed nothing. Which feature made that possible?",[
  C("Health checks that drop a failing server",true,"A server that misses several probes in a row is removed until it recovers."),
  C("Sticky sessions",false,"Sticky sessions pin users to a server, which makes a crash more visible."),
  C("Round robin",false,"Round robin keeps handing out servers in turn, including dead ones, unless health checks remove them."),
  C("Layer 7 routing",false,"Reading the path does not detect a crashed server.")]),
 H("estimate",3,"The active load balancer dies and a standby takes over its virtual IP. What is the worst case for clients?",[
  C("A few in-flight requests are retried",true,"Clients keep the same address; only requests mid-flight at that instant are retried."),
  C("Hours of downtime until someone repairs it",false,"The standby claims the address within seconds."),
  C("Every client must learn a new address",false,"The virtual IP is the address clients use, so it does not change."),
  C("All servers behind it must restart",false,"The servers were healthy throughout.")])
);
QUIZ_BANK["stateless"].push(
 H("diagnose",1,"A site uses sticky sessions and Server A crashes. What do the users pinned to A experience?",[
  C("They are signed out and their carts are empty",true,"Their session lived in A's memory, which died with it."),
  C("Nothing, because the session is copied everywhere",false,"With sticky sessions the state lives only on the server that created it."),
  C("A slower site until A returns",false,"The state is gone, not merely delayed."),
  C("Their cookies are deleted by the load balancer",false,"The cookie is fine; the session it points to no longer exists.")]),
 H("tradeoff",3,"What is the main drawback of carrying state in a signed token such as a JWT?",[
  C("It cannot easily be cancelled before it expires",true,"Servers just verify the signature; there is no central record to revoke."),
  C("Every server must store every user's session",false,"Tokens avoid exactly that: no store is needed."),
  C("It needs sticky sessions",false,"Any server can verify a token, so stickiness is not needed."),
  C("It cannot be verified without a database lookup",false,"Verifying the signature needs no lookup.")])
);
QUIZ_BANK["caching"].push(
 H("order",1,"On a cache miss in the cache-aside pattern, which order is right?",[
  C("Cache, then database, then fill the cache",true,"The app owns the whole sequence; the next read for the same key is a hit."),
  C("Read the database, check the cache, return",false,"The cache is checked first so that hits skip the database."),
  C("Check the cache, return empty, let the cache fetch the data",false,"In cache-aside the cache never fetches; the app does."),
  C("Write to the cache first, then read the database",false,"There is nothing to write until the database has been read.")]),
 H("diagnose",4,"A crawler asks for thousands of product ids that do not exist, and every request reaches the database. Which pair of fixes helps?",[
  C("Negative caching plus a Bloom filter",true,"Remember “not found” for repeats, and rule out never-seen ids cheaply."),
  C("A longer TTL plus more followers",false,"Missing ids leave nothing to cache, so TTL length does not matter."),
  C("LFU eviction plus a larger cache",false,"Eviction and size do nothing for keys that were never stored."),
  C("Request coalescing alone",false,"That helps one hot key at expiry, not many different missing ids.")])
);
QUIZ_BANK["cdn"].push(
 H("diagnose",2,"You replaced logo.png but users still see the old logo for hours. What is the lasting fix?",[
  C("Fingerprint the file name per version",true,"A new name can never be mistaken for the old file, so files can be cached for a year."),
  C("Lower the TTL on the HTML to zero",false,"The edges cache the image, not just the page that points to it."),
  C("Ask users to clear their cache",false,"That does not scale and cannot reach every copy."),
  C("Move the origin closer to users",false,"Distance is not the problem; stale cached copies are.")]),
 H("tradeoff",4,"A file goes viral and hundreds of edge servers all miss at once. What shields the origin?",[
  C("An origin shield, a mid-tier cache",true,"Only the shield asks the origin, so each file is fetched once."),
  C("A longer round trip to the origin",false,"Slowing the trip does not reduce the number of requests."),
  C("Purging every edge",false,"Purging would make every edge miss again."),
  C("Marking the file Cache-Control: private",false,"Private would stop edges from caching it at all.")])
);
QUIZ_BANK["sql-nosql"].push(
 H("diagnose",1,"A catalog table has grown hundreds of mostly-empty columns because every product type has different fields. What fits that data better?",[
  C("A document store with per-record shapes",true,"A shoe and a laptop can hold different fields with no migration."),
  C("More indexes on the table",false,"Indexes speed lookups; they do not fix a table with the wrong shape."),
  C("A key–value store with joins",false,"Key–value stores have no joins."),
  C("A bigger database server",false,"The shape of the data is the issue, not machine size.")]),
 H("tradeoff",3,"Which choice fits an app that moves money between accounts?",[
  C("A relational database with transactions",true,"Both updates happen or neither does."),
  C("A key–value store, because it is fastest",false,"Speed does not give you multi-record transactions."),
  C("A search engine as the source of truth",false,"Search stores are copies fed from the source of truth."),
  C("A document store with no schema",false,"Flexible shapes do not make a transfer all-or-nothing.")])
);
QUIZ_BANK["indexes"].push(
 H("estimate",0,"A table has 50 million rows and no index on email. A login lookup by email must do what?",[
  C("Scan the rows one after another",true,"With nothing to guide it the database does a full table scan."),
  C("Read about 26 rows",false,"That is roughly how many halvings a sorted index needs, not a scan."),
  C("Read a single page",false,"Only an index can narrow the search to a few pages."),
  C("Nothing, because the primary key helps",false,"The primary key is a different column from email.")]),
 H("diagnose",4,"A query on country = 'US' ignores the index although 40% of the rows match. Why is that sensible?",[
  C("Per-row page hops cost more than one scan",true,"An index pays off only when it narrows the search to a small fraction."),
  C("The index must be corrupt",false,"The planner chose a plain scan because it is cheaper."),
  C("Indexes never work on text columns",false,"Text columns index fine."),
  C("The planner cannot read the index",false,"It can; here it estimates a scan to be cheaper.")])
);
QUIZ_BANK["storage-engines"].push(
 H("diagnose",0,"A database confirms every write as “saved” from memory and copies pages to disk every few seconds. Power fails. What is lost?",[
  C("Changes since the last background copy",true,"Memory vanishes when the process stops, so unsaved changes are gone."),
  C("Nothing, because memory survives a power cut",false,"Memory is the part that does not survive."),
  C("Only the oldest rows",false,"The newest changes are at risk, not the oldest."),
  C("Only the indexes",false,"Any change not yet on disk can be lost.")]),
 H("diagnose",3,"A key was last written long ago in an LSM tree, and a lookup checks every file. Which trick avoids most of that work?",[
  C("A Bloom filter on each file",true,"It says “definitely not in this file” without reading it."),
  C("A bigger memtable",false,"The memtable holds only recent writes."),
  C("Skipping compaction",false,"Compaction reduces the number of files to search."),
  C("Writing in place",false,"LSM trees never update in place; that is the point.")])
);
QUIZ_BANK["replication"].push(
 H("diagnose",4,"A deploy runs UPDATE users SET email = NULL with no WHERE clause. Which protection brings the data back?",[
  C("A backup plus the archived log",true,"Replicas copied the mistake; only a snapshot plus the log can rewind it."),
  C("Another follower",false,"A follower would copy the damage within a second."),
  C("Synchronous replication",false,"It makes the copy of the mistake arrive sooner."),
  C("Read-your-writes routing",false,"That affects where reads go, not what the data contains.")]),
 H("estimate",2,"With synchronous replication, the leader waits for a follower before saying “saved”. What is the cost?",[
  C("Slower writes, and stalls if it is down",true,"The leader cannot confirm until the follower does."),
  C("Stale reads on the leader",false,"The leader always has the latest data."),
  C("More lag on the followers",false,"Synchronous replication removes lag for that follower."),
  C("Lost writes on failover",false,"A synchronous follower is exactly what avoids that.")])
);
QUIZ_BANK["sharding"].push(
 H("tradeoff",1,"Which shard key spreads new signups across shards instead of piling them on one?",[
  C("A hash of the user id",true,"Hashing scatters consecutive ids across shards."),
  C("The user id range",false,"New ids always land in the newest range."),
  C("The signup date",false,"Data that arrives in order piles onto one shard."),
  C("The first letter of the name",false,"Alphabetical ranges are uneven and still skewed.")]),
 H("tradeoff",3,"What makes a query like “top 10 users by followers” slow on a sharded database?",[
  C("Every shard is asked, then results merge",true,"The query is not keyed by the shard key, so it scatters and gathers."),
  C("The hash function is slow",false,"Hashing is cheap; the cost is asking every shard."),
  C("Followers are stored only on the leader",false,"The issue is not replication."),
  C("Shards cannot run SQL",false,"They can; the cost is spanning all of them.")])
);

/* Expose for the app (Review) and inject checkpoints into every lesson. */
var G=(typeof window!=="undefined")?window:globalThis;
if(G)G.QUIZ_BANK=QUIZ_BANK;
if(typeof COURSE_LESSONS!=="undefined"){
  Object.keys(QUIZ_BANK).forEach(function(id){
    var L=COURSE_LESSONS[id];if(!L||!L.steps)return;
    QUIZ_BANK[id].forEach(function(q){
      if(q.sceneStep!=null&&L.steps[q.sceneStep])q.scene=L.steps[q.sceneStep].scene||null;
    });
    var qs=[];
    QUIZ_BANK[id].forEach(function(q,i){
      if(q.held)return;   /* held-out: exam only, never inline */
      qs.push({short:"Check",chapter:"quiz",title:"Quick check",qk:id+"#"+i,quiz:q});
    });
    var idx=L.steps.length;
    if(L.steps.length&&L.steps[L.steps.length-1].chapter==="recap")idx=L.steps.length-1;
    L.steps.splice.apply(L.steps,[idx,0].concat(qs));
  });
}
if(typeof COURSE_LESSONS!=="undefined"){
  Object.keys(PREDICT_BANK).forEach(function(id){
    var L=COURSE_LESSONS[id];if(!L||!L.steps)return;
    L.steps.forEach(function(s){var p=PREDICT_BANK[id][s.title];if(p)s.predict=p;});
  });
}
if(G)G.PREDICT_BANK=PREDICT_BANK;
})();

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
  C("Power of two choices",false,"That picks two at random and uses the less busy. A different trick.")])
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
  C("availability for isolation",false,"It trades isolation for availability. The reverse."),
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
  C("MD5 or SHA-256",false,"Fast hashes are the wrong tool. A GPU tries billions per second."),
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
  C("the same artifact",true,"Never rebuild for production. You might ship a different program."),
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
  C("so no consumer sees a message the store does not have",true,"Publish only after the commit. The queue must never get ahead of the record."),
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
  C("so the original source file can be deleted as soon as one rendition is ready",false,"The source is usually kept as well."),
  C("so the CDN does not have to cache the video",false,"CDNs cache the renditions. That is how they stay fast.")])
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
  C("so the ranking model can see only posts from people you follow",false,"Follow graph is only one candidate source. The cut is about cost, not ownership."),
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
 Q("Why encode locations as geohash prefixes?",[
  C("So a radius search can use an index, not scan every row",true,"Prefix lookups shrink the candidate set before any precise distance work."),
  C("Because latitude and longitude cannot be stored in a SQL database",false,"They can; the problem is the cost of scanning all of them."),
  C("To make every grid cell hold roughly the same number of restaurants",false,"Skew between dense and empty cells remains; the grid does not fix it."),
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
  C("All reads and writes had to move to the new services",true,"The monolith was removed only after the full migration."),
  C("It had to be kept on as a read replica",false,"Keeping a second owner for the same data is the problem, not the fix."),
  C("Every service had to be rewritten in Ruby on Rails",false,"Rails was the old monolith, not a migration requirement."),
  C("The gateway had to be moved inside it",false,"The gateway fronts the services; it is not part of the monolith.")
 ])
],
"ecommerce-workflow":[
 Q("In the e-commerce workflow, what happens just before the customer pays?",[
  C("Order management reserves stock in the inventory system",true,"Stock is reserved first, and only then is payment taken."),
  C("Transportation ships the parcel out of the nearest warehouse",false,"The outbound order comes after payment."),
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
  C("A single checkout can contain items from several sellers",true,"A multi-seller checkout is the example: one payment event, one executor per payment order."),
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
 Q("What does NPCI do when Bob links his SBI account to bob@okaxis?",[
  C("Routes between the PSP banks and the account-holding banks",true,"NPCI switches messages; Axis maps the handle and SBI holds the account and PIN check."),
  C("Creates the VPA on its own without involving any bank or app",false,"The payee PSP bank creates and maps the VPA for the app."),
  C("Moves Bob's money into an NPCI wallet that holds it until he pays",false,"The rail coordinates accounts; the money stays at the banks."),
  C("Removes the need for a PIN",false,"Bob still sets a UPI PIN, checked by SBI, his account-holding bank.")
 ]),
 Q("Which two account movements happen in the direct-payment example?",[
  C("HDFC debits Alice and SBI credits Bob",true,"HDFC, the remitter bank, debits ₹100 after PIN verification; SBI, the beneficiary bank, credits Bob."),
  C("Debit the PSP bank and credit the payment app",false,"PSP banks carry the request, not the money being moved."),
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
  C("A client-generated UUID carried in an Idempotency-Key HTTP header",true,"The client generates a UUID and sends it as an HTTP header."),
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
 Q("After a browser cache miss, what happens next when you type google.com?",[
  C("A DNS lookup through root, TLD and authoritative servers",true,"The guide sends a cache miss into DNS resolution, which returns the IP address."),
  C("The page is rendered immediately from the cache",false,"A cache miss means the browser has to go and find the address first."),
  C("The authoritative DNS server draws the page",false,"DNS resolves a name to an IP; it never produces page content."),
  C("A crawler downloads the page into the index",false,"Crawling belongs to the search engine, not the browser journey.")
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
  C("Calculate the top-K shortest paths between A and B",true,"Three steps in order: shortest paths, time estimates, then ranking."),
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
/* PREDICT additions (R4) */
function PB(id,o){PREDICT_BANK[id]=Object.assign(PREDICT_BANK[id]||{},o);}

PB("storage-engines",{
 "Case: how sure is “saved”?":P("A database forces its log to disk on every commit, and commits now arrive thousands of times a second. The team changes the setting to sync once a second instead. What do they trade?",[
  C("Much higher throughput, but a crash can lose the last second of “saved” writes",true,"The dial moves between speed and durability: syncing on a timer batches the slow step and widens the loss window."),
  C("Nothing: the log still reaches disk before each commit returns",false,"Syncing on a timer means commits return before the data is on disk."),
  C("Throughput stays the same, and only the disk wears out faster",false,"Fewer syncs is exactly what multiplies throughput; wear is not the point.")])
});
PB("consistent-hashing",{
 "Case: growing a cache cluster":P("Four cache servers pick a server with hash(key) % 4. You add a fifth and the formula becomes % 5. What happens to the cache in the next minute?",[
  C("About 80% of keys now point at a different server and miss at once",true,"Changing the divisor remaps most keys, so the cache goes cold and the database takes the stampede."),
  C("Only the keys that belong on the new server move, about 20%",false,"That is what consistent hashing does, not modulo hashing."),
  C("Nothing moves, because keys stay on the server that already holds them",false,"The client recomputes the server from the formula, so the answer changes.")])
});
PB("unique-ids",{
 "Case: random ids and the index":P("A table’s primary key is a random id and the B-tree index has outgrown memory. Millions of rows are inserted a day. What happens to insert speed compared with counter ids?",[
  C("It drops several-fold, as inserts hit random cold pages",true,"Counter ids append to one warm page; random ids scatter across the whole tree and split pages everywhere."),
  C("It stays the same, because the index is sorted either way",false,"Sorted order is the same, but where each new key lands is not."),
  C("It speeds up, because random ids spread the writes evenly",false,"Even spread is good for shards, not for a single B-tree that has to fetch pages from disk.")]),
 "Case: the clock steps back":P("A machine issues Snowflake ids from its clock. Time sync notices it is two seconds fast and sets the clock back two seconds. What can go wrong in the next two seconds?",[
  C("It reuses milliseconds it already stamped, so ids repeat",true,"Snowflake ids are unique only while time moves forward. Remember the last timestamp and wait if the clock reads earlier."),
  C("Nothing, because the sequence number in each id keeps them unique",false,"The sequence restarts for each millisecond, so a repeated millisecond can repeat the same id."),
  C("The ids come out in the wrong order but stay unique",false,"They are not only out of order; the same timestamp and sequence can be issued twice.")]),
 "Case: what an id gives away":P("Your order ids count up from 1. A competitor places an order on Monday (#1004) and another on Tuesday (#1250). What have they learned?",[
  C("About 246 orders a day, and neighbouring ids to try",true,"Sequential ids leak volume and are easy to walk. Add a random public id, and always check authorization."),
  C("Nothing useful, since an order number is only a label",false,"The difference between two ids reveals the rate."),
  C("Only that you use a database, because ids look the same everywhere",false,"Sequential ids tell them far more than that.")])
});
PB("cap",{
 "Case: “last” by whose clock?":P("The US server’s clock runs 3 seconds fast. A customer saves an address through the US copy, then corrects it two seconds later through the EU copy. The copies sync with last write wins. Which address survives?",[
  C("The old one, because its timestamp is larger",true,"Wall clocks disagree. Order writes with version numbers or logical clocks, or keep both and merge."),
  C("The correction, because it really was written last",false,"Last write wins goes by the stamps, and the stamps put the US write later."),
  C("Both addresses are kept and the customer is asked to choose",false,"Last write wins keeps one value and silently drops the other.")]),
 "Case: a payment and a like":P("One app records both likes and payments on three copies of the data. Which setting suits each, reading and writing?",[
  C("Likes: one copy is enough. Payments: a majority for both writes and reads",true,"Pick consistency per operation, by what a wrong answer costs."),
  C("A majority for both, so that nothing is ever wrong",false,"That slows every like and makes likes fail whenever two copies are unreachable."),
  C("One copy for both, for the best speed",false,"A stale read of a payment could show “unpaid” for something already paid.")])
});
PB("consensus",{
 "Case: the leader that paused":P("Leader B freezes for twenty seconds. A and C elect C for term 3. Then B wakes up, still believing it is leader, and is about to write to shared storage. What happens if nothing guards the write?",[
  C("B overwrites the new leader’s work, unaware it paused",true,"Use a fencing token: storage rejects any write carrying an older term."),
  C("B notices the pause and steps down before it writes",false,"A node has no way to notice the gap; to B, no time has passed."),
  C("The write is rejected because only one leader can exist at a time",false,"Two nodes can believe they lead for a moment, which is why the storage must check.")])
});
PB("transactions",{
 "Case: locking a row that doesn’t exist yet":P("A booking flow checks “is there a booking for seat 7?” and inserts one if not, using SELECT ... FOR UPDATE. Two buyers run it at the same instant and no booking row exists yet. What happens?",[
  C("Both see nothing, both insert, and the seat is booked twice",true,"There is no row to lock, so FOR UPDATE protects nothing. Use serializable isolation, lock the seat row, or add a unique constraint."),
  C("The second buyer waits for the first one’s lock and then sees the booking",false,"A lock needs an existing row to attach to."),
  C("The database rejects the second insert on its own",false,"Without a unique constraint, two inserts into different new rows are both allowed.")]),
 "Case: the deadlock":P("Ana locks account A and then asks for B. At the same moment Ben locks B and then asks for A. What happens?",[
  C("Each waits for the other until the database aborts one of them",true,"Prevent it by always taking locks in the same order, such as lowest account id first."),
  C("The second request skips ahead and both transfers succeed",false,"Each lock is held, so neither request can proceed."),
  C("Both transfers fail and the money is returned to its original accounts",false,"Detection aborts only one transaction, which then retries.")]),
 "Case: a lock held during a payment":P("A booking transaction locks seat 7, calls a payment provider that takes 3 seconds, then commits. On sale day many buyers hit the same hot seats. What goes wrong?",[
  C("Waiting buyers hold connections until the pool runs dry",true,"Never wait on something slow while holding a lock or an open transaction."),
  C("Nothing, because three seconds is quick enough for a database",false,"Three seconds is an eternity to a lock, and every waiter holds a connection."),
  C("The payment is charged twice because the lock expires",false,"The problem is blocked buyers and an empty connection pool, not double charging.")])
});

PB("files",{
 "Case: a 2 GB video over a phone connection":P("Phones upload 2 GB videos through your app servers to storage. Each upload takes minutes. What happens to the app servers as video uploads grow?",[
  C("They are tied up relaying bytes, so pages slow down for everyone",true,"Let the phone upload straight to storage with a presigned URL, and keep the servers for logic."),
  C("Nothing, because relaying a file costs almost no memory or connections",false,"Each upload holds a connection and memory for the whole transfer."),
  C("Uploads speed up, since the servers sit in the middle of the path",false,"A middle-man cannot make the phone’s connection faster.")]),
 "Case: rows without files, files without rows":P("Photos are stored as files in a bucket, with a row for each photo in a database. A phone loses signal after getting its upload URL, and later a user deletes a photo. What is left behind?",[
  C("A pending row that never completes, and a file with no row still being paid for",true,"Give every row a status and run a cleanup job for stale pending rows and orphaned files."),
  C("Nothing, because the database and the bucket always update together",false,"They are two systems, with no shared transaction."),
  C("Only a harmless log entry, which expires after a day",false,"The orphaned file stays, costs money and may still be reachable by link.")]),
 "Case: the bucket anyone can list":P("A developer sets a storage bucket to public so that images show up. Months later, what can a stranger do?",[
  C("List it and download every photo, including private ones",true,"Keep buckets private and serve through signed URLs; a random name is only a last line of defence."),
  C("Nothing, because the object names are random and unguessable",false,"Listing a public bucket reveals every name."),
  C("View only the images the website links to",false,"Public access applies to the whole bucket, not only the linked files.")])
});
PB("apis",{
 "Case: a list with 2 million items":P("An API returns a followers list in pages using ?offset=40000&limit=20. Roughly what does the database do for that request?",[
  C("It walks past 40,000 rows, and slows deeper in the list",true,"A cursor such as “the 20 after id 9f3c” jumps straight there using an index."),
  C("It jumps straight to row 40,000 using an index, at the same cost as page one",false,"Offsets need the rows skipped to be counted first."),
  C("It returns all 2 million rows and lets the client cut the page",false,"The database does apply the limit, but it still has to skip the offset rows.")]),
 "Case: renaming a field breaks old apps":P("A tidy-up renames the field name to display_name. Millions of phones still run last year’s app. What happens to those phones?",[
  C("Their profile screens crash, since the field is gone",true,"Evolve APIs additively: add the new field, keep the old one, and remove it only when almost nobody uses it."),
  C("They keep working, since mobile apps update themselves immediately",false,"Many users run old versions for a long time and cannot be forced to update."),
  C("They show a blank name, and nothing else breaks",false,"A missing field often crashes code that expects it, not just shows a blank.")])
});
PB("queues",{
 "Case: messages out of order":P("A queue carries account events: created, email changed, deleted. Several workers pull in parallel and one of them is slow. What can happen?",[
  C("“Email changed” finishes after “deleted”",true,"If order matters, design for it, for example by sending one account’s events to the same worker."),
  C("The queue guarantees order, so each event finishes in sequence",false,"Many queues give no ordering guarantee, and parallel consumers lose it even on ordered ones."),
  C("The slow worker’s message is dropped, and the others carry on",false,"Messages are not dropped for being slow; they finish late.")])
});
PB("pubsub",{
 "Case: saved, but never announced":P("The order service saves an order to its database, then publishes an OrderPlaced event. It crashes between the two steps. What do other services see?",[
  C("No event arrives: no email, stock or points",true,"Use a transactional outbox: write the event in the same transaction as the order, then relay it."),
  C("The event is sent automatically when the service restarts",false,"Nothing remembers that an event was owed."),
  C("The order is rolled back, so everything stays consistent",false,"The order was already committed before the crash.")]),
 "Case: replaying history":P("Analytics finds a bug that miscounted revenue for the last 30 days. Events come over a log-based bus that keeps weeks of history. What can analytics do?",[
  C("Fix its code, rewind 30 days and reprocess alone",true,"Each subscriber has its own position in the log, so one can replay while the rest carry on."),
  C("Nothing, because events are gone once they have been consumed",false,"That is true of a classic queue, not a retained log."),
  C("Ask every other subscriber to replay as well, to keep them consistent",false,"Subscribers keep independent positions, so there is no need to involve them.")])
});
PB("realtime",{
 "Case: Alice’s phone is offline":P("Alice goes into the subway and her connection drops while Bob keeps sending messages. What makes sure she gets them?",[
  C("Messages are stored first, and she fetches what she missed when she reconnects",true,"Live delivery is an optimisation; the stored message is the source of truth."),
  C("The server keeps her socket open until she comes back online",false,"A dropped socket cannot be held open for a phone that is gone."),
  C("Bob’s app resends each message until she answers",false,"Bob may be offline too, so the server must hold the messages.")])
});
PB("redundancy",{
 "Case: the bug that’s everywhere at once":P("A new release with a bug is rolled out to every app server in both zones at once. Each zone has several copies of the service. What happens?",[
  C("Every copy crashes on the same request",true,"Identical copies fail identically. Roll out gradually to limit a bad change."),
  C("The second zone takes over, because zones fail independently",false,"Zones are independent for hardware faults, not for code you deploy to both."),
  C("Only one server fails, and the load balancer routes around it",false,"All of them share the same bug, so there is nowhere to route.")])
});
PB("rate-limiting",{
 "Case: one customer’s 10,000 users":P("One customer’s nightly import has 10,000 users, each under their personal limit, together using 70% of your capacity. What do other customers notice?",[
  C("They slow down every night, because per-user limits cannot see the total",true,"Add per-tenant limits sized by plan, on top of the per-user limits."),
  C("Nothing, because each user is within their limit",false,"Each limit is fine alone; together they take most of the capacity."),
  C("The customer is blocked automatically as a bad actor",false,"No limit is exceeded, so nothing triggers a block.")])
});
PB("observability",{
 "Case: 3 a.m. — errors spike":P("At 03:12 checkout errors jump from 0.1% to 6%. The dashboard points at inventory, and a config change to inventory went out at 03:10. What should the engineer do first?",[
  C("Roll the change back to restore service, then investigate",true,"Mitigate first and find the root cause afterwards; “what changed?” is the first question."),
  C("Find the root cause before touching anything, to avoid a hasty fix",false,"Every minute of investigation is another minute of 6% errors."),
  C("Restart every checkout server to clear the errors",false,"The fault is upstream of checkout, and a restart does not undo the change.")])
});

PB("microservices",{
 "Case: the distributed monolith":P("A company splits its monolith into twelve services but they keep reading each other’s tables, and every feature needs changes in five services released together. How do releases go?",[
  C("Slower than before, with network costs added to the coupling",true,"If services must deploy together, they are one service. Boundaries come first; the split second."),
  C("Faster, because each service is smaller and can be built independently",false,"Independence only comes from clean boundaries, which they never made."),
  C("About the same, because the code is just in different places",false,"The network and the lock-step releases add real cost on top.")]),
 "Case: the order-history page":P("The order-history page lists each order with product names and photos. Orders now live in one service and products in another, with no joins across services. If Orders fetches each product separately for 20 orders, what are the problems?",[
  C("20 calls: the page is slow and depends on Catalog",true,"Screens that combine many services are where microservices hurt; plan batch calls or a read model up front."),
  C("None, because small calls between services are cheap and reliable",false,"Twenty network calls add latency, and each one can fail."),
  C("Only the first call is slow, and the rest come from the same connection",false,"A shared connection does not remove the per-call latency or the dependency.")]),
 "Case: an API change breaks a neighbour":P("The Payments team renames amount to amount_cents. Their own tests pass and they deploy. What happens to the Orders service?",[
  C("Every checkout fails, since Orders reads amount",true,"Consumer-driven contract tests in Payments’ build would have blocked the change in CI."),
  C("Nothing, because Orders keeps working until its next release",false,"Orders calls the live API, so it breaks the moment Payments deploys."),
  C("The deployment is stopped automatically as a breaking change",false,"Nothing checks for that unless contracts are run in CI.")])
});
PB("service-discovery",{
 "Case: traffic before it’s ready":P("A new instance registers the moment its process starts, before it has opened database connections or warmed its caches. What do callers experience?",[
  C("It takes a full share of traffic at once and times out",true,"Alive is not ready. Register only after a readiness check passes, and ramp traffic up slowly."),
  C("Nothing, because the registry waits until the instance is healthy",false,"It registered itself immediately, so nothing was waiting."),
  C("Requests are retried on other instances, with no errors reaching users",false,"Some retries help, but a third of payment calls still time out.")])
});
PB("sagas",{
 "Case: crash and resume":P("The orchestrator crashes right after Hotels booked a room but before it saved that fact. On restart it sees “hotel: pending”. What happens without any safeguard?",[
  C("It repeats the booking request, and the traveller may pay twice",true,"Give every step an idempotency key so Hotels returns the existing booking."),
  C("It knows the hotel is booked from the earlier reply and skips it",false,"The fact was never saved, so it has nothing to go on."),
  C("It cancels the whole saga and starts again from the beginning",false,"A bare restart cannot tell what already happened, so it simply resends.")]),
 "Case: the undo itself fails":P("A car cannot be rented, so the saga cancels the hotel, but the hotel’s API is down. What should the saga do?",[
  C("Retry the cancellation with backoff until it succeeds",true,"Compensations must be safe to repeat, and a stuck one should alert a person."),
  C("Give up and leave the room booked, since the saga has already failed",false,"The traveller would pay for a room they can never use."),
  C("Roll the whole saga forward and book a different car instead",false,"Changing the plan does not clear the hotel booking that still needs cancelling.")]),
 "Case: a timeout means “unknown”":P("The call to rent a car times out. What does the saga know about the booking?",[
  C("Nothing: it may or may not exist, so ask or retry with the same key",true,"Treat every remote step as succeeded, failed or unknown."),
  C("It failed, so the saga should compensate right away",false,"Compensating blindly might cancel something that never existed, or miss one that did."),
  C("It succeeded, because the request was sent",false,"Sending a request proves nothing about the outcome.")])
});
PB("batch-stream",{
 "Case: one video, one exhausted reducer":P("One video went viral and holds 40% of yesterday’s views. A batch job splits work by video id across 100 reducers. What happens to the run time?",[
  C("One reducer grinds for hours while the other 99 finish in minutes",true,"Skew: a key split only balances when the keys are balanced. Look for one task far slower than the rest."),
  C("The work spreads evenly, because every reducer gets a share of the data",false,"All views of one key go to the same reducer."),
  C("The job finishes faster, since popular keys are cached",false,"Caching does not divide up one key’s work.")]),
 "Case: late and duplicate events":P("A phone uploads its views two hours late, and a flaky network makes some phones send the same event twice. What must a stream processor do to count correctly?",[
  C("Event time, a watermark, and event ids to drop duplicates",true,"Exactly-once means checkpoints plus idempotent writes."),
  C("Count each event when it arrives and trust that every one is unique",false,"Arrival time puts old events in the wrong window, and duplicates are double counted."),
  C("Wait until the end of the day before counting anything",false,"That is batch processing, not a streaming answer.")]),
 "Case: the processor falls behind":P("A live stream triples traffic for an hour and the stream processor cannot keep up. Events pile up in the stream. What is the effect?",[
  C("Nothing is lost, but dashboards and fraud checks run late",true,"Consumer lag is the key health metric; alert on it in seconds or events."),
  C("The stream drops the oldest events once the processor is overloaded",false,"The stream retains events, so they wait."),
  C("The processor skips ahead automatically to stay in real time",false,"Skipping events would lose data, and it does not do that by itself.")]),
 "Case: counting unique viewers":P("Counting unique viewers exactly means remembering every id: 50 million of them for a popular video, per window. What is the alternative?",[
  C("A HyperLogLog sketch, which estimates distinct ids in about 12 KB within 1%",true,"Approximate algorithms trade a tiny error for enormous savings, and their sketches merge."),
  C("Count only the first thousand viewers and scale it up",false,"A sample from the start gives a biased estimate."),
  C("Count total views instead, which is the same thing",false,"Views and unique viewers are different numbers.")])
});
PB("authentication",{
 "Case: the forgotten-password flow":P("A reset form says “no account with that email” when the email is unknown, and the reset token never expires. What can an attacker do?",[
  C("Learn which emails exist, and reuse old tokens",true,"Use one reply either way, a random single-use token valid for 15 minutes, and sign out other sessions."),
  C("Nothing important, because they would still need the password",false,"Reset is a second way in, and it skips the password."),
  C("Lock every user out, because the form is public",false,"The form leaks information; it does not lock anyone out.")]),
 "Case: a perfect fake login page":P("Alice types her password and a one-time code on a pixel-perfect fake login page, which relays both to the real site within seconds. What does the attacker get?",[
  C("Alice’s session, since the code worked for the real site",true,"One-time codes stop stolen passwords, not live relaying. Phishing-resistant keys check the site’s address."),
  C("Nothing, because the code is valid only for one sign-in",false,"The attacker used it straight away, before it was spent."),
  C("Only her password, which cannot be used without the code",false,"They forwarded the code too, in real time.")]),
 "Case: a stolen token":P("A bug writes request headers to the logs and an attacker finds Alice’s token. The token never expires. What can they do?",[
  C("Act as Alice indefinitely, until the token is revoked",true,"Use short-lived access tokens plus a refresh token that can be revoked."),
  C("Nothing, because the token only works from Alice’s device",false,"A bearer token works for whoever holds it."),
  C("Use it once, since tokens are single-use",false,"Ordinary tokens are valid for repeated requests.")])
});

PB("authorization",{
 "Case: “role”: “admin”":P("Eve edits her own profile. The API saves every field in the JSON body, and she adds \"role\": \"admin\" to the request. What happens?",[
  C("She promotes herself to admin",true,"Each endpoint needs an allow-list of writable fields; roles change only through an admin-only endpoint."),
  C("The request is refused, because she is not allowed to change her role",false,"Editing her profile was allowed, and the extra field was saved with it."),
  C("Her role is ignored, because profiles have no role field",false,"The role is a real field on the user model, so it is saved.")]),
 "Case: a service with keys to everything":P("The reports service connects to the database with the admin account. A SQL-injection bug is found in a report filter. What can the attacker reach?",[
  C("Every table, including users, password hashes and payment details",true,"A component’s permissions set the blast radius of its bugs; give it only what it needs."),
  C("Only invoices, because that is what reports query",false,"The account has admin rights, so the injected query can read anything."),
  C("Nothing, because injected queries run as the end user",false,"They run as the service’s database account.")]),
 "Case: the confused deputy":P("Alice asks for a report of invoices over $10,000. The reports service queries using its own identity, which may read every tenant’s invoices. What does Alice’s report contain?",[
  C("Invoices from other tenants too, since the service used its own authority",true,"When a service acts for a user, apply the user’s permissions, not the service’s."),
  C("Only her own invoices, because she asked for her own report",false,"The query was run with the service’s wide access, not hers."),
  C("An error, because the API checks the service’s tenant first",false,"The service’s identity has no tenant restriction to fail on.")])
});
PB("encryption",{
 "Case: the certificate expired at 3 a.m.":P("A certificate is renewed by hand once a year by someone who has since left. At 03:00 it expires. What do users see?",[
  C("A full-page security warning, and most of them leave",true,"Automate renewal with ACME and alert 30 days before expiry."),
  C("Nothing, because browsers allow a short grace period",false,"Browsers show the warning the moment it expires."),
  C("A slower site, because traffic falls back to unencrypted HTTP",false,"Browsers block the page rather than quietly downgrade.")]),
 "Case: a secret in the code":P("A developer hard-codes a payment API key in a public repository to test something, then deletes the line a minute later. What is the key’s status?",[
  C("Compromised: bots find keys in minutes, and git history keeps the old line",true,"Revoke the key and issue a new one; treat any secret that touched git as leaked."),
  C("Safe, because the line was deleted before anyone noticed",false,"The commit stays in history, and bots scan constantly."),
  C("Safe, because API keys only work from known IP addresses",false,"Most keys work from anywhere unless restricted.")]),
 "Case: card numbers — tokenize them":P("A shop must handle card numbers. It can encrypt them in its own database, or send them to a payment provider and keep only a token. What is the difference?",[
  C("With tokens it never holds the card numbers, so a breach gives a thief nothing of value",true,"The safest sensitive data is data you never store."),
  C("There is none, because encrypted data is as safe as not holding it",false,"If you hold encrypted cards, you still carry the compliance burden and the key risk."),
  C("Tokens are weaker, because the provider can see the numbers",false,"The provider is built and certified to hold them.")])
});
PB("testing",{
 "Case: the flaky test":P("An end-to-end test waits a fixed two seconds for an email and fails about one run in twenty. The team gets used to pressing “re-run”. What is the long-term cost?",[
  C("A real failure gets re-run too, and shipped",true,"Wait for a condition instead of a fixed time, and fix or delete flaky tests."),
  C("None, because a retry that passes proves the code is fine",false,"A pass after retries hides a real failure that happens one run in twenty."),
  C("The test finishes faster, because retries run in parallel",false,"The cost is trust, not speed.")])
});
PB("cicd",{
 "Case: the migration that breaks the old version":P("v42 renames a column from name to full_name, and the migration runs while most servers still run v41. What do the v41 servers do?",[
  C("They ask for name and get errors until they are updated",true,"Use expand and contract so every step works with both versions."),
  C("They keep working, because the database keeps both column names",false,"A rename removes the old name."),
  C("They restart on v42 automatically as soon as the column changes",false,"Servers do not update because the schema changed.")])
});
PB("hld-lld",{
 "Case: designing at the wrong level":P("In a design interview, one candidate spends twenty minutes on class diagrams and never mentions 40,000 courier updates a second. What went wrong?",[
  C("They dived into detail before the requirements, numbers and high-level design",true,"Work top-down, then dive only where the hard problems are."),
  C("Nothing: class diagrams are the best way to show a design",false,"Class diagrams fit a deep dive, not the first twenty minutes."),
  C("They should have started with the database schema instead",false,"A schema is one step, and it also comes after requirements and estimates.")])
});
PB("design-url-shortener",{
 "Case: codes you can count":P("Short codes come out in counter order: tn1e, tn1f, tn1g. What can someone do?",[
  C("Walk the whole code space and harvest every link ever made",true,"Scramble ids with a keyed permutation, or use random codes; real privacy needs access control."),
  C("Nothing, since codes are too short to guess",false,"Ordered codes make guessing trivial: just add one."),
  C("Only find links created by one user",false,"Counter codes mix every user’s links in one sequence.")]),
 "Case: spammers love shorteners":P("A script creates 5,000 links a minute that point at fake bank pages. What happens to your service if nothing stops it?",[
  C("Your domain is blocklisted and all links stop working",true,"Defend in layers: rate limits, destination checks and expiring links."),
  C("Only the spammer’s own links are blocked, and others stay fine",false,"Blocklists treat the whole domain as the source."),
  C("The load balancer drops the extra traffic automatically",false,"Link creation is ordinary traffic, so nothing drops it.")])
});
PB("design-news-feed",{
 "Case: fifty million followers":P("A pop star with 50 million followers posts, and the feed pushes the post into every follower’s list at 100,000 writes a second. What happens?",[
  C("The fan-out takes over eight minutes and delays everyone else’s posts behind it",true,"One hot key overwhelms a design tuned for the average account."),
  C("It finishes in a few seconds, since cache writes are cheap",false,"50 million writes at 100,000 a second take 500 seconds."),
  C("Only the star’s followers are delayed, and others are unaffected",false,"They share one queue, so other posts wait behind it.")]),
 "Case: feeds nobody reads":P("A third of Ana’s followers opened the app this month. The feed still pushes her posts to all of them. What is the cost?",[
  C("Memory fills with lists nobody will read",true,"Fan out only to recently active followers, and rebuild by pull when others return."),
  C("None, because unused lists are removed by the cache automatically",false,"They sit there until they expire or are evicted."),
  C("Active followers receive posts more slowly, though inactive ones do not",false,"The waste is memory and work, not a difference in delivery speed.")]),
 "Case: the feed cache is wiped":P("A bad deploy flushes the whole feed cache. What has been lost, and what is the danger?",[
  C("Nothing of value; the risk is a rebuild stampede",true,"Rebuild lazily, cap concurrent rebuilds, and serve a thinner feed meanwhile."),
  C("Every user’s posts and followers, which must be restored from backup",false,"Posts and the follow graph are the truth, and they are untouched."),
  C("The feed code, because the cache holds the application state",false,"A cache holds derived data, not the code.")])
});

PB("design-chat",{
 "Case: Bob is in a tunnel":P("Bob’s phone loses signal while Alice sends him messages. The messages are already stored. How does he catch up when he reconnects?",[
  C("His app sends its last seen position and the server replies with everything after it",true,"Sync by cursor works for a five-second gap, a week offline, or a new device."),
  C("The server replays every message it tried to deliver while he was away",false,"It does not track failed deliveries; it only holds the stored messages."),
  C("Alice’s app resends the messages once Bob is back online",false,"Alice may be offline herself, so the server holds the truth.")]),
 "Case: sent twice, shown once":P("Alice sends a message in a lift. The server stores it but the acknowledgement is lost, so her app retries. What shows up on Bob’s screen?",[
  C("One message, if each carries a unique id",true,"At-least-once delivery plus idempotent receivers looks like exactly once."),
  C("Two copies, because the server received it twice",false,"A reused id lets the server spot the repeat and acknowledge again."),
  C("Nothing, because the failed acknowledgement cancels the message",false,"The message was already stored before the reply was lost.")]),
 "Case: a gateway dies":P("A gateway crashes and 200,000 sockets drop at once. All the apps try to reconnect in the same second. What is the risk?",[
  C("The surviving gateways may be knocked over by the reconnect storm",true,"Apps reconnect with exponential backoff and jitter, and gateways are drained gently on deploys."),
  C("Messages sent during the crash are lost for good",false,"Every message is stored before delivery, so none are lost."),
  C("Nothing, because load balancers hold connections for crashed servers",false,"The sockets are gone; the apps have to establish new ones.")])
});
PB("guarantees-tradeoffs",{
 "Case: the dispatcher’s location update":P("A driver’s app sends GPS every 5 seconds. Which promise comes first for that update?",[
  C("Availability: dispatch must always accept it, and the map may lag a few seconds",true,"The promise chooses the store: an always-writable append-only log beats a strongly consistent one."),
  C("Strong consistency, so every map shows the exact position",false,"A pin a few seconds behind harms no one, while an unavailable dispatch strands riders."),
  C("Durability, so every position is kept forever",false,"A lost update only freezes a pin briefly.")])
});
PB("consistency-in-practice",{
 "Case: flash-sale inventory":P("100 units, 100,000 buyers, and the page shows “94 left”. Two people try to buy the last unit at once. Where must the system be strict?",[
  C("The counter that decides who gets the unit, while the “left” display may lag",true,"Spend strong consistency exactly where it matters."),
  C("The “94 left” display, so every shopper sees the exact count",false,"A cache a second behind harms no one, so strictness there is wasted."),
  C("Nowhere, because a rare double sale can be fixed with an apology",false,"Overselling the last unit is the one thing the counter exists to prevent.")])
});
PB("scaling-judgement",{
 "Case: sticky sessions":P("A shopping cart lives in one server’s memory, and the load balancer always sends Alice to that server. What happens when that server dies?",[
  C("Her cart is gone, and the server is hard to replace",true,"Move the cart to a shared store so servers are stateless again."),
  C("The cart moves to another server, which was also keeping a copy",false,"Nothing replicated the memory of the dead server."),
  C("Nothing, because sticky sessions guarantee the server stays up",false,"Stickiness is only a routing rule; it does not keep servers alive.")])
});
PB("tcp-udp",{
 "Case: a video call":P("A video call sends live frames and also setup messages about who is where. What happens if both ride UDP?",[
  C("Lost setup messages can break the call, and live frames would not suffer",true,"Control goes on TCP, live media on UDP."),
  C("Nothing, since UDP is fast enough to resend lost packets",false,"UDP never resends, which is why reliable control belongs elsewhere."),
  C("Frames arrive more slowly, because UDP adds acknowledgements",false,"UDP has no acknowledgements; that is how it stays quick.")])
});
PB("dns",{
 "Case: you changed your server's IP":P("You move to a new server and switch the DNS record, but the old TTL was 24 hours. What do users experience?",[
  C("Many keep reaching the old server until their cached answer expires",true,"Lower the TTL a day before the move, switch, then raise it again."),
  C("They all reach the new server at once, since DNS updates are instant",false,"Resolvers keep the old answer until the TTL expires."),
  C("They get errors until every resolver is restarted",false,"Cached answers expire on their own; they work, but point to the old box.")])
});
PB("proxies",{
 "Case: SSL termination":P("Each backend server decrypts its own HTTPS traffic and holds its own certificate. What does terminating TLS at the reverse proxy change?",[
  C("The proxy decrypts once; backends need no certificates",true,"Terminate TLS once at the edge."),
  C("The traffic stays encrypted all the way, with no extra cost anywhere",false,"Inside the network it travels as plain HTTP unless you re-encrypt."),
  C("Nothing, since every request must be decrypted again at each backend",false,"That is the cost termination removes.")])
});
PB("api-gateway",{
 "Case: mobile vs web":P("One backend serves both a mobile app and a web app. Which problem appears?",[
  C("Too chatty for mobile or too thin for web",true,"Give each client its own backend for frontend (BFF)."),
  C("Nothing, because both clients can ignore the fields they do not need",false,"Mobile still pays for the bytes, battery and data."),
  C("The web app breaks because it needs a smaller payload",false,"Web is the one that wants richer detail.")])
});
PB("circuit-breaker",{
 "Case: payments is down":P("The payments service dies, and without a breaker every checkout waits 30 seconds on it. What happens to the rest of the site?",[
  C("Threads pile up and the whole site slows, even pages that do not need payments",true,"A breaker fails fast and contains the failure."),
  C("Only checkout pages fail, and everything else carries on as usual",false,"Waiting calls hold threads shared with the other pages."),
  C("Requests are retried automatically until payments comes back",false,"Waiting and retrying makes the pile-up worse.")])
});
PB("backpressure",{
 "Case: a flash sale":P("100,000 requests arrive but capacity is 10,000. The system queues all of them. What is the outcome?",[
  C("The queue grows, everyone waits and times out, and even the 10,000 are served late",true,"Shed the excess at the edge, keep the queue bounded, and serve what you can well."),
  C("Everyone is served, but a little slower",false,"A queue without a limit grows faster than it drains."),
  C("The extra requests are dropped by the servers, so nothing else suffers",false,"Servers do not drop them cleanly; they queue up and time out.")])
});
PB("event-sourcing",{
 "Case: an audit-heavy ledger":P("Compliance needs every change recorded, and users need an instant balance. How can one design give both?",[
  C("An immutable event log for the audit trail, plus a read view for the balance",true,"Audit and speed from the same events, via two models."),
  C("Store only the current balance and keep a log file on the side",false,"A side log can drift from the balance and is not the source of truth."),
  C("Recompute every balance from all events on each request",false,"Replaying the whole history is far too slow for an instant balance.")])
});
PB("normalization",{
 "Case: a product page":P("A product page joins three tables on every view. The team embeds the category name and review count inside the product document. What is the trade?",[
  C("One fast read, but copies must be kept in sync",true,"Fast reads in exchange for keeping copies in sync."),
  C("Faster reads and nothing to keep in sync, since the data is stored once",false,"Embedding copies the data, so it exists in more than one place."),
  C("Slower reads, since a larger document takes longer to load",false,"One lookup replaces three joins, so reads get faster.")])
});
PB("geohashing",{
 "Case: ride-hailing dispatch":P("A rider needs nearby drivers among millions of points. How does a geohash index find them?",[
  C("It queries the rider’s cell and its neighbours, an index lookup rather than a scan",true,"A quadtree adapts better where density varies."),
  C("It computes the distance to every driver and sorts by it",false,"That is a full scan, which does not hold up at millions of points."),
  C("It searches only the rider’s own cell, which always has enough drivers",false,"A rider near a cell edge would miss drivers just across it.")])
});


/* R11 predict additions: units 13-18 Case steps */
PB("whatsapp",{
 "Case: Bob reconnects and the queue redelivers":P("Bob reconnects saying he has up to 10,412, but the queue redelivers older messages too. What does his client do?",[
  C("Shows duplicates until Bob restarts the app",false,"Dedupe by message ID drops repeats; no restart needed."),
  C("Replays the gap after 10,412 and dedupes by ID",true,"The store is authoritative; replay plus ID dedupe heals the drop."),
  C("Trusts the push notification and skips the store",false,"Push is best-effort; the stored log is the truth."),
  C("Asks Alice's phone to resend the missing messages",false,"Phones are not authorities; the server replays from its store.")])});
PB("discord-messages",{
 "Case: one mega-channel outgrows its partition":P("One mega-channel's traffic outgrows a single partition. What keeps its tail reads fast?",[
  C("Move the whole channel onto one bigger node",false,"That recreates the single-node ceiling the design escaped."),
  C("Time-bucket the partition and cache the recent tail",true,"Buckets spread the load; the tail cache absorbs most reads."),
  C("Stop accepting writes until readers catch up",false,"Writes keep landing once; reads come from the log's edge."),
  C("Copy every message into each reader's inbox",false,"Copies multiply writes; one log plus a tail cache wins.")])});
PB("slack-message",{
 "Case: one region's gateway falls behind":P("A region's gateway falls behind the Channel Server. What stops it growing without limit?",[
  C("Bigger socket buffers on every gateway",false,"Unbounded buffering just delays the overflow."),
  C("Bounded queues; drop stale frames, resync by ID",true,"Backpressure bounds memory; channel history fills the gaps."),
  C("Pause the Channel Server until gateways catch up",false,"That stalls writers for one slow region."),
  C("Replay the full channel history to every client",false,"Clients resync from their last-seen ID, not from zero.")])});
PB("youtube-uploads",{
 "Case: a corrupt upload, then a viral rush":P("A worker dies halfway through encoding a viral upload's ladder. What do viewers see?",[
  C("A half-finished ladder with missing rungs",false,"Partial output stays under temporary keys, unpublished."),
  C("Nothing new until the complete ladder publishes",true,"Publish is all-or-nothing: the whole ladder or none."),
  C("The raw upload, served straight from ingest",false,"Viewers get stored renditions via CDN, not raw ingest."),
  C("An error page until a human restarts the job",false,"Jobs retry, and idempotent outputs make replay safe.")])});
PB("live-streaming",{
 "Case: your uplink stalls mid-stream":P("Your uplink stalls and an edge misses a segment mid-stream. What happens next?",[
  C("Every player's stream restarts from zero",false,"Segments are independent; playback moves to the next piece."),
  C("Gap spotted: resend from buffer, or skip to keyframe",true,"Numbering exposes gaps; the rolling buffer or a keyframe recovers."),
  C("The origin re-encodes the whole broadcast so far",false,"Only the missing seconds matter; the replay store holds the rest."),
  C("Viewers buffer indefinitely until the uplink recovers",false,"Buffers drain, bitrate steps down, empty means a stall.")])});
PB("netflix-caching",{
 "Case: EVCache goes down at prime time":P("EVCache goes down at prime time. Which read has no fallback?",[
  C("A lookaside lookup, falling through to Cassandra",false,"Lookaside falls through: slower, but still answered."),
  C("A precomputed home page, stored only in EVCache",true,"Primary-store pages need rebuilds and last-known-good copies."),
  C("A playback session, which simply expires",false,"Sessions are transient by design; expiry is expected."),
  C("Video bytes, served from S3 and Open Connect",false,"Bytes never lived in EVCache; edges keep serving them.")])});
PB("twitter-for-you",{
 "Case: the candidate producers go quiet at peak":P("Candidate producers go quiet at peak hour. What should the feed do?",[
  C("Wait for the producers to recover before serving",false,"Holding the scroll hostage turns a partial failure into a total one."),
  C("Score fewer candidates with default features, or serve the last good page",true,"Degrading by shrinking the candidate set keeps the feed fast and fresh enough."),
  C("Score the full 500 million pool directly to compensate",false,"The expensive model on the unfiltered pool is exactly what the funnel exists to avoid."),
  C("Turn off the diversity stage until producers return",false,"That floods the screen with one author or topic: the other failure mode.")])});
PB("design-gmail",{
 "Case: the next mail server is down":P("The next mail server is down. What happens to Alice's message?",[
  C("It bounces back to Alice immediately",false,"Store-and-forward exists precisely so a temporary outage is not a bounce."),
  C("It waits in a queue and the MTA retries later",true,"Queuing turns an outage into delay rather than loss."),
  C("It is delivered to Alice's own mailbox instead",false,"Delivery means the recipient's system accepted it, not a fallback mailbox."),
  C("It is dropped after one failed attempt",false,"Retries are the design; the cost is possible duplicates, handled by message IDs.")])});
PB("reddit-architecture",{
 "Case: a cache miss storm hits Postgres":P("A hot page expires and thousands of readers miss the cache at once. What protects Postgres?",[
  C("Cache warming and request coalescing",true,"One refill serves the crowd instead of every miss hitting the database."),
  C("Turning off the CDN so traffic spreads out",false,"That sends even more traffic at the origin, not less."),
  C("Routing all reads through RabbitMQ",false,"The queue defers writes like votes; reads need an answer now."),
  C("Disabling memcached until traffic calms down",false,"Removing the cache makes the stampede permanent.")])});
PB("uber-api-layer",{
 "Case: every team’s change queues at one gateway":P("Every team's change now waits on shared gateway code. What is the fix Uber chose?",[
  C("A bigger central gateway team to clear the queue",false,"That keeps the single meeting point; the boundary itself was the problem."),
  C("Self-service, decentralised, layered edge ownership",true,"Teams ship their own edge rules within shared invariants instead of queueing centrally."),
  C("Removing authentication and routing from the edge",false,"Rules that must hold for every request still belong at the edge."),
  C("Freezing new product lines until the gateway catches up",false,"Freight, groceries and the rest were the pressure, not a mistake to undo.")])});
PB("airbnb-soa",{
 "Case: the last caller still writes to the Monorail":P("The new services are live, but one old caller still writes to the Monorail. Why is that dangerous?",[
  C("It only adds a little latency to that one path",false,"Latency is minor next to split ownership of the data."),
  C("Two owners for the same data means two sources of truth",true,"A partial migration is the worst of both designs until every read and write moves."),
  C("The gateway cannot route to old and new at once",false,"Gradual coexistence at the edge is normal; dual writes are the risk."),
  C("Nothing: reads matter more than writes here",false,"The end state required all reads and writes migrated before removing the Monorail.")])});
PB("ecommerce-workflow",{
 "Case: your basket ships from several warehouses":P("Your basket is stocked across several warehouses. Where should order splitting happen?",[
  C("After payment, once the money is secured",false,"You may have charged for stock no single warehouse can fulfil."),
  C("Between order management and inventory reservation",true,"Each sub-order then reserves stock from the warehouse that will ship it."),
  C("At the carrier, when parcels are labelled",false,"By then reservations were made against the wrong warehouses."),
  C("In procurement, when supplier contracts are signed",false,"Splitting depends on this basket and current stock locations, not contracts.")])});
PB("payment-system-design",{
 "Case: the payment stamped 23:59:55":P("Tonight's reconciliation flags your 23:59:55 payment as missing from the bank's file. First move?",[
  C("Park it; re-check tomorrow's file",true,"The external stamp may be 00:00:30: a cut-off break that clears itself."),
  C("Refund the buyer at once, since the bank's file is the authoritative record of the day",false,"The payment likely happened; refunding creates a real loss from a timing artefact."),
  C("Delete the internal record so both totals agree before anyone audits the difference",false,"That destroys the evidence reconciliation exists to compare."),
  C("Re-run the authorisation tonight so a fresh record lands inside the same settlement window",false,"That risks a second charge for a payment that already succeeded.")])});
PB("upi-in-india",{
 "Case: Alice is debited, Bob is not credited":P("Alice is debited INR 100, the credit leg times out, Bob has nothing. What must happen before any retry?",[
  C("Establish the state of both legs",true,"Retrying blind can debit Alice twice; the coordinator must know what counts as done."),
  C("Ask Alice to pay again immediately so Bob is not kept waiting while banks investigate",false,"A second payment without idempotency is a second debit."),
  C("Credit Bob from the switch's own funds and sort out the bank records at settlement",false,"The switch coordinates accounts; it does not hold the money."),
  C("Reverse Alice's debit automatically, since an uncredited payment can never have been intended",false,"The credit may still land, leaving Bob paid and Alice refunded.")])});
PB("avoiding-double-payment",{
 "Case: the $10 charge with no acknowledgement":P("Your $10 charge succeeded but the acknowledgement was lost and you saw a timeout. How do you retry safely?",[
  C("Retry with the same idempotency key",true,"The server recognises the repeat and returns the original result instead of charging again."),
  C("Generate a fresh key for the retry so the server treats it as a clean, unambiguous request",false,"A new key looks like a new payment: exactly how duplicates happen."),
  C("Assume the timeout means failure and submit a brand-new payment order for the same purchase",false,"Timeout means unknown, not that it did not happen."),
  C("Wait for the original key to expire, then retry once the server has forgotten the first attempt",false,"Expiry removes the protection that makes the retry safe.")])});
PB("how-search-engines-work",{
 "Case: a breaking story, searched a minute later":P("A breaking story is not showing up in results yet. Which trade-off are you actually facing?",[
  C("Fresher crawling costs bandwidth and processing",true,"Freshness, coverage and speed are competing budgets; improving one spends another."),
  C("A deeper index always makes every lookup faster, so coverage should be maximised first",false,"A deeper index makes lookup heavier, not lighter."),
  C("Richer ranking is free once the pages are indexed, so relevance can be perfected independently",false,"Richer ranking takes longer to compute on every query."),
  C("Stopping the crawler frees capacity that serving can use to answer the same queries better",false,"Answers would drift out of date: the story would never appear.")])});
PB("design-google-maps",{
 "Case: rush hour, a billion daily users":P("Pings every few seconds, tile requests and route searches all spike together. Why split the system in three?",[
  C("Each part scales on its own terms",true,"A write stream, static images and path searches have different growth curves."),
  C("Tiles must be recomputed whenever a client moves, so rendering needs its own dedicated fleet",false,"Tiles are static and precomputed; traffic is the live layer."),
  C("Geocoding can absorb the location stream because addresses and coordinates are the same data",false,"Geocoding translates addresses; it does not record pings."),
  C("A CDN can store the incoming pings near users, removing the need for a location service",false,"CDNs serve static copies; pings are writes that must be recorded.")])});
PB("how-google-docs-works",{
 "Case: the edit that must not vanish":P("Two edits collide and neither may be lost. What really decides OT versus CRDT here?",[
  C("What metadata and complexity you can carry",true,"CRDTs ease convergence reasoning but carry more metadata; OT keeps messages compact with careful central logic."),
  C("OT removes the possibility of conflicts entirely, so no transformation step is ever required",false,"OT is the transformation step; conflicts still occur."),
  C("CRDTs need no stored operations, so the queue and operation history can both be deleted",false,"Operations are one of the three stored data kinds regardless."),
  C("The message queue alone resolves same-position edits, making the algorithm choice purely cosmetic",false,"The queue orders and persists; something must still reconcile the edits.")])});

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

/* ---------- R6 additions (batch A): held-out exam questions for units 1, 4, 5, 6 ---------- */

/* ===== Unit 01 · Foundations ===== */
QUIZ_BANK["request-lifecycle"].push(
 H("estimate",1,"A browser opens a brand-new connection to a server whose round-trip time is 100 ms. About how long until the request has reached the server, counting the TCP and TLS handshakes?",[
  C("About 300 ms",true,"TCP and TLS each cost a round trip, and the request itself needs one more: three round trips."),
  C("About 100 ms",false,"That is a single round trip; the handshakes alone take two before the request is sent."),
  C("About 200 ms",false,"That counts the two handshakes but forgets the round trip that carries the request."),
  C("About 600 ms",false,"That would need six round trips; a new connection needs three before the page starts to download.")]),
 H("diagnose",0,"A shopper revisits the site two minutes after their first visit. The page loads about 20 ms faster, though nothing changed on the server. What most likely explains it?",[
  C("The DNS answer was cached",false,"The cached lookup is part of the answer but is stated too loosely here; see the next option."),
  C("The browser skipped the DNS lookup",true,"The earlier answer is still within its time-to-live, so the roughly 20 ms lookup is skipped entirely."),
  C("The database got faster in between",false,"Nothing in the lesson changes the database between visits; the saving is on the lookup step."),
  C("The TLS handshake costs nothing on repeat visits",false,"The handshake still costs round trips on a new connection; the saved 20 ms matches the DNS lookup.")]),
 H("tradeoff",3,"A page references about 40 images, scripts and stylesheets. What does moving from HTTP/1.1 to HTTP/2 change for loading them?",[
  C("They share one connection and go at once",true,"HTTP/2 sends them all over the single connection already opened instead of queueing behind about 6 connections."),
  C("Each file loads in less time on the wire",false,"File size and download time are unchanged; the change is in how requests share the connection."),
  C("The DNS lookup is skipped for every file",false,"DNS is about finding the server's address and is unrelated to how many requests one connection carries."),
  C("The browser opens 40 connections in parallel",false,"That is the opposite: HTTP/2 uses fewer connections, while HTTP/1.1 had browsers juggle about 6.")])
);
QUIZ_BANK["latency-throughput"].push(
 H("estimate",4,"A service handles 200 requests a second and each takes about 0.25 s. About how many requests are in flight at any moment?",[
  C("About 800",false,"That divides throughput by latency; Little's Law multiplies them."),
  C("About 50",true,"In flight = throughput × latency = 200 × 0.25."),
  C("About 200",false,"That is the throughput; it ignores how long each request stays in the system."),
  C("About 5",false,"That is far too low; it comes from dividing 200 by 40 or similar, not from the law.")]),
 H("estimate",2,"A page makes 10 requests and each has a 1% chance of landing in the slow tail (the p99). Roughly how often does a page load hit at least one slow request?",[
  C("About 1 load in 10",true,"1 − 0.99¹⁰ is about 10%, so tails that look rare per request show up often per page."),
  C("About 1 load in 100",false,"That is the single-request chance; with 10 requests the odds multiply up."),
  C("About 1 load in 2",false,"That needs far more requests; the lesson's 30-request page only reaches about 1 in 4."),
  C("About 1 load in 1,000",false,"The chance of hitting a slow request goes up with more requests, not down.")]),
 H("diagnose",1,"Traffic grows by a third and the server goes from 70% to 96% busy. Throughput barely rises, but latency jumps about sevenfold. Why?",[
  C("Bursts pile up behind waiting requests",true,"With only 4% spare capacity there is no room to absorb bursts, so queues build and take ages to clear."),
  C("The server's CPU got slower at high load",false,"The server is no slower per request; the delay is waiting in line, not working."),
  C("Each request now does more work",false,"The work per request is unchanged; the time is spent in the queue."),
  C("The network between client and server degraded",false,"Distance and network are unchanged here; the added time is queueing at the server.")]),
 H("estimate",3,"A server is 4,000 km away and light in fibre covers about 200 km per millisecond. What is the lowest possible round-trip time?",[
  C("About 40 ms",true,"4,000 km out and 4,000 km back is 8,000 km, at 200 km per ms."),
  C("About 20 ms",false,"That is only the one-way trip; a round trip goes there and back."),
  C("About 4 ms",false,"That is off by a factor of ten; 4,000 km ÷ 200 km/ms is 20 ms one way."),
  C("About 80 ms",false,"That doubles the real figure; it assumes the practical overhead is the physical minimum.")])
);
QUIZ_BANK["napkin-math"].push(
 H("estimate",0,"An app gets 50 million requests a day. Using about 100,000 seconds in a day, roughly how many requests per second is that on average?",[
  C("About 500",true,"50,000,000 ÷ 100,000 = 500 requests per second."),
  C("About 50",false,"That is off by ten; it divides by a million instead of by 100,000."),
  C("About 5,000",false,"That is ten times too high; it divides by 10,000."),
  C("About 50,000",false,"That is the requests per day divided by 1,000, not by the seconds in a day.")]),
 H("estimate",2,"Users upload 100,000 photos a day at 5 MB each and everything is stored three times. About how much storage is that for the first year?",[
  C("About 180 TB",false,"That is one copy for a year; it forgets that data is stored three times."),
  C("About 550 TB",true,"100,000 × 5 MB = 500 GB a day, about 180 TB a year, and three copies gives about 550 TB."),
  C("About 1.8 PB",false,"That is ten times too much; check the per-day figure of 500 GB."),
  C("About 1.5 TB",false,"That is roughly three days of uploads, not a whole year.")]),
 H("estimate",1,"The daily average load is 2,000 requests a second, the peak is 3× that, and one server handles 1,000 a second. At least how many servers does the peak need, before any headroom?",[
  C("6 servers",true,"Peak is 6,000 requests a second, and 6,000 ÷ 1,000 = 6."),
  C("2 servers",false,"That sizes for the average, which is down at exactly the moment most people use it."),
  C("3 servers",false,"That is the 3× multiplier applied to nothing useful; peak load divided by capacity is the rule."),
  C("12 servers",false,"That doubles the real minimum; headroom is a separate extra on top of 6.")]),
 H("estimate",3,"A million users each view 50 photos a day as 200 KB thumbnails. Roughly what is the average outbound bandwidth, using 100,000 seconds a day?",[
  C("About 100 MB/s",true,"1M × 50 × 200 KB is 10 TB a day, and 10 TB ÷ 100,000 s is about 100 MB/s."),
  C("About 100 KB/s",false,"That is a thousand times too small; check the 10 TB a day total."),
  C("About 10 GB/s",false,"That is a hundred times too large; 10 TB a day is spread over 100,000 seconds."),
  C("About 10 TB/s",false,"That confuses the daily total with a per-second rate.")])
);

/* ===== Unit 04 · Communication ===== */
QUIZ_BANK["apis"].push(
 H("tradeoff",4,"You want to rename the field name to display_name, yet millions of phones still run last year's app. What is the safest approach?",[
  C("Add the new field and keep the old one",true,"APIs evolve additively; remove the old field only once almost nobody calls it."),
  C("Rename it and ask users to update",false,"Mobile apps cannot be forced to update, so old versions would crash on their profile screens."),
  C("Rename it and keep the app unchanged",false,"The old app still reads name, so it would break the moment the field disappears."),
  C("Wait until every phone has updated, then rename",false,"You never reach every phone; measure who still calls the field instead of waiting for all.")]),
 H("estimate",2,"A phone makes three dependent calls at about 100 ms of network round trip each. One GraphQL query returns the same data, with the server fetching the parts internally. Roughly how long does the phone now wait on the network?",[
  C("About 100 ms",true,"One query means one round trip over the slow link; the fan-out happens inside the data center."),
  C("About 300 ms",false,"That is the original sequential cost, which the single query removes."),
  C("About 33 ms",false,"Splitting three calls into one does not make the round trip itself faster."),
  C("About 0 ms",false,"The phone still makes one request over the network, and that round trip still costs time.")]),
 H("diagnose",1,"A client times out after POST /orders and sends it again. The customer now has two orders. What principle was missed?",[
  C("POST is not idempotent",true,"Repeating a POST can create another resource, unlike GET, PUT and DELETE, so retries need care."),
  C("POST responses cannot be cached by anything",false,"Caching is not the issue; the duplicate came from the retry repeating a non-idempotent call."),
  C("The server should have returned 200 not 201",false,"Which success code was used has no effect on whether a repeated POST creates another order."),
  C("PUT should be used to create every resource",false,"PUT is idempotent but is for updates; the fix is a key or a design that tolerates repeats.")])
);
QUIZ_BANK["queues"].push(
 H("diagnose",3,"A worker finishes transcoding a video but crashes before acknowledging the job. What happens, and what does it demand of the job?",[
  C("The job reruns, so it must be idempotent",true,"With no ack inside the timeout the job reappears and another worker runs it again."),
  C("The job is lost and the video never appears",false,"The job is only hidden while a worker holds it, so it comes back instead of vanishing."),
  C("The queue knows it finished and deletes it",false,"Only an acknowledgement tells the queue the work is done; the crash prevented it."),
  C("Exactly-once delivery stops it running twice",false,"Exactly-once is very hard; queues give at-least-once delivery and jobs must tolerate repeats.")]),
 H("estimate",2,"Jobs arrive at 120 a second but the workers together finish only 100 a second, for a whole hour. About how big is the backlog afterwards?",[
  C("About 432,000 jobs",false,"That is every arriving job in the hour; it ignores the ones the workers did finish."),
  C("About 72,000 jobs",true,"The backlog grows by 20 jobs a second, and 20 × 3,600 is 72,000."),
  C("About 20 jobs",false,"The backlog grows every second rather than staying at the rate gap."),
  C("None, because the queue absorbs the spike",false,"A queue buys time, not capacity; when arrivals exceed throughput for hours the backlog keeps growing.")]),
 H("tradeoff",4,"Account events (created, email changed, deleted) must be processed in order per account, but you still want many workers. What do you use?",[
  C("Partitions keyed by account id",true,"The same key always goes to one partition read by one worker, so order holds per account while accounts run in parallel."),
  C("A single consumer for every message",false,"That does give global order, but it removes the parallelism you wanted."),
  C("More workers all pulling from one queue",false,"Parallel competing consumers lose ordering: a slow worker can finish an earlier event after a later one."),
  C("A dead-letter queue for out-of-order events",false,"A DLQ parks messages that repeatedly fail; it does not restore order.")])
);
QUIZ_BANK["pubsub"].push(
 H("estimate",0,"Checkout calls five other services in turn and needs every one to succeed. If each is 99.9% available, checkout availability is about…",[
  C("99.5%",true,"Availabilities multiply: 0.999⁵ is about 0.995."),
  C("99.9%",false,"That would be true for one service; with five in a row the chances multiply down."),
  C("99.0%",false,"That is too low; five services at 99.9% lose about half a percent, not a full one."),
  C("95%",false,"That is far lower than the multiplication gives; each 99.9% service costs only about 0.1%.")]),
 H("diagnose",4,"The order service saves an order, then crashes before it publishes OrderPlaced. The order exists but nobody is told. What fixes it?",[
  C("The transactional outbox",true,"The event is written in the same database transaction as the order, and a relay publishes it afterwards."),
  C("Publish first, then save the order",false,"That only flips the failure: an event could now announce an order that was never saved."),
  C("Have every subscriber poll the order database",false,"That brings back the coupling that publishing events removed."),
  C("Replay the topic from 30 days ago",false,"Replay helps with a bug in a subscriber; an event that was never published is not in the log.")]),
 H("tradeoff",2,"The email service runs 3 instances and each OrderPlaced event should lead to one email. The fraud service also needs every event. How should this be wired?",[
  C("Each service gets its own queue of events",true,"Every subscribing service receives every event, and its own instances share that queue's work."),
  C("One shared queue for all the services",false,"A queue hands each job to one consumer, so the fraud service would miss events the email service took."),
  C("Every instance subscribes separately",false,"Then all 3 email instances would each get a copy and send 3 emails."),
  C("Have the order service call each instance",false,"That is the direct-call design with all its coupling and fragility.")])
);
QUIZ_BANK["realtime"].push(
 H("estimate",1,"200,000 users each poll for new messages every 5 seconds. About how many requests per second hit the servers?",[
  C("About 40,000",true,"200,000 ÷ 5 = 40,000 requests a second, mostly answered with nothing new."),
  C("About 1,000,000",false,"That multiplies by 5 instead of dividing, and mixes up users and requests."),
  C("About 200,000",false,"That would mean every user polls once a second."),
  C("About 4,000",false,"That is ten times too low; the division gives 40,000.")]),
 H("diagnose",4,"Alice's phone goes offline in the subway while Bob keeps messaging her. How does she get the missed messages?",[
  C("She fetches everything after her last-seen id",true,"Messages are saved first, so on reconnect the app asks for everything after, say, message 1041."),
  C("The server keeps her socket open for her",false,"The socket dropped with the connection, so the server has nowhere to push to."),
  C("The push notification carries the messages",false,"A mobile push only wakes the phone; the stored messages remain the source of truth."),
  C("Bob's phone resends everything it sent",false,"Delivery is the server's job; the sender does not need to be online or to retry.")]),
 H("tradeoff",2,"A live scores page only receives updates, the client never sends anything back, and you want automatic reconnects over plain HTTP. What is the simplest fit?",[
  C("Server-Sent Events",true,"SSE is one-way server to client over plain HTTP, and browsers reconnect by themselves."),
  C("WebSockets",false,"They are for when the client talks back often, such as chat or games; here a two-way channel is more than needed."),
  C("Short polling every 2 seconds",false,"It delays updates by up to the interval and wastes most requests on empty answers."),
  C("Hold a fresh long-poll request for each score",false,"Long polling works but has to re-ask after every answer, and SSE streams over a single response.")]),
 H("tradeoff",3,"Bob's socket is on chat server 2 and Alice's is on server 1. How does his message reach her?",[
  C("Server 2 publishes to Alice's channel",true,"Whichever server holds her socket is subscribed to that channel and forwards the message."),
  C("Server 2 opens a direct socket to Alice",false,"Phones sit behind networks that block incoming connections, so servers cannot dial them."),
  C("Alice's phone polls every server in turn",false,"That gives up the instant delivery and wastes requests on servers that do not hold her."),
  C("Both users are moved onto the same server",false,"At a million users one server cannot hold every socket, so relaying across servers is needed.")])
);

/* ===== Unit 05 · Reliability ===== */
QUIZ_BANK["redundancy"].push(
 H("estimate",0,"A stack at 99.7% availability is down about 26 hours a year. If redundancy adds one more nine, about how much downtime a year is that?",[
  C("About 2.6 hours",true,"Each extra nine cuts allowed downtime by 10×."),
  C("About 13 hours",false,"That only halves it; a whole extra nine is a tenfold cut."),
  C("About 26 minutes",false,"That is a hundredfold cut, which would be two extra nines."),
  C("About 26 hours",false,"Adding a nine changes the downtime; it does not stay the same.")]),
 H("diagnose",2,"A system has two app servers and two database copies, but all four sit in one data center. A power outage there takes everything down. What was missing?",[
  C("Copies in separate failure domains",true,"Redundancy only helps if copies fail independently, so spread them across availability zones."),
  C("A third app server",false,"A third copy in the same building would still go down in the same outage."),
  C("A faster database follower",false,"Speed does not help when a shared power failure removes every copy together."),
  C("A larger load balancer",false,"Capacity is not the issue; the shared building is a correlated failure.")]),
 H("diagnose",4,"A buggy release goes to every app server in both zones at once and all of them crash on the same request. What practice limits the damage?",[
  C("A canary at 1% of traffic first",true,"Compare the canary's errors and latency, then roll out to 10%, 50% and 100%, or roll back early."),
  C("Adding a third availability zone",false,"All copies run the same broken code, so extra copies fail identically."),
  C("Moving to synchronous replication",false,"Replication settings govern data loss, not a bug shipped to every server."),
  C("Running chaos tests only on weekends",false,"Practising failures helps, but it does not stop a bad release reaching everyone at once.")]),
 H("tradeoff",3,"A team wants an RPO of zero when a database follower takes over. What does that cost them?",[
  C("Slower writes from synchronous replication",true,"The follower is never behind, but each write waits for it."),
  C("A longer RTO after every failover",false,"RTO measures time to recover service; zero RPO is about not losing recent writes."),
  C("More availability zones than regions",false,"Zone count does not set RPO; the replication mode does."),
  C("Nothing, since async already loses nothing",false,"Async replication can leave the follower seconds behind, and those writes are gone.")])
);
QUIZ_BANK["rate-limiting"].push(
 H("estimate",1,"A client's token bucket holds up to 10 tokens and refills at 10 a second. It has been idle and the bucket is full. If it sends 25 requests in the same instant, about how many pass?",[
  C("About 10",true,"Each request takes a token, and the empty bucket means the rest get 429."),
  C("About 25",false,"Without a limit all would pass; the bucket caps bursts at its size."),
  C("About 20",false,"That adds a refill that has not happened yet within the same instant."),
  C("About 1",false,"The bucket allows short bursts up to its size, not one request at a time.")]),
 H("diagnose",2,"A client is spread across 10 gateways, each counting on its own, and gets 10× its limit. What fixes it?",[
  C("Shared counters in a fast store",true,"Gateways do an atomic increment on a shared store such as Redis and check the total."),
  C("Lower each gateway's limit by half",false,"Each gateway still counts alone, so a client spread across all of them still exceeds its budget."),
  C("Switch to a fixed window counter",false,"A fixed window has its own edge problem; it does nothing about separate counters."),
  C("Let the load balancer send each client to one random gateway",false,"That would not guarantee even distribution, and a failure would shift the client.")]),
 H("diagnose",3,"A customer's 10,000 users are each well under their personal limit, yet together they use 70% of capacity and slow everyone else down nightly. What is missing?",[
  C("A per-tenant limit",true,"Limits per customer account, sized by plan, sit on top of per-user limits."),
  C("A lower per-user limit",false,"That would penalise ordinary users everywhere; the problem is the total of one account."),
  C("A larger token bucket",false,"A larger bucket lets more traffic through, making the starvation worse."),
  C("A fixed window instead of a token bucket",false,"The window type changes burst behaviour but cannot see an account's combined usage.")]),
 H("tradeoff",4,"On launch day all users arrive at once and the total exceeds capacity. Which requests should be dropped first?",[
  C("Background work such as recommendations",true,"Failing low-priority work on purpose keeps logins and checkouts working."),
  C("Checkouts, to protect the database",false,"Checkouts are the business-critical path and should be kept longest."),
  C("Random requests from every client equally",false,"Dropping blindly can hit logins and payments as often as prefetching."),
  C("Whichever client sent the most requests",false,"Per-client fairness is rate limiting; this is global overload where priority decides.")])
);
QUIZ_BANK["timeouts-retries"].push(
 H("estimate",2,"Two layers each retry a failing call up to 3 times after the first try, so 4 attempts per layer. How many calls can reach the bottom service for one click?",[
  C("Up to 16",true,"Retries multiply across layers: 4 × 4."),
  C("Up to 8",false,"That adds the layers' attempts together instead of multiplying them."),
  C("Up to 6",false,"That counts only the retries, and sums them across layers."),
  C("Up to 4",false,"That is one layer's attempts; the layers above multiply it further.")]),
 H("diagnose",3,"Payments charges a card, but the response is lost; the order service times out, retries and the customer is charged twice. What prevents this?",[
  C("An idempotency key on every attempt",true,"Payments remembers the result for each key and returns it again instead of charging twice."),
  C("A longer timeout on the order service",false,"A longer wait may reduce the timeouts but does not make a repeated charge safe."),
  C("A circuit breaker on the payment call",false,"A breaker stops calls to a failing service; it does not deduplicate a call that already succeeded."),
  C("Never retrying payment calls at all",false,"Then ordinary blips would fail orders; the safe fix is to make retries idempotent.")]),
 H("diagnose",4,"A slow payment service has used up all 200 of the order service's threads, so browsing and the cart stop working too. What limits how many calls can hurt you?",[
  C("A separate thread pool per dependency",true,"With 40 threads for payments, only those fill up while the rest keep working."),
  C("A shorter timeout on every call",false,"Timeouts limit how long one call hurts, not how many calls can pile up."),
  C("Retrying with exponential backoff",false,"Backoff spaces out attempts but does not isolate pools of threads."),
  C("Doubling the number of threads to 400",false,"A slow service would still fill 400 threads just as it filled 200.")]),
 H("tradeoff",1,"Payments has a p99 of 600 ms and your own caller gives up after 2 seconds. Which timeout is sensible for calls to payments?",[
  C("About 800 ms",true,"A bit above the dependency's p99 and shorter than your caller's timeout."),
  C("30 seconds",false,"That is long enough to hold threads while the caller has already given up."),
  C("50 ms",false,"That is below the p99, so many ordinary calls would time out and fail."),
  C("5 seconds",false,"That is longer than the caller's own 2 seconds, so the answer would arrive after nobody is waiting.")])
);
QUIZ_BANK["observability"].push(
 H("diagnose",2,"A team is paged whenever CPU passes 80%, which fires constantly and usually means nothing. What should they alert on instead?",[
  C("A fast burn of the SLO error budget",true,"Alert on what users feel, such as the share of checkouts faster than 1 second."),
  C("CPU above 95% instead of 80%",false,"A higher threshold is still a machine metric that may not match anything users feel."),
  C("Every error line in the logs",false,"At scale that would page constantly; a symptom measure over a target is better."),
  C("Nothing, relying on support tickets",false,"If users find problems before you do, you are flying blind.")]),
 H("diagnose",3,"Dashboards show checkout is slow while every server's CPU looks fine. Which tool shows how one 2.4-second request splits across the gateway, services and a third-party API?",[
  C("A distributed trace",true,"Spans joined by one trace id show where the time goes, such as 2.1 s waiting on the fraud API."),
  C("A CPU dashboard per server",false,"CPU is fine, which is exactly why it cannot explain the wait."),
  C("The average latency chart",false,"Averages blend slow requests away and cannot split one request across hops."),
  C("A fixed alert threshold",false,"Alerts tell you something is wrong, not how a request's time is divided.")]),
 H("tradeoff",4,"At 03:12 checkout errors jump from 0.1% to 6%, and a config change to inventory shipped at 03:10. What should the on-call do first?",[
  C("Roll the change back",true,"Mitigate first to restore service, then investigate the root cause."),
  C("Find the root cause before touching anything",false,"Investigating first keeps users failing; restoring service comes first."),
  C("Write the post-mortem while it burns",false,"The post-mortem comes after the incident, once service is back."),
  C("Restart every service to clear the errors",false,"A blind restart ignores the obvious clue that something just changed.")]),
 H("diagnose",1,"A dashboard shows request rate steady, failed share rising and p99 climbing, all concentrated on the payments path. Which RED signals show the problem?",[
  C("Errors and Duration",true,"Errors is the failed share and Duration the latency percentiles; rate is unchanged."),
  C("Rate only",false,"The request rate is steady, so it is not what is wrong."),
  C("Utilization and saturation",false,"Those belong to the USE method for machines, not RED for requests."),
  C("Logs and traces only",false,"Those are other pillars; the dashboard metrics show it directly.")])
);

/* ===== Unit 06 · Architecture ===== */
QUIZ_BANK["microservices"].push(
 H("diagnose",4,"A company split into twelve services but they still read each other's tables, and each feature needs changes in five services released together. What did it build?",[
  C("A distributed monolith",true,"It has the network costs of microservices and the coupling of a monolith."),
  C("A well-formed set of microservices",false,"Services that must deploy together are not independent."),
  C("A modular monolith",false,"A modular monolith is one deployable with strict boundaries, not twelve services."),
  C("A strangler fig",false,"That is a migration technique of routing one capability at a time, not a coupling problem.")]),
 H("estimate",3,"An order-history page lists 50 orders and Orders calls Catalog once per order. After Orders keeps a local read copy of product names and photos, how many Catalog calls does the page need?",[
  C("None",true,"The page reads Orders' own database, and a ProductUpdated event keeps the copy fresh."),
  C("One",false,"A single batched call would help, but the local copy removes the call entirely."),
  C("Fifty",false,"That is the N+1 behaviour the copy is meant to remove."),
  C("Five",false,"Nothing in the design divides the calls like that; the read does not go to Catalog at all.")]),
 H("tradeoff",5,"How should a team start migrating a large monolith with a strangler fig?",[
  C("Route one capability through a gateway",true,"Put the gateway in front, build a service such as Payments, and send only /payments/* to it."),
  C("Rewrite everything at once",false,"A big-bang rewrite is risky; each strangler step should be shippable and reversible."),
  C("Split by technical layer first",false,"A database or UI service just moves the coupling around."),
  C("Freeze the monolith and start a new system",false,"Everything stays unshipped until the rewrite catches up; the strangler moves one capability at a time.")]),
 H("tradeoff",0,"A single team of six has one product, deploys weekly and faces no coordination problems. What does the lesson suggest?",[
  C("Stay a monolith with strict internal modules",true,"Microservices solve an organisational scaling problem; without it they mostly add cost."),
  C("Split into one service per developer",false,"That adds network calls and operational work with no coordination problem to solve."),
  C("Add a service mesh to every module",false,"Tooling for many services is overkill for one deployable."),
  C("Give each module its own database now",false,"Separate databases remove joins and transactions, a cost worth paying only when teams need independence.")])
);
QUIZ_BANK["service-discovery"].push(
 H("diagnose",3,"A new instance registers the moment its process starts, before connections and caches are ready. For 30 seconds a third of payment calls time out. What was missing?",[
  C("A readiness check before listing it",true,"Alive is not ready; list an instance only once it can serve, and ramp its share up with slow start."),
  C("A shorter heartbeat interval",false,"Heartbeats show an instance is alive, which it was; it just was not ready."),
  C("A bigger registry cluster",false,"Registry size has no bearing on whether an instance is warm."),
  C("A longer DNS TTL",false,"A longer TTL would keep stale addresses cached for even longer.")]),
 H("estimate",4,"A 3-node registry cluster survives 1 failure and a 5-node cluster survives 2. A 7-node cluster agreeing by majority vote survives how many?",[
  C("3 nodes",true,"A majority of 4 of the 7 must stay up, so 3 can fail."),
  C("2 nodes",false,"That is the 5-node figure; adding two more nodes lets one more fail."),
  C("4 nodes",false,"That would leave only 3 nodes, short of a majority of 4."),
  C("6 nodes",false,"One node cannot form a majority on its own.")]),
 H("diagnose",1,"A runtime caches DNS answers forever, and discovery returns instance IPs through DNS. After a deploy, Orders keeps calling an instance that is gone. What is the cause?",[
  C("DNS caching beyond the TTL",true,"Clients may keep an answer for its whole TTL or longer; keep TTLs short and retry on connection errors."),
  C("The registry never learned of the new instances",false,"The new instances registered; the caller just did not look them up again."),
  C("Heartbeats were too frequent",false,"Frequent heartbeats would drop dead instances from the registry sooner."),
  C("The mesh sidecar encrypted the traffic",false,"Encryption has no effect on where calls are sent.")]),
 H("tradeoff",5,"Teams in four languages each wrote their own retry and timeout logic, so outages behave five different ways. What does a service mesh change, and what is the price?",[
  C("Plumbing in sidecars, at some latency and complexity",true,"A sidecar writes it once, in one place, at the cost of extra local hops and operations."),
  C("It removes the need for any retries",false,"Retries, timeouts and breakers still run, only inside the sidecars."),
  C("It makes every service call free of network latency",false,"A mesh adds two local hops rather than removing latency."),
  C("It replaces the API gateway for outside clients",false,"The mesh handles calls between services; the gateway is the front door for outside clients.")])
);
QUIZ_BANK["sagas"].push(
 H("diagnose",1,"In two-phase commit the coordinator crashes after all participants prepared. What happens to them?",[
  C("They wait holding locks until it returns",true,"2PC is blocking; participants cannot commit or roll back on their own."),
  C("They roll back after a short timeout",false,"After promising to commit, a participant cannot decide alone, which is why it blocks."),
  C("They commit to be safe",false,"Committing alone could contradict a decision to roll back that they never heard."),
  C("They switch to a saga automatically",false,"A saga is a different design with compensations, not a fallback inside 2PC.")]),
 H("diagnose",4,"The saga's call to rent a car times out. What is the right move?",[
  C("Query or retry with the same idempotency key",true,"A timeout means unknown, and the key returns the real answer instead of booking twice."),
  C("Cancel the hotel and flight at once",false,"That treats the timeout as a failure; the car may actually have been booked."),
  C("Assume the car was booked and continue",false,"A timeout is not a success either; the outcome is unknown."),
  C("Retry with a new key for a fresh booking",false,"A new key could create a second booking if the first succeeded.")]),
 H("tradeoff",3,"A long saga has many steps and the event-driven flow is spread over every service, making it hard to follow and change. What does the lesson suggest?",[
  C("Switch to an orchestrator",true,"A central state machine saves its state and is easier to reason about as sagas grow."),
  C("Add more events between services",false,"More events spread the flow across even more services."),
  C("Use two-phase commit across all services",false,"It blocks when the coordinator fails and needs every participant to support it."),
  C("Drop the compensating actions",false,"Without compensations a failed step leaves the earlier ones committed.")]),
 H("order",2,"Which order of saga steps is best: a seat reservation (easily undone), a card charge (a refund is not the same as never charging), an availability check (most likely to fail), a confirmation email (cannot be unsent)?",[
  C("Availability check, reserve seat, charge card, email",true,"Likeliest to fail goes first, and the hardest to undo goes last."),
  C("Email, charge card, reserve seat, availability check",false,"It starts with the step that cannot be unsent and ends with the likeliest to fail."),
  C("Charge card, availability check, reserve seat, email",false,"Charging early means a refund is needed if the check fails afterwards."),
  C("Reserve seat, email, availability check, charge card",false,"The email goes out before the likeliest-to-fail check, so it may announce something that never happens.")])
);
QUIZ_BANK["batch-stream"].push(
 H("estimate",2,"One video gets 40% of all views and its key is split by salting into 10 sub-keys spread over reducers. Roughly what share of all views does each sub-key's reducer now get from that video?",[
  C("About 4%",true,"40% divided across 10 reducers is 4% each."),
  C("About 40%",false,"That is what a single reducer got before salting."),
  C("About 0.4%",false,"That divides by 100 instead of 10."),
  C("About 10%",false,"The ten ways is the divisor, not a share of views.")]),
 H("diagnose",4,"A stream's consumer lag keeps growing. It has 4 partitions and 4 processors, and starting 4 more processors does not help. Why?",[
  C("Partitions cap parallelism",true,"Each partition is owned by one instance, so extra instances sit idle."),
  C("New instances cannot read old events",false,"Lag is not about the age of events; the new instances just get no partition to read."),
  C("The stream lost events",false,"The stream keeps everything, which is why lag, not loss, is the symptom."),
  C("Windows are too short",false,"Window size changes how results are grouped, not how many events can be read per second.")]),
 H("tradeoff",3,"A dashboard should show views in the last 10 minutes, refreshed every minute. Which window fits?",[
  C("A sliding window",true,"It overlaps: the last 10 minutes, updated every minute."),
  C("A tumbling window",false,"Tumbling windows are fixed non-overlapping slices, such as views per minute."),
  C("A session window",false,"Session windows group bursts of activity, such as how long people watched."),
  C("A batch job every night",false,"Nightly results are hours old, far from a minute-by-minute refresh.")]),
 H("diagnose",0,"A dashboard runs a big GROUP BY over 2 billion rows on the production database every minute, and the app grinds. What is the design fix?",[
  C("Append events to storage and batch-compute",true,"A nightly job writes counts to a warehouse that the dashboard reads, leaving the database to the app."),
  C("Run the same GROUP BY every second instead",false,"More frequent scans steal even more memory, CPU and disk."),
  C("Add a bigger production database",false,"Production databases are tuned for many small fast queries; huge scans still compete with the app."),
  C("Cache the dashboard query for an hour on the production database",false,"The heavy scan still runs on the production database every time the cache expires.")])
);
/* ---------- R6 additions (batch B): held-out exam questions for units 7-10 ---------- */
QUIZ_BANK["authentication"].push(
 H("estimate",0,"A password hash is tuned to take about 100 ms per guess, and an attacker has one core. About how many guesses can that core make in a day?",[
  C("About 860,000",true,"10 guesses a second x 86,400 seconds is about 864,000, nowhere near the billions a fast hash allows."),
  C("About 8.6 billion",false,"That would need about 0.01 ms per guess, closer to a fast hash such as SHA-256 on a GPU than to a deliberately slow one."),
  C("About 86,400",false,"That is one guess per second; at 100 ms per guess the rate is ten per second."),
  C("About 86 million",false,"That assumes roughly 1,000 guesses a second, which a 100 ms hash rules out.")]),
 H("diagnose",1,"The reset form answers \"no account with that email\" when the address is unknown, and \"check your inbox\" otherwise. What is the weakness?",[
  C("It reveals which emails have accounts",true,"An attacker can test any list of emails and learn exactly who is registered; reply identically either way."),
  C("The reset token will be too long to type",false,"A long random token is what the lesson wants; the problem here is the different replies, not the token."),
  C("Existing sessions stay signed in",false,"That is a separate bug worth fixing, but it is not what the two different messages expose."),
  C("The email takes too long to arrive",false,"Delivery speed is not a security flaw; the wording difference leaks information.")]),
 H("tradeoff",3,"Alice types her password and a one-time app code into a perfect fake login page, which relays both to the real site. Which defence stops this?",[
  C("Passkeys",true,"The passkey signature is tied to the real domain, so the fake site has nothing to relay."),
  C("Longer one-time codes",false,"A relay forwards whatever she types within seconds, however long the code is."),
  C("Hashing passwords with argon2id",false,"That protects a leaked database; here the password is handed over willingly and used live."),
  C("Switching codes from an app to SMS",false,"SMS is weaker than app codes, and either can still be typed into a fake page and forwarded.")]));

QUIZ_BANK["authorization"].push(
 H("diagnose",0,"Eve changes /invoices/1042 to /invoices/1043 and sees another company's invoice, although she is logged in. What is the real fix?",[
  C("Fetch the invoice only if it belongs to the caller's organisation",true,"The lookup must be scoped to who is asking; for Eve it finds nothing and returns 404."),
  C("Switch invoice ids from numbers to random UUIDs",false,"Unguessable ids slow guessing but are no substitute for an ownership check."),
  C("Hide the link to other people's invoices in the UI",false,"Attackers call the API directly with any id they like; the UI is not authorization."),
  C("Ask Eve to log in again before every request",false,"She is already authenticated; the missing piece is whether this object is hers.")]),
 H("tradeoff",2,"The application already filters every query by org_id. Why add row-level security in the database too?",[
  C("A forgotten filter no longer leaks data",true,"Defence in depth: the database filters by organisation even for a query that omits the check."),
  C("It lets you delete the application-level checks",false,"The lesson keeps both layers; row-level security is a second layer, not a replacement."),
  C("It makes queries run faster",false,"The point is safety, not speed; a filter in the database does not make queries cheaper."),
  C("It removes the need for roles inside a company",false,"Row-level security separates tenants; roles still decide what people inside one company may do.")]),
 H("diagnose",4,"A SQL-injection bug in the reports service leaked users and payment details, not just invoices. What change most reduces the damage of the next such bug?",[
  C("Give it a read-only account limited to the invoices view",true,"Least privilege limits the blast radius: at worst it leaks what it could already read."),
  C("Let the service keep admin rights but add more logging",false,"Logs help detect and investigate, but the attacker can still read every table."),
  C("Encrypt the invoices table with a longer key",false,"A service holding admin access can read whatever it needs; the issue is its permissions, not key length."),
  C("Rate-limit how often reports can be requested",false,"A single injected query can dump everything, so slowing request volume does not shrink the blast radius.")]),
 H("tradeoff",3,"\"Alice can see this folder because it was shared with her team Finance.\" Which model expresses that most naturally?",[
  C("Relationship-based access (ReBAC)",true,"It stores facts such as folder in Q3, Q3 shared with Finance, Alice in Finance, and follows the chain."),
  C("One role per person",false,"Roles group kinds of users; they struggle with per-object sharing."),
  C("Row-level security alone",false,"That separates tenants in the database; it does not model who shared what with whom."),
  C("An audit log",false,"An audit log records who accessed what afterwards; it does not decide who may.")]));

QUIZ_BANK["encryption"].push(
 H("estimate",0,"Certificates live 90 days and you want an alert 30 days before expiry. Counting from issue, on which day should the alert fire?",[
  C("Day 60",true,"90 minus 30 leaves 60 days after issue, which still gives 30 days to renew."),
  C("Day 30",false,"That is 30 days after issue, so the alert would fire two months before it is useful."),
  C("Day 90",false,"Day 90 is the expiry itself; there would be no warning at all."),
  C("Day 120",false,"The certificate would have expired a month earlier.")]),
 H("tradeoff",2,"A master key may have leaked and you hold terabytes of encrypted data. What does rotation cost with envelope encryption?",[
  C("Re-wrapping the small data keys",true,"A new master key re-wraps each data key; the data itself is never touched."),
  C("Re-encrypting every byte of the data",false,"That is what envelope encryption avoids; it would take days at this size."),
  C("Nothing, because old keys cannot be abused",false,"A leaked master key is dangerous, which is exactly why you rotate straight away."),
  C("Taking the system offline for a re-key",false,"Rotation happens in the KMS while the system keeps serving; new writes simply get fresh data keys.")]),
 H("diagnose",1,"A team encrypts its disks, then stores the key in a file on the same disk. A thief copies the backup. Why does this fail?",[
  C("The thief takes the data and the key together",true,"Keys belong in a separate KMS that never hands out its master key."),
  C("Disk encryption cannot protect backups at all",false,"At-rest encryption does protect backups; the failure is where the key was kept."),
  C("TLS was missing between the services",false,"TLS protects data on the wire and is unrelated to a stolen backup."),
  C("The disk should have been encrypted twice",false,"A second layer with the same key location would fail in the same way.")]),
 H("tradeoff",4,"Why prefer storing a payment-provider token over storing the card number encrypted?",[
  C("You never hold the card number at all",true,"Your database, logs and analytics only see worthless tokens, and the rules for holding card data stay with the provider."),
  C("Tokens are cryptographically stronger than encryption",false,"The advantage is not stronger maths; it is that there is nothing sensitive to steal."),
  C("Encrypted card numbers cannot be rotated",false,"Keys can be rotated; the gain from tokens is that you hold no card data."),
  C("Tokens make payments faster",false,"Speed is not the reason; the reason is the smaller data-protection burden.")]));

QUIZ_BANK["testing"].push(
 H("diagnose",0,"The payment provider renames a response field, yet every unit test in Checkout still passes. Why?",[
  C("The stub only knows what you told it",true,"A test double cannot notice that the real service changed; something must test against the real thing."),
  C("Unit tests are too slow to notice",false,"Speed is not the issue; they run in milliseconds but never contact the provider."),
  C("The test pyramid has too many unit tests",false,"The count is not the problem; stubs drifting from reality are."),
  C("The provider should have used a mock instead",false,"A mock is another kind of double and would drift in the same way.")]),
 H("tradeoff",1,"The Inventory team plans to rename in_stock to available, and Checkout's stub will never notice. What catches it before it ships?",[
  C("A contract test run in Inventory's pipeline",true,"It records what Checkout expects and fails Inventory's build on a breaking change."),
  C("More unit tests in Checkout using the same stub",false,"The stub still holds the old field name, so the tests keep passing."),
  C("A manual click-through once a week",false,"Manual checks are slow, rare, and cover only what someone thinks to try."),
  C("An end-to-end test of the checkout journey, run weekly",false,"It might eventually fail, but it is slow, says only that something broke, and comes too late.")]),
 H("estimate",2,"A team runs 300 end-to-end tests at about 12 seconds each, one after another. About how long does a run take?",[
  C("About an hour",true,"300 x 12 seconds is 3,600 seconds, which is why top-heavy suites become a trap."),
  C("About 6 minutes",false,"That would need about a second per test, not twelve."),
  C("About 36 minutes",false,"That corresponds to about 7 seconds per test; the arithmetic gives 3,600 seconds."),
  C("About 10 hours",false,"That is ten times too long; 300 tests x 12 s is 3,600 s.")]),
 H("diagnose",3,"A test waits a fixed two seconds for a confirmation email and fails one run in twenty. What is the best fix?",[
  C("Wait until the email actually arrives",true,"Waiting for a condition removes the guess about timing that causes the flakiness."),
  C("Raise the fixed wait to five seconds",false,"It is still a guess; it slows every run and will fail again on a slow day."),
  C("Re-run any red build automatically",false,"That trains the team to ignore failures, so a real bug gets re-run too."),
  C("Run the test only on Fridays",false,"The flakiness would remain and a regression could sit unnoticed for days.")]));

QUIZ_BANK["cicd"].push(
 H("tradeoff",0,"The pipeline now takes an hour on every push. What is the most likely effect on the team?",[
  C("People batch changes together again",true,"A slow pipeline makes small frequent merges painful, so releases grow big and hard to debug."),
  C("Main always passes, because the pipeline is thorough",false,"Thoroughness does not help if people stop merging often; the lesson says to keep it near ten minutes."),
  C("Bugs are found earlier, so deploys get safer",false,"Feedback arriving an hour later is slower, and batching raises the risk per release."),
  C("Nothing changes, because tests run on a clean machine",false,"A clean machine fixes repeatability, not speed.")]),
 H("diagnose",1,"Staging passed on image checkout:3f9c2a1, but the team rebuilt from source for production and behaviour differs. Why was this a mistake?",[
  C("A rebuild can pull different dependencies",true,"It can produce a different program from the one that was tested; promote the same image."),
  C("Production images must be rebuilt for security",false,"Only configuration differs between environments; the artifact stays identical."),
  C("The registry rejects images used in staging",false,"The registry stores the tagged image so that it can be promoted unchanged."),
  C("Rebuilding makes the deploy faster",false,"Rebuilding adds work and, worse, changes what was tested.")]),
 H("tradeoff",2,"A risky release should reach 5% of real traffic first, with error rates compared against the old version. Which strategy fits?",[
  C("Canary",true,"It sends a small slice to the new version and rolls back automatically if it looks worse."),
  C("Blue-green",false,"It switches all traffic at once; its strength is a quick switch back, not a gradual comparison."),
  C("A rolling deploy with no metrics",false,"Without comparing the two versions' numbers, nobody notices a worse version in time."),
  C("Deploying on Friday evening",false,"A big, rare release puts everything at risk at once and is the opposite of a small slice.")]),
 H("diagnose",3,"v42 renames a column from name to full_name, and during the rollout v41 servers start failing. Which first step is safe?",[
  C("Add full_name and write to both columns",true,"Expand first, so both old and new code work; only drop name once no running version uses it."),
  C("Rename the column and restart everything at once",false,"Old and new code run side by side during a deploy, so a hard rename breaks v41."),
  C("Drop name immediately and backfill later",false,"Dropping is the last step of expand and contract, not the first."),
  C("Skip staging so the change lands sooner",false,"Skipping tests adds risk; the problem is the schema order, not speed.")]),
 H("tradeoff",4,"The new checkout page is ready weeks before launch day. What does a feature flag give you?",[
  C("Deploy now, release later as a setting",true,"Deploying and releasing become separate decisions, and turning it off takes seconds, not a deploy."),
  C("A guarantee that the feature has no bugs",false,"A flag only controls who sees it; the code can still be wrong."),
  C("Permanent branches in the code that are safe to keep",false,"Flags are debt: remove each one once the feature is fully out."),
  C("No need for tests of the new page",false,"Tests still run; the flag limits who is exposed if a problem remains.")]));

QUIZ_BANK["hld-lld"].push(
 H("tradeoff",2,"The Orders team rewrites everything inside its box. What must stay the same so that other teams are unaffected?",[
  C("Its API and published events",true,"POST /orders and OrderPlaced must keep meaning the same thing; the rest is LLD."),
  C("Its class names",false,"Classes are internal LLD details that can change freely within the team."),
  C("Its table schema",false,"Tables belong to the component and are hidden behind its contract."),
  C("Its programming language",false,"Other teams only see the contract, not the language.")]),
 H("diagnose",3,"In an interview, a candidate spends twenty minutes on class diagrams and never mentions 40,000 courier locations arriving every second. What went wrong?",[
  C("They worked at the wrong level first",true,"Work top-down: requirements, numbers, HLD, then dive into one or two hard spots."),
  C("Class diagrams are never useful",false,"They are fine at the LLD level once the HLD shows where the hard problems are."),
  C("They should have chosen a database first",false,"Picking a store before the numbers and requirements is also out of order."),
  C("They should have skipped estimates",false,"The estimates are exactly what exposed the 40,000-writes-a-second problem.")]),
 H("diagnose",1,"A customer is charged twice because a payment call timed out and the order was retried. Which level should have settled this?",[
  C("Low-level design",true,"LLD handles awkward cases inside a box, such as timeouts and the same order arriving twice."),
  C("High-level design",false,"HLD decides which services and stores exist, not each retry edge case."),
  C("Neither, because retries cannot be designed",false,"Handling them is a core LLD concern, along with states and schemas."),
  C("The API gateway configuration",false,"The gateway routes traffic and cannot know whether a payment already went through.")]));

QUIZ_BANK["design-url-shortener"].push(
 H("estimate",0,"A shortener gets 200 million new links a month, each opened about 100 times. Roughly how many redirects a second on average?",[
  C("About 8,000",true,"200 million is about 80 writes a second, and 100 reads for each gives about 8,000."),
  C("About 4,000",false,"That is the figure for 100 million links a month."),
  C("About 800",false,"That uses 10 reads per link instead of 100."),
  C("About 80,000",false,"That is ten times too high; reads are 100 x about 80 writes a second.")]),
 H("estimate",1,"The service needs 6 billion links. Are 6-character base-62 codes enough?",[
  C("Yes, 62^6 is about 57 billion",true,"That is roughly nine times the need, though 7 characters leave far more room."),
  C("No, 62^6 is only about 916 million",false,"916 million is 62^5, the five-character figure."),
  C("No, you need 7 characters because 62^6 is about 3.5 billion",false,"62^7 is about 3.5 trillion; 62^6 is about 57 billion."),
  C("Yes, but only if you check for collisions",false,"Counter-based codes are unique by construction; no check is needed.")]),
 H("diagnose",2,"After choosing 301 redirects, product finds clicks cannot be counted and links cannot be expired for returning users. Why?",[
  C("Browsers remember the answer and skip you",true,"With 301 the next click never reaches the service; 302 keeps control and analytics."),
  C("301 is slower than 302",false,"301 is actually the cheapest request, because it never returns to you."),
  C("The cache evicted the links",false,"The loss comes from the browser's own memory of the redirect."),
  C("The database cannot store expiry times",false,"The table already has an expires_at column; the redirect never gets the chance to use it.")]),
 H("tradeoff",4,"Why log a click event onto a stream rather than update a counter column on every redirect?",[
  C("It keeps writes off the redirect path",true,"Otherwise cheap reads turn into thousands of writes a second on the hottest rows."),
  C("Streams give exact counts instantly",false,"A consumer adds events up every few seconds, so counts lag slightly by design."),
  C("Counter columns cannot hold large numbers",false,"Size is not the issue; contention on hot rows is."),
  C("It removes the need for a database",false,"The links table is still needed for lookups.")]));

QUIZ_BANK["design-news-feed"].push(
 H("estimate",0,"Feeds load 23,000 times a second and each user follows 200 accounts. Pure pull makes about how many author lookups a second?",[
  C("About 4.6 million",true,"23,000 x 200 is about 4.6 million, mostly recomputing a result the user saw a minute ago."),
  C("About 230,000",false,"That multiplies by 10, not by 200."),
  C("About 46,000",false,"That multiplies by 2 instead of by 200."),
  C("About 4.6 billion",false,"That is a thousand times too large.")]),
 H("estimate",1,"Posting rises to 1,000 posts a second and the average author has 200 followers. How many feed-list writes a second does fan-out on write need?",[
  C("About 200,000",true,"1,000 posts x 200 followers is 200,000 small cache writes a second."),
  C("About 1,000",false,"That counts posts, not one write per follower."),
  C("About 20,000",false,"That multiplies by 20 rather than by 200."),
  C("About 2 million",false,"That is ten times too many.")]),
 H("diagnose",2,"A pop star with 50 million followers posts, and the fan-out queue backs up so everyone else's posts wait. What is the fix?",[
  C("Do not fan out for huge accounts; pull them at read",true,"Above a threshold, merge their cached timeline into each reader's feed instead of 50 million writes."),
  C("Make the queue bigger",false,"A bigger queue just holds the backlog longer; delivery still takes minutes."),
  C("Fan out to every follower faster",false,"At 100,000 writes a second it still takes over eight minutes."),
  C("Switch every account to pull",false,"Ordinary accounts still benefit from push, so pure pull throws that away.")]),
 H("diagnose",4,"While Alice scrolls, three new posts arrive and page 2 shows three posts she already saw. What is the fix?",[
  C("Page with a cursor",true,"Ask for posts older than post 9017; the position is tied to a post, so new arrivals cannot shift it."),
  C("Use bigger pages",false,"New posts at the top would still shift every offset."),
  C("Refresh the feed every second",false,"Constant refreshing does not stabilise \"skip 20, take 20\"."),
  C("Cache page 2 for a day",false,"That would hide new posts and still be wrong for anyone whose list changed.")]));

QUIZ_BANK["design-chat"].push(
 H("estimate",0,"A chat app peaks at 20 million open connections and one tuned server holds about 200,000. How many gateway servers are needed?",[
  C("About 100",true,"20 million divided by 200,000 is about 100, before spares."),
  C("About 20",false,"That divides by one million connections per server."),
  C("About 1,000",false,"That assumes only 20,000 connections per server."),
  C("About 10",false,"That divides by two million, ten times the capacity assumed.")]),
 H("order",2,"Which sequence handles a new chat message correctly?",[
  C("Stamp and store it, confirm sent, then deliver",true,"Store first, then deliver; the server assigns order and the sender sees a tick only once it is safe."),
  C("Deliver it, confirm sent, then store it",false,"A crash mid-delivery would lose a message that the sender was told had been sent."),
  C("Confirm sent, deliver, then store only if offline",false,"Confirming before it is durable breaks the no-message-lost promise."),
  C("Order messages by each phone's clock, then store",false,"Phone clocks disagree; the server decides order once.")]),
 H("diagnose",3,"Alice's \"sent\" confirmation is lost in a lift, her app retries, and Bob would see the message twice. What prevents the duplicate?",[
  C("A unique id created before sending and reused",true,"The server recognises an id it has stored, simply acknowledges again, and receivers discard duplicates the same way."),
  C("Never retrying a failed send",false,"Then a lost confirmation would risk a lost message instead."),
  C("Trusting each phone's timestamp",false,"Clocks disagree, so a timestamp cannot identify the same message reliably."),
  C("Making the gateway stateless",false,"Gateways stay stateful, and that does not stop retries creating duplicates.")]),
 H("diagnose",4,"Gateway 2 crashes and 200,000 apps reconnect in the same second. No messages were lost. What is the remaining risk, and the fix?",[
  C("A reconnect storm; use backoff with jitter",true,"Spread the retries, register new locations, then sync from each cursor."),
  C("Lost messages; resend everything from the phones",false,"Everything was stored first, so nothing was lost."),
  C("Wrong order; trust the phones' clocks",false,"Order comes from the server's sequence numbers."),
  C("A stale registry; disable the TTL",false,"Short TTLs refreshed by heartbeats are what keep it honest.")]));

QUIZ_BANK["guarantees-tradeoffs"].push(
 H("diagnose",0,"A brief says \"the system must be fast and reliable\". What is missing before it counts as a requirement?",[
  C("A number for each promise",true,"For example p99 under 200 ms and 99.95%; adjectives are not requirements."),
  C("A choice of database",false,"Components are answers; the promises are the question."),
  C("A list of microservices",false,"Boxes come after the guarantees, not before."),
  C("More adjectives about quality",false,"Adjectives are the problem; they cannot be tested.")]),
 H("tradeoff",1,"To cut latency a team serves reads from the nearest copy. Which other promise are they spending?",[
  C("Consistency",true,"The nearest copy may be stale, so low latency costs consistency."),
  C("Durability",false,"Durability costs latency through disk confirmation; it is not what nearest-copy reads give up."),
  C("Cost",false,"Cost is a promise too, but the direct trade-off here is staleness."),
  C("Throughput",false,"Serving from nearby copies does not by itself lower throughput.")]),
 H("tradeoff",2,"For a ride-hailing dispatcher the ranking puts availability first and consistency last. Why?",[
  C("A stale trip is fine, no trip is not",true,"A driver must always get a trip; two riders briefly seeing the same car is tolerable."),
  C("Consistency is impossible to achieve",false,"It is achievable at a price; it just ranks lowest here."),
  C("Availability is free",false,"Every guarantee is bought with another, and cost is itself one of the six."),
  C("Dispatch never needs low latency",false,"The ranking puts latency second, because dispatch over 200 ms makes riders cancel.")]),
 H("tradeoff",3,"A like counter shows 1,000 when the real value is 1,001. Why is this a good place to weaken a promise on purpose?",[
  C("Being slightly wrong costs almost nothing",true,"Weaken the promise whose violation hurts least, and say so in writing."),
  C("Counters cannot be made consistent",false,"They can; strong consistency is just not worth its price for likes."),
  C("Users never look at counts",false,"Users do see them; the point is that off-by-one does not matter."),
  C("It also removes the need for durability",false,"A bank balance would keep both; likes only relax consistency.")]));

QUIZ_BANK["consistency-in-practice"].push(
 H("diagnose",0,"A teammate says \"we need consistency\" because balances must never go negative. Which kind is that?",[
  C("ACID consistency",true,"A transaction leaves the database in a valid state; CAP consistency is about copies agreeing."),
  C("CAP consistency",false,"CAP consistency asks whether every copy shows the same value."),
  C("Eventual consistency",false,"Eventual consistency is a replication model, not a rule against negative balances."),
  C("Read-your-writes",false,"That is a tuning knob so a user sees their own changes.")]),
 H("tradeoff",1,"What are the two prices of strong consistency?",[
  C("Slower reads, and reads that may fail",true,"You wait for the farthest copy, and may refuse to answer if one is unreachable."),
  C("Stale reads, and duplicated data",false,"Staleness is the price of eventual consistency."),
  C("More disk, and more writes",false,"Those are side effects, not the trade-off the lesson names."),
  C("Cheaper hardware, and faster failover",false,"Neither follows from waiting for copies to agree.")]),
 H("tradeoff",2,"Which assignment follows the cost of a stale read?",[
  C("Strong for balances, eventual for like counts",true,"Money appearing or disappearing is costly; 1,000 vs 1,001 is not."),
  C("Eventual for balances, strong for like counts",false,"This reverses the costs, risking money for a trivial number."),
  C("Strong everywhere, to be safe",false,"You would pay latency and availability everywhere for little gain."),
  C("Eventual everywhere, to be fast",false,"A stale balance can lose money.")]),
 H("tradeoff",3,"With no partition, a database answers from the nearest copy for speed. In PACELC terms, what is it choosing?",[
  C("Latency over consistency",true,"In the Else case you choose Latency or Consistency."),
  C("Availability over consistency",false,"That is the Partition case, which is not happening here."),
  C("Consistency over latency",false,"Answering from the nearest copy without waiting is the opposite choice."),
  C("Nothing, because the network is healthy",false,"PACELC exists because even a perfect network leaves this trade-off.")]));

QUIZ_BANK["scaling-judgement"].push(
 H("tradeoff",0,"A database is CPU-bound but not yet worth a sharding project. What is the right first answer?",[
  C("Move it to a bigger machine",true,"Vertical scaling needs no code changes and adds no new failure modes."),
  C("Shard it across many machines now",false,"That is a big project the lesson says to defer until it is worth it."),
  C("Add sticky sessions",false,"Sticky sessions are a loan against statelessness, not a database fix."),
  C("Add a second load balancer",false,"That removes a single point of failure at the front, not a CPU bottleneck.")]),
 H("diagnose",1,"Restarting a web server logs its users out. What does that tell you, and what is the fix?",[
  C("It is stateful; move sessions to a shared store",true,"Any request must be able to land on any server."),
  C("It is stateless; nothing to fix",false,"A stateless server can restart without losing users."),
  C("The load balancer is too slow",false,"The logout comes from session data living in memory."),
  C("It needs a bigger machine",false,"More resources do not remove the dependence on one server.")]),
 H("diagnose",2,"A load balancer sits in front of ten healthy stateless servers and the whole site goes down when it fails. What should have been done?",[
  C("Run two with floating IP or DNS failover",true,"The load balancer is itself a single point of failure."),
  C("Add more servers behind it",false,"Ten healthy servers are unreachable if the only front door fails."),
  C("Switch to IP hash",false,"IP hash pins clients to servers and does not remove the single front door."),
  C("Turn off health checks",false,"Health checks keep traffic away from sick servers, which is useful."),
 ]),
 H("diagnose",3,"A cart lives in one server's memory with sticky sessions, and that server dies. What was the mistake, and the fix?",[
  C("State on one server; move the cart to a shared store",true,"Then the servers go back to stateless and scaling works again."),
  C("Too few servers; add a second sticky one",false,"A second sticky server holds a different cart and leaves the same failure."),
  C("The load balancer should use round-robin on the same state",false,"The state still lives on one server, so any server that lacks it cannot serve."),
  C("The cart should be larger",false,"Size has nothing to do with it.")]));
/* ---------- R6 additions (held-C): held-out exam questions, units 11-14 ---------- */
QUIZ_BANK["tcp-udp"].push(
 H("diagnose",1,"On a lossy mobile link, one dropped packet freezes a whole TCP download for a moment, even though later bytes already arrived. What causes the stall?",[
  C("Ordered delivery holds back later bytes",true,"TCP delivers in order, so everything behind the lost packet waits until it is re-sent (head-of-line blocking)."),
  C("The handshake is repeated for every packet",false,"The handshake happens once when the connection opens, not per packet."),
  C("TCP gives up and falls back to UDP when loss appears",false,"TCP never switches protocols; it keeps retransmitting until the packet arrives."),
  C("The receiver discards all bytes received after the loss and asks for the whole file again",false,"TCP re-sends only the missing packet; it does not restart the transfer.")]),
 H("tradeoff",2,"Why did HTTP/3 move onto QUIC, which runs over UDP, instead of staying on plain TCP?",[
  C("It rebuilds reliability per stream",true,"With per-stream reliability, one lost packet stalls only its own stream instead of every stream on the connection."),
  C("UDP guarantees delivery and ordering, so no recovery logic is needed at all",false,"UDP guarantees neither; QUIC adds its own reliability on top of it."),
  C("UDP needs a longer handshake, which makes pages more secure",false,"UDP has no handshake of its own, and the move was about avoiding stalls, not adding steps."),
  C("TCP cannot carry web pages over mobile networks at all",false,"TCP carries web pages fine; its cost on lossy links is head-of-line blocking.")]),
 H("tradeoff",3,"A multiplayer game sends each player's position 30 times a second and also sends purchase confirmations. Which pairing fits the lesson's rule?",[
  C("Positions over UDP, purchases over TCP",true,"A late position is worse than a lost one, but a lost purchase message is unacceptable."),
  C("Both over TCP so that nothing is ever lost",false,"Retransmitting an old position is pointless, and head-of-line blocking would stall fresh updates."),
  C("Both over UDP because it has the lowest latency",false,"A dropped purchase message with no retransmission would corrupt the transaction."),
  C("Positions over TCP, purchases over UDP",false,"This reverses the rule: it reliably delivers stale positions and gambles with payments.")])
);
QUIZ_BANK["dns"].push(
 H("estimate",3,"A record has a 24-hour TTL. You lower it to 60 seconds and switch the IP address a minute later. How long might some users still reach the old server?",[
  C("Up to about 24 hours",true,"Resolvers that cached the record under the old TTL keep it until that TTL runs out; the new 60 s value is only seen on the next refresh."),
  C("About 60 seconds",false,"60 s applies only to answers fetched after the change; resolvers holding the old 24 h entry never saw it."),
  C("None, because resolvers are told when a record changes",false,"DNS has no push notification; caches simply expire."),
  C("Until the root servers are updated",false,"The root points to TLDs and does not hold your records, so it is not involved.")]),
 H("diagnose",2,"Looking up www.shop.example returns a CNAME to edge.cdn.example, not an IP. What must the resolver do before it can answer the browser?",[
  C("Resolve the aliased name in a new lookup",true,"A CNAME is an alias to another name, so the resolver does a fresh lookup to reach an A or AAAA record."),
  C("Hand the CNAME to the browser as if it were the address",false,"A browser needs an IP to connect; a CNAME is just a name."),
  C("Ask the root server to convert the CNAME into an IP",false,"Roots only point to TLD servers; they do not resolve aliases."),
  C("Cache the CNAME and fail the request until the TTL expires",false,"Nothing needs to expire; the lookup simply continues with the target name.")]),
 H("order",1,"A resolver with a cold cache looks up example.com. In which order does it ask servers?",[
  C("Root, then .com TLD, then authoritative",true,"Each answer is a referral that narrows the search, ending at the authoritative server."),
  C("Authoritative, then TLD, then root",false,"The resolver cannot know the authoritative server before the TLD refers it."),
  C("TLD, then root, then authoritative",false,"The root is what points to the right TLD, so it comes first."),
  C("Root, then authoritative, skipping the TLD",false,"The root does not know example.com's server; the .com TLD does.")])
);
QUIZ_BANK["proxies"].push(
 H("diagnose",1,"An office wants outside sites to see only one shared address and wants gambling sites blocked for staff. Which middleman fits?",[
  C("A forward proxy",true,"It sits in front of the clients, hides them from servers and can filter what they reach."),
  C("A reverse proxy",false,"A reverse proxy sits in front of servers and hides them from clients; it does not represent the staff."),
  C("A load balancer",false,"A load balancer spreads traffic across servers doing the same job; it is neither a filter nor a client representative."),
  C("An API gateway",false,"A gateway is a front door for services, not a representative for clients.")]),
 H("tradeoff",3,"Twenty backends all serve HTTPS. What do you mainly gain by terminating TLS at a reverse proxy?",[
  C("Certificates and crypto work in one place",true,"The proxy decrypts once; backends speak plain HTTP internally with no per-server certificates."),
  C("The proxy stops being a single point of failure",false,"A lone proxy is still a single point of failure, so you run two with failover."),
  C("Traffic stays encrypted from client to each backend",false,"Terminating at the proxy means the internal hop is plain HTTP."),
  C("The load balancer is no longer needed for twenty servers",false,"Terminating TLS is unrelated to spreading traffic across servers.")]),
 H("tradeoff",2,"A small site runs a single application server. Which statement is correct?",[
  C("A reverse proxy still helps; a load balancer does not",true,"A reverse proxy gives caching, SSL and hiding even with one server; balancing needs several same-function servers."),
  C("Neither helps until there are at least two servers",false,"A reverse proxy helps even with one server."),
  C("A load balancer helps, a reverse proxy does not",false,"This reverses it: with one server there is nothing to balance."),
  C("Both are required to serve HTTPS at all",false,"Neither is required; they are optional layers that add benefits.")])
);
QUIZ_BANK["api-gateway"].push(
 H("estimate",2,"A product page needs six services. From a phone, each round trip takes 120 ms. A gateway calls the six services in parallel over a fast internal network, about 10 ms each. About how long does the client wait?",[
  C("About 130 ms",true,"One slow round trip over the last mile plus roughly 10 ms of internal fan-out."),
  C("About 720 ms",false,"That is six sequential 120 ms round trips, which is what the client pays without a gateway."),
  C("About 10 ms",false,"This forgets that the client still makes one round trip over the slow link."),
  C("About 240 ms",false,"Nothing in the design adds a second slow round trip.")]),
 H("diagnose",3,"One general backend returns big payloads, so the web app is happy but the mobile app is slow and drains the battery. Which change does the lesson suggest?",[
  C("A separate backend for each frontend",true,"A Backend For Frontend shapes data for mobile and for web separately."),
  C("Add more servers behind the single backend",false,"The problem is the shape of the response, not capacity."),
  C("Make the web app call every microservice directly",false,"That makes clients chattier, the granularity problem the gateway exists to remove."),
  C("Remove the gateway and let mobile call services itself",false,"Mobile would then make many round trips over a slow link.")]),
 H("tradeoff",1,"Which job belongs at the API gateway rather than being repeated in every service?",[
  C("Checking the caller's identity once",true,"Auth is a cross-cutting concern the gateway can handle at the edge."),
  C("Computing the discount on an order",false,"Business rules belong in services; putting them in the gateway builds a distributed monolith at the edge."),
  C("Writing rows to the orders table",false,"Data ownership stays with the service that owns the data."),
  C("Deciding how a refund is approved",false,"That is business logic, which the lesson says must stay out of a thin gateway.")])
);

QUIZ_BANK["idempotency"].push(
 H("diagnose",2,"Two retries carrying the same idempotency key arrive at the same instant, and the customer is charged twice. What was missing?",[
  C("An atomic check-and-record step",true,"A unique constraint or Redis SET NX makes the first caller win; a get-then-set race lets both pass."),
  C("A longer expiry on the key",false,"Expiry governs how long keys live and has nothing to do with a simultaneous race."),
  C("Switching the endpoint from POST to PUT",false,"The method does not make a concurrent check-then-act safe."),
  C("A fingerprint hash of the payload",false,"A fingerprint rejects mismatched payloads under one key, but both retries here are identical.")]),
 H("diagnose",1,"A client sends DELETE /orders/9 twice. The first call returns 200 and the second 404. Is DELETE idempotent?",[
  C("Yes, since the server state is the same",true,"Idempotent means repeating leaves the same state; the response code may differ."),
  C("No, because the two responses differ",false,"Idempotency is about server state, not identical responses."),
  C("No, because deletes create a new resource each call",false,"That describes POST; DELETE removes the resource and a repeat is a no-op."),
  C("Only if the server stores an idempotency key",false,"DELETE is naturally idempotent; keys are for operations like POST /payments.")]),
 H("tradeoff",3,"A broker redelivers the message 'credit $10' to a consumer that already processed it. What is the best fix?",[
  C("Record the message ID in the same transaction",true,"A dedup table written together with the side effect makes a duplicate a safe no-op."),
  C("Demand exactly-once delivery from the broker",false,"Exactly-once across a network is generally not achievable; at-least-once plus idempotent processing is the target."),
  C("Process faster so redelivery never happens",false,"Duplicates come from retries after lost acknowledgements, not from slow consumers."),
  C("Store the ID in a separate step after crediting",false,"A crash between the two steps would credit twice on redelivery; they must be atomic.")])
);
QUIZ_BANK["circuit-breaker"].push(
 H("order",2,"A breaker is Open and its timeout expires. The probe requests then succeed. Which sequence of states does it pass through?",[
  C("Open, half-open, closed",true,"The timeout moves it to half-open; successful probes close it again."),
  C("Open, closed",false,"It never jumps straight back; half-open is the cautious probe in between."),
  C("Half-open, open, closed",false,"It would only go back to open if the probes failed."),
  C("Closed, half-open, open",false,"That is not the recovery path; closed is the healthy start state.")]),
 H("diagnose",0,"Payments is down and every checkout waits 30 seconds on it. Soon pages that never touch payments stop responding too. Why?",[
  C("Waiting callers use up threads and connections",true,"Many callers stuck on one dead service exhaust shared resources, a cascading failure."),
  C("The payments outage corrupts the product database",false,"The other pages fail because of exhausted resources, not corrupted data."),
  C("The load balancer removes every healthy server",false,"Nothing is wrong with those servers apart from resources held by blocked calls."),
  C("TCP retransmits flood the whole network",false,"The lesson's cause is blocked callers piling up, not packet loss.")]),
 H("tradeoff",3,"The breaker around payments has tripped. What else does the lesson say you need?",[
  C("A fallback response and an alert",true,"The breaker stops the bleeding; a degraded answer serves users, and a trip is a signal to investigate."),
  C("Nothing, since open means the problem is solved",false,"A tripped breaker is a symptom, not a solution."),
  C("A longer timeout on every payment call",false,"A longer timeout leaves callers waiting, which is what the breaker avoids."),
  C("Permanently disable the breaker to retry all calls",false,"Removing it would let callers pile onto the sick service again.")])
);
QUIZ_BANK["backpressure"].push(
 H("estimate",3,"A flash sale sends 80,000 requests while the system can handle 10,000. Roughly what share must be rejected or shed?",[
  C("About 88%",true,"70,000 of the 80,000 are over capacity, which is 70 ÷ 80."),
  C("About 12%",false,"That is the share that can be served (10 ÷ 80), not the share rejected."),
  C("About 70%",false,"70,000 is the excess count; the share is 70,000 divided by 80,000."),
  C("None, because the queue absorbs the spike",false,"An unbounded queue just stores up a collapse; the excess should be rejected clearly.")]),
 H("diagnose",2,"After a 503 blip, 5,000 clients retry after exactly 1 s, then 2 s, then 4 s, and knock the recovering service over each time. What is missing?",[
  C("Jitter on the backoff",true,"Randomness spreads retries out so clients do not hit the service in lockstep."),
  C("A larger queue on the service",false,"A bigger queue just stores up more of the stampede."),
  C("Retrying immediately without waiting",false,"That would hammer the service even harder."),
  C("A shorter exponential base",false,"Even doubling aside, identical timers still synchronise every client.")]),
 H("tradeoff",0,"To avoid ever returning a 503, a team removes the queue's size limit before a traffic spike. What is the likely result?",[
  C("The queue outgrows memory and everything slows",true,"Spilling to disk causes cache misses and slow reads, even for jobs already queued."),
  C("Throughput stays constant and latency is unaffected",false,"Past memory the whole system slows, including the jobs already queued."),
  C("The extra queued work is processed faster",false,"Longer queues do not add capacity; they add waiting."),
  C("Clients stop retrying, so load falls",false,"Nothing here reduces demand; the backlog only grows.")])
);
QUIZ_BANK["event-sourcing"].push(
 H("estimate",0,"An account's event log reads: deposited 100, withdrew 50, deposited 20. What does replaying it produce as the current balance?",[
  C("$70",true,"100 - 50 + 20; the state is derived by replaying the history."),
  C("$20",false,"That is only the last event, not the replayed total."),
  C("$170",false,"This adds the withdrawal instead of subtracting it."),
  C("$50",false,"That is the middle event, not the result of replaying all of them.")]),
 H("diagnose",2,"A team says: 'Our services talk through Kafka events, so we do event sourcing.' Is that right?",[
  C("No, that is event-driven architecture",true,"Events as messages between services are EDA; event sourcing stores events as the state itself."),
  C("Yes, publishing events to a broker is event sourcing",false,"Event sourcing is a storage approach, not a messaging one."),
  C("Yes, but only when the broker is Kafka",false,"The broker does not decide it; the source of truth does."),
  C("No, since event sourcing requires CQRS first",false,"They combine well, but one does not require the other.")]),
 H("tradeoff",3,"With CQRS plus event sourcing, a user deposits money and reads the balance an instant later but still sees the old value. Why?",[
  C("The read view lags the event log",true,"Projections are built by consuming events, so the view is eventually consistent with the write side."),
  C("The event was overwritten by the older balance",false,"The log is append-only; nothing is overwritten."),
  C("Queries were sent to the write model",false,"The queries here hit the read view, which is what lags."),
  C("Event sourcing cannot store balances",false,"Balances are derived views of the events; they exist, just a moment behind.")])
);
QUIZ_BANK["normalization"].push(
 H("diagnose",0,"In one flat table of people and teams, deleting Team B also wipes out the people who belong to it. Which anomaly is this?",[
  C("A deletion anomaly",true,"Removing one fact accidentally removes another because they share a row."),
  C("An insertion anomaly",false,"Insertion is being unable to add a person without a team."),
  C("An update anomaly",false,"Update is changing a fact in several rows, such as promoting Hailey."),
  C("A transitive dependency",false,"That is a normal-form concept, not the anomaly described.")]),
 H("tradeoff",2,"A product page is denormalized: the category name and review count are embedded in the product document. What does that cost?",[
  C("Writes must update every embedded copy",true,"Faster reads are paid for with writes and the risk that copies drift."),
  C("Reads now need three joins",false,"Embedding removes the joins; it is the normalized design that needs them."),
  C("The schema is no longer allowed to change",false,"Nothing prevents schema changes; the cost is keeping copies consistent."),
  C("Referential integrity improves",false,"Redundant copies weaken consistency; normalization is what improves it.")]),
 H("tradeoff",3,"Why do teams that shard or federate their database tend to denormalize more?",[
  C("Joins across machines get expensive",true,"Once data is split, joins cross the network, so keeping needed copies together is cheaper."),
  C("Sharding forbids foreign keys in any form",false,"The issue is cost, not a ban on relations."),
  C("Normalized tables cannot be copied between servers",false,"Tables can be copied; the problem is the cost of cross-network joins."),
  C("Denormalized data is always smaller",false,"Duplicates make it larger; the gain is read speed.")])
);
QUIZ_BANK["geohashing"].push(
 H("diagnose",3,"Two drivers 20 m apart straddle a cell boundary and get different geohash prefixes. A rider's query for their own cell finds only one. What is the fix?",[
  C("Also query the neighbouring cells",true,"Geohash is a grid, not a perfect distance metric, so check the cell plus its neighbours."),
  C("Use a shorter prefix and ignore precision",false,"A coarser cell shifts the boundary but does not remove it."),
  C("Compute exact distances to every driver",false,"That is the naive scan the index exists to avoid."),
  C("Treat the two drivers as unrelated",false,"They are close in space; the prefix simply does not show it.")]),
 H("estimate",1,"You need cells of roughly 150 m. Using the lesson's table (5 chars ~4.9 km, 6 ~1.2 km, 7 ~153 m, 9 ~4.8 m), how many geohash characters?",[
  C("7 characters",true,"Seven characters give cells of about 153 m."),
  C("5 characters",false,"Five characters give cells of about 4.9 km, far too coarse."),
  C("6 characters",false,"Six characters give about 1.2 km, still too coarse."),
  C("9 characters",false,"Nine characters give about 4.8 m, far more precision than needed.")])
);

QUIZ_BANK["whatsapp"].push(
 H("diagnose",1,"Alice sends from her phone and then her laptop; two chat servers stamp arrival time with their own clocks, and Bob sees the reply before the question. What fixes it?",[
  C("A per-conversation sequence number",true,"One ever-increasing ID assigned in one place defines the order every client sees."),
  C("More accurate device timestamps",false,"Clocks drift, and device timestamps cannot be trusted."),
  C("A single global counter for all chats",false,"That would bottleneck the system; per-conversation counters shard naturally."),
  C("Sending both messages through one socket",false,"Alice has several devices, each with its own socket, so this is not possible."),
 ]),
 H("tradeoff",3,"A group has 1,000 members. Why is one shared copy under the group's own sequence number cheaper than writing a private copy to every member's inbox?",[
  C("Storage and writes do not scale with group size",true,"Each member keeps a pointer to the last ID seen and reads the shared log."),
  C("Private copies cannot be encrypted",false,"Encryption is a separate concern from where copies are stored."),
  C("Members would otherwise receive messages out of order",false,"Order comes from the sequence ID, not from the number of copies."),
  C("Shared copies avoid any need for fan-out",false,"Fan-out still happens at delivery time; it moves rather than vanishes.")]),
 H("diagnose",4,"After a tunnel, a phone reconnects saying 'I have up to 10,412', gets the gap replayed, and receives message 10,415 twice. How is the duplicate handled?",[
  C("By recognising the message ID",true,"Delivery is at-least-once, so receipts and the client cache key on the ID and ignore repeats."),
  C("The server guarantees exactly-once delivery",false,"The lesson stresses the network cannot be trusted to deliver exactly once."),
  C("By comparing arrival timestamps",false,"Timestamps are unreliable; the message ID is the key."),
  C("The user must delete the repeat manually",false,"Deduplication is automatic.")]),
 H("tradeoff",3,"What does end-to-end encryption make harder for a chat service?",[
  C("Server-side search",true,"The server only sees ciphertext, so it cannot search message contents."),
  C("Assigning sequence numbers to messages",false,"Sequencing uses IDs and metadata, which the server can still see."),
  C("Routing messages to the right socket",false,"Routing metadata stays visible to the server."),
  C("Storing messages in the append-only log",false,"The store holds ciphertext just as easily as plain text.")])
);
QUIZ_BANK["discord-messages"].push(
 H("estimate",2,"Under Cassandra p99 reads ran 40 to 125 ms; on ScyllaDB p99 reads were about 15 ms. Roughly how much faster is the worst end of the old band?",[
  C("About 8 times",true,"125 ÷ 15 is a little over 8; the tail shrank far more than the average."),
  C("About 2 times",false,"That would be a 30 ms result, not 15 ms."),
  C("About 100 times",false,"That would need p99 near 1 ms."),
  C("No real change",false,"The tail latency fell sharply, which is the point of the move.")]),
 H("diagnose",0,"Past about 100 million messages, a single MongoDB replica gave unpredictable latency. Why?",[
  C("Data and indexes outgrew RAM",true,"Reads started hitting disk, which changes the character of the system."),
  C("MongoDB cannot append new documents",false,"Writes were not the problem; the working set was."),
  C("Replicas could not elect a primary",false,"The lesson ties it to memory, not elections."),
  C("Messages could no longer be ordered by ID",false,"Ordering was not the failing point.")]),
 H("diagnose",1,"At about 177 Cassandra nodes, p99 latency spikes at unpredictable moments. Which causes does the lesson name?",[
  C("Compaction and garbage-collection pauses",true,"Compacting SSTables competes with live traffic and JVM GC pauses create latency spikes."),
  C("The cluster running out of write capacity",false,"Writes were cheap; the read path was the expensive one."),
  C("Too few nodes for the data volume",false,"Adding nodes made operations harder, not easier."),
  C("Clients using the wrong query language",false,"The query language was not the issue.")]),
 H("tradeoff",3,"One very busy channel produces more writes than a single partition should hold. What does the lesson suggest?",[
  C("Time buckets plus caching the recent tail",true,"Bucketing spreads the channel across partitions, and the cache absorbs most tail reads."),
  C("Store every message in one giant partition",false,"That makes the hotspot worse."),
  C("Drop older messages from the channel",false,"Messages must still be stored; bucketing is for growth."),
  C("Randomise message IDs to avoid ordering",false,"A monotonically increasing ID is what makes the tail a contiguous scan.")])
);
QUIZ_BANK["slack-message"].push(
 H("estimate",2,"A fleet of 10 Channel Servers grows to 11 and channels are assigned by hash % N. What happens to channel ownership?",[
  C("Nearly every channel gets reassigned",true,"Modulo reshuffles almost everything when N changes; consistent hashing moves only the affected arcs."),
  C("Only about one channel in eleven moves",false,"That is closer to what consistent hashing achieves, not modulo."),
  C("No channel moves, since the hash is unchanged",false,"The result of hash % N changes whenever N does."),
  C("Only newly created channels move",false,"Existing channels are remapped too.")]),
 H("order",1,"Which order does a new message follow on the write path?",[
  C("Client, WebApp, Admin Server, Channel Server",true,"WebApp validates, Admin finds the owner via the hash, and the Channel Server appends it."),
  C("Client, Admin Server, WebApp, Channel Server",false,"The client talks to WebApp first, not to the directory."),
  C("Client, Channel Server, Admin Server, WebApp",false,"The Channel Server is the owner found at the end of the route."),
  C("Client, Gateway Server, WebApp, Channel Server",false,"Gateways belong to the push path and are not the write entry point.")]),
 H("diagnose",3,"Why can a chat server not simply call a browser to deliver a new message?",[
  C("An HTTP server cannot call a browser",true,"Something has to bridge the gap, which is why a WebSocket opened by the client is used."),
  C("Browsers refuse to receive any message",false,"They can, over a connection they opened."),
  C("Messages are too large for a browser",false,"Size is not the issue; the direction of the connection is."),
  C("The Admin Server blocks outbound calls",false,"The Admin Server only locates channels.")]),
 H("tradeoff",1,"A Gateway Server serving thousands of sockets falls behind the Channel Server. Which approach keeps one slow region from growing without limit?",[
  C("Bounded queues, then resync from the log",true,"Batch or drop stale frames and let clients catch up using the last ID they saw."),
  C("Slow the Channel Server so it never outpaces any gateway",false,"That would hurt every region for one slow gateway."),
  C("Buffer every frame in an unbounded queue",false,"That is the unbounded-queue trap."),
  C("Disconnect all clients permanently",false,"Clients can resync from the durable channel log.")])
);

QUIZ_BANK["youtube-uploads"].push(
 H("estimate",0,"YouTube has reported over 500 hours of video arriving every minute. About how many hours of video is that per day?",[
  C("About 720,000 hours",true,"500 × 60 × 24 = 720,000."),
  C("About 30,000 hours",false,"That is 500 × 60, one hour's worth."),
  C("About 12,000 hours",false,"That is 500 × 24, which forgets the minutes."),
  C("About 7,200 hours",false,"This is off by a factor of 100.")]),
 H("diagnose",5,"A worker dies after writing 2 of 5 renditions. How does the pipeline keep viewers from seeing a broken ladder?",[
  C("Publish only when the whole ladder is complete",true,"Renditions go under temporary keys and are published all at once."),
  C("Serve the 2 finished renditions immediately",false,"An incomplete rung must never be published."),
  C("Delete the source video so it is re-uploaded",false,"The job is simply retried; idempotent outputs make that safe."),
  C("Let the CDN fetch the missing rungs on demand",false,"The CDN serves published immutable objects, not half-built ones.")]),
 H("tradeoff",1,"What is the cost of adding more rungs and formats to the rendition ladder?",[
  C("More compute and more stored bytes forever",true,"Each rung multiplies both; measure what is actually played and prune the rest."),
  C("Slower playback start for every viewer",false,"Players pick one rung, so extra rungs do not slow the start."),
  C("Uploads take longer to ingest",false,"Ingest is unaffected; the work happens after upload."),
  C("Lower quality on the existing rungs",false,"Existing rungs are unchanged.")]),
 H("diagnose",2,"A creator's connection drops at 90% of a large upload. How should ingest behave?",[
  C("Resume from the last checkpointed chunk",true,"Chunked, resumable uploads turn a flaky link into a durable transfer."),
  C("Restart the whole upload",false,"That wastes the 90% already sent."),
  C("Keep the file on the application server",false,"Bytes go straight to an object store."),
  C("Discard it and encode what arrived",false,"A truncated file would be rejected by validation.")]),
 H("tradeoff",4,"Why is the VCU cluster organised as server, tray and card?",[
  C("A failed card is a small repair unit",true,"Capacity grows a server at a time and failure domains stay small."),
  C("It makes each frame encode faster",false,"The hierarchy is about operations."),
  C("It lets cards be shared with unrelated GPU jobs",false,"The VCU is silicon for video encoding."),
  C("It removes the need for a job queue",false,"The queue still decouples upload from processing.")])
);
QUIZ_BANK["live-streaming"].push(
 H("tradeoff",3,"A live player's buffer is increased from about 3 seconds to about 10. What changes?",[
  C("Smoother playback but further behind live",true,"A longer buffer absorbs jitter but pushes viewers further behind reality."),
  C("Lower latency with the same smoothness",false,"Bigger buffers add delay."),
  C("Higher quality encodes at the source",false,"The player buffer does not affect encoding."),
  C("Fewer segments per second from the origin",false,"The segment rate is set upstream.")]),
 H("diagnose",2,"Viewers on fibre watch fine, but phone viewers on mobile data stall because the stream has a single bitrate. What is the fix?",[
  C("Produce several bitrates with a manifest",true,"The player picks the rung its connection sustains and switches as conditions change."),
  C("Raise the single bitrate for everyone",false,"That makes mobile viewers stall more."),
  C("Remove segmentation so one file streams",false,"Segments enable quick recovery and quality switching."),
  C("Switch every viewer to RTC",false,"RTC is for conversation-grade latency, not mass broadcast.")]),
 H("tradeoff",4,"A video-call app and a live concert broadcast both need low delay. Which protocol choice does the lesson support?",[
  C("RTC for the call, HLS or DASH for the concert",true,"Calls cannot tolerate seconds of delay; broadcasts accept seconds to serve millions cheaply."),
  C("HLS for the call, RTC for the concert",false,"This reverses the lesson."),
  C("RTMP to viewers in both cases",false,"RTMP is the contribution leg from encoder to server."),
  C("DASH for both since it supports Apple devices",false,"DASH is not supported on Apple devices.")]),
 H("tradeoff",1,"Cutting segments from 6 seconds to 1 second lowers delay. What does it cost?",[
  C("More requests and encode overhead",true,"Shorter segments trade overhead for faster start and recovery."),
  C("Segments can no longer start at keyframes",false,"They still begin at keyframes."),
  C("A larger origin outbound bandwidth per viewer",false,"Per-viewer bitrate is unchanged."),
  C("The replay copy becomes unusable",false,"Segmentation does not affect replay.")])
);
QUIZ_BANK["netflix-caching"].push(
 H("diagnose",2,"A very popular key's TTL expires and thousands of requests hit the backend at once. What defences does the lesson give?",[
  C("Single-flight refills and TTL jitter",true,"One request does the refill and keys no longer expire together."),
  C("Raise the cache hit ratio by evicting more keys",false,"Evicting causes more misses."),
  C("Disable the cache during peaks",false,"That sends every request to the backend."),
  C("Make the database the source of truth",false,"It already is in a lookaside cache.")]),
 H("tradeoff",5,"An EVCache outage hits two things: lookaside entries and nightly precomputed home pages used as a primary store. Which has no fallback?",[
  C("The precomputed home pages",true,"With the cache as primary store, a miss is a missing page, so you need versioned rebuilds and a last-known-good copy."),
  C("The lookaside entries",false,"Lookaside reads fall through to services and databases."),
  C("Both recover automatically",false,"They fail differently."),
  C("Neither, since both live in Cassandra",false,"The home page lives only in the cache read path.")]),
 H("tradeoff",4,"An engineer proposes caching video segments in EVCache. Why is that the wrong layer?",[
  C("Video bytes are served from edge servers",true,"S3 and Open Connect handle the video; EVCache holds small decision data."),
  C("EVCache cannot store values larger than a byte",false,"Size is not the argument."),
  C("Video never needs low latency",false,"Latency matters; it is about which layer."),
  C("Cassandra stores all video",false,"Video lives in S3 and Open Connect.")]),
 H("tradeoff",3,"Which data must not rely on a transient session cache alone?",[
  C("Billing and entitlement records",true,"Anything that must survive a cache flush belongs in a durable store."),
  C("Where a viewer paused a title",false,"Session state is a good cache citizen, with a natural expiry."),
  C("The current playback session key",false,"A short TTL clears abandoned sessions."),
  C("Cached UI strings",false,"They are re-published asynchronously.")]),
 H("tradeoff",0,"Why does Netflix precompute home pages overnight instead of building them when a viewer opens the app?",[
  C("It moves the work off the interactive path",true,"With a short attention budget, a read becomes a single fast lookup."),
  C("Overnight jobs avoid ever needing a cache",false,"The results are written into EVCache."),
  C("Personalisation is impossible at request time",false,"It is possible but too slow for the budget."),
  C("It removes the need for watch history",false,"The jobs use watch history and recommendations.")])
);
/* ---------- R6 held-out: units 15-18 ---------- */
QUIZ_BANK["twitter-for-you"].push(
 H("diagnose",6,"Candidate producers lag, but the ranker is healthy. What do readers notice?",[
  C("A thin, stale pool, so the feed turns repetitive",true,"Ranking can only order what sourcing supplied, so a quiet source means repeats."),
  C("Slower scoring on every request, because each candidate takes longer to evaluate",false,"Scoring cost depends on how many candidates arrive, not on how stale they are."),
  C("One author flooding the whole screen",false,"That is what a skipped or misconfigured diversity stage causes."),
  C("Missing ads and who-to-follow cards",false,"The mixer adds those after ranking, from other sources.")]),
 H("tradeoff",5,"Why was write-time fan-out brutal for an account with millions of followers?",[
  C("One post became millions of inserts",true,"The write path copied the post into every follower's timeline at posting time."),
  C("Followers could not read it until nightly",false,"Reads were fast; the cost was paid when the post was written."),
  C("The cache refused large accounts",false,"Cache size was not the issue; the number of writes was."),
  C("Ranking had to run once per follower",false,"The 2012 model had no neural ranker in this path.")]),
 H("order",4,"Where does the Timeline Mixer inject ads and who-to-follow suggestions?",[
  C("After ranking, on the finished feed",true,"Mixing last lets business items be chosen without rerunning the ranker."),
  C("Before sourcing, into the candidate pool",false,"Then they would be filtered and scored like tweets, hiding business rules inside relevance."),
  C("Inside the neural network as a feature",false,"The model scores tweets; ads are not an input signal to it."),
  C("During global filtering",false,"That stage removes items such as seen or blocked posts; it adds nothing.")])
);
QUIZ_BANK["design-gmail"].push(
 H("diagnose",1,"Alice's server must find where to deliver mail for Bob's domain. What does it query?",[
  C("The domain's MX records, through DNS",true,"MX entries name the SMTP server that accepts mail for the domain."),
  C("Bob's mail client directly, at whatever address it last used",false,"Clients are edge devices that may be offline; mail goes to servers."),
  C("The recipient's IMAP mailbox",false,"IMAP is for reading mail that has already been filed."),
  C("A POP3 index at Gmail",false,"POP3 downloads mail to a client; it does not locate a domain.")]),
 H("diagnose",4,"A receiver acknowledged a message just before crashing, so the sender retried. What can happen?",[
  C("Bob gets a second copy, hidden by message ID",true,"Delivery is at-least-once; clients de-duplicate using the message ID."),
  C("The message is lost for good",false,"Queued retries turn outages into delay, not loss."),
  C("Alice's client sends it again by itself",false,"The retry comes from the sending server's queue."),
  C("The retry is rejected as spam",false,"Retries are normal; identity checks judge the sender, not the repeat.")]),
 H("tradeoff",3,"Why do senders push over SMTP while readers pull with IMAP or POP3?",[
  C("Readers choose when to read and on which device",true,"Pulling lets the recipient decide timing, device and whether mail stays on the server."),
  C("Pulling is always faster than pushing",false,"Speed is not the reason; the owners of each direction differ."),
  C("SMTP cannot carry attachments",false,"SMTP carries whole messages, attachments included."),
  C("IMAP was built to replace DNS lookups",false,"IMAP only retrieves mail from a mailbox.")])
);
QUIZ_BANK["reddit-architecture"].push(
 H("diagnose",5,"A cache miss storm hits Reddit. What takes the load?",[
  C("Postgres, which sits behind memcached",true,"Missing keys fall through to the core database, which is not sized for the full read load."),
  C("Cassandra, which replaces the cache",false,"Cassandra serves newer features; it is not the cache's fallback."),
  C("RabbitMQ workers, which drain the vote queue behind the page",false,"Queues carry deferred writes such as votes, not read misses."),
  C("The CDN origin shield",false,"The CDN handles edge reads; here the miss is behind the application.")]),
 H("diagnose",5,"A RabbitMQ backlog builds up during a viral post. What do users see?",[
  C("Votes and submissions lag behind the page",true,"The action is acknowledged, but workers apply it later."),
  C("Pages stop loading from the edge",false,"Reads come from the CDN and caches, not from the queue."),
  C("Moderation rules stop firing",false,"Moderation runs on a separate Kafka path."),
  C("Postgres rejects every write",false,"The queue absorbs spikes so the database is not overwhelmed.")]),
 H("tradeoff",3,"Why use Debezium change data capture instead of letting each service write to every store?",[
  C("One authoritative write is streamed to the others",true,"It avoids the dual-write problem of updating several systems reliably from app code."),
  C("It removes the need for caches",false,"Caches stay; CDC keeps them and replicas consistent."),
  C("It makes votes synchronous",false,"Votes still go through RabbitMQ asynchronously."),
  C("It replaces Postgres with Kafka",false,"Postgres stays the core store; CDC streams its changes.")])
);
QUIZ_BANK["uber-api-layer"].push(
 H("tradeoff",3,"What is the main cost of one all-encompassing gateway in front of 2,200+ microservices?",[
  C("Every team's change meets in one shared place",true,"Shared gateway code can hold up unrelated products, and all traffic piles up at one edge."),
  C("Authentication must be repeated in every service",false,"A single edge is exactly where such rules live once."),
  C("Clients need to know each service address",false,"Clients talk to the single gateway."),
  C("It cannot route to more than two services",false,"The first-generation split had two services; the gateway fronted thousands.")]),
 H("diagnose",1,"In the 2014 design, which job belongs to the API service rather than dispatch?",[
  C("Holding long-term data about users and trips",true,"Dispatch matched riders and drivers; the API service kept the durable record."),
  C("Matching a rider with a driver live",false,"That is the dispatch service's job."),
  C("Serving map tiles",false,"Tiles are not part of this split."),
  C("Routing between 2,200 services",false,"That came with the second-generation gateway.")]),
 H("diagnose",5,"A geohash cell in downtown Manhattan holds a huge share of restaurants while an ocean cell holds none. What is this?",[
  C("Skew, because cells are fixed-size but people are not",true,"A uniform grid over a non-uniform world creates hotspots and empty cells."),
  C("A bug in prefix matching that sends restaurants to the wrong cell",false,"Prefix lookups work; the imbalance is a property of fixed cells."),
  C("A sign the index is missing",false,"The index exists; the cells simply fill unevenly."),
  C("Boundary handling failing",false,"Boundary issues concern neighbouring cells, not occupancy.")])
);
QUIZ_BANK["airbnb-soa"].push(
 H("diagnose",5,"Every Airbnb service layer may call every other layer. What is the risk?",[
  C("A distributed monolith with worse latency",true,"Loose coupling only helps when dependency directions stay intentional."),
  C("The gateway stops routing requests to the services below it",false,"The gateway still routes; the problem is the web of calls below it."),
  C("Data services lose their tables",false,"Ownership is unchanged; calls multiply."),
  C("The Monorail comes back",false,"It was eliminated once all reads and writes had moved.")]),
 H("diagnose",6,"Half of an entity's writes still go to the Monorail and half to a new data service. What is wrong?",[
  C("There are two sources of truth for that entity",true,"A partial migration leaves two owners, the worst of both designs."),
  C("The data service is too slow",false,"Speed is not the issue; ownership is."),
  C("The gateway lacks a route",false,"Routing works; the data has two writers."),
  C("Derived services cannot read it",false,"They can read, but they would see inconsistent copies.")]),
 H("tradeoff",4,"Where do rules that span several entities belong in Airbnb's layering?",[
  C("In middle-tier services",true,"They hold business logic that does not belong at the data or derived-data level."),
  C("Inside one data service",false,"A data service owns one entity and should not be told about the others."),
  C("In the presentation layer",false,"Presentation services only shape responses for clients."),
  C("In the gateway",false,"The gateway routes and composes; it should not take over business logic.")])
);
QUIZ_BANK["ecommerce-workflow"].push(
 H("order",2,"A checkout charges the card before reserving stock. What can go wrong?",[
  C("The customer pays for a basket the warehouse cannot fill",true,"Reserve first, then charge, so a refund is not needed for a broken promise."),
  C("The reservation expires too late",false,"Expiry applies to holds, which this ordering does not create."),
  C("The basket is split twice",false,"Splitting happens between order management and reservation."),
  C("The catalogue shows wrong prices",false,"Pricing is a separate system from the payment-stock order.")]),
 H("tradeoff",3,"Why should order splitting come before stock reservation?",[
  C("Each sub-order is promised from its own warehouse",true,"Splitting by location first means stock is reserved from the right place."),
  C("Splitting is cheaper than reserving",false,"Cost is not the reason; the reservation target is."),
  C("Payments only accept one order at a time",false,"The reason is warehouse location, not payment limits."),
  C("Transportation cannot handle a large basket",false,"Transportation receives outbound orders after commitment.")]),
 H("diagnose",6,"Two teams share one private version set and one adds a dependency. What must also happen in Brazil?",[
  C("The new dependency is merged into that version set",true,"A new dependency must also be merged into the private space."),
  C("It must be published to the live set",false,"The live set is the public default; the private set needs its own entry."),
  C("The build graph must be turned off until the dependency lands",false,"The DAG is what makes builds repeatable."),
  C("The package builder must run ARM only",false,"It supports several platforms; this is unrelated.")])
);
QUIZ_BANK["payment-system-design"].push(
 H("order",4,"Which order matches the platform's money path after a Buy click?",[
  C("Record event, execute via PSP, update wallet, append ledger",true,"The event is durable first; the wallet and ledger follow a successful charge."),
  C("Update wallet, execute via PSP, record event, append ledger",false,"A failed charge must never raise a spendable balance."),
  C("Append ledger, record event, update wallet, execute via PSP",false,"Nothing is recorded as paid before the money actually moves."),
  C("Execute via PSP, append ledger, record event, update wallet",false,"The event must be written before any follow-up action.")]),
 H("tradeoff",4,"Why keep both a wallet and a ledger?",[
  C("The wallet is current state; the ledger shows how it arose",true,"A disputed payout is answered from the ledger entries."),
  C("They are copies of the same number, kept in two places for safety",false,"They answer different questions: spendable balance versus history."),
  C("The ledger is faster to read",false,"The wallet gives the current balance quickly."),
  C("Regulators forbid a wallet alone",false,"The reason is auditability, not a rule about wallets.")]),
 H("diagnose",6,"A transaction appears in the ledger today but in the PSP's file only tomorrow. How should reconciliation treat it?",[
  C("As a temporary break, retried against the next file",true,"If the external record turns up, the break clears without manual action."),
  C("As fraud, blocked at once",false,"A cut-off timing gap is a normal, expected mismatch."),
  C("As a duplicate, deleted",false,"Nothing is duplicated; the record is just late."),
  C("As a format error, reformatted",false,"Formats are normalised separately from cut-off timing.")])
);
QUIZ_BANK["upi-in-india"].push(
 H("tradeoff",3,"What does NPCI hold in a UPI transfer?",[
  C("The routing, not the money",true,"It routes by handle; the remitter bank debits and the beneficiary bank credits."),
  C("The balances of both users",false,"The money stays at the remitter and beneficiary banks."),
  C("The payer's PIN",false,"The PIN travels encrypted and is checked by the remitter bank."),
  C("The merchant's card",false,"UPI moves between bank accounts, not through a card network.")]),
 H("estimate",5,"Alice pays Bob ₹100 over UPI. How many account movements happen?",[
  C("Two: a debit and a credit",true,"HDFC debits Alice; SBI credits Bob. NPCI routes both requests."),
  C("One: a single transfer",false,"Two different banks each need their own instruction."),
  C("Three: debit, credit and fee",false,"Person-to-person UPI is free; there are only the two legs."),
  C("None: the apps move the money",false,"The apps are front ends; the two banks move the money.")]),
 H("diagnose",6,"Bob is credited in seconds, yet HDFC and SBI settle later. Why?",[
  C("Customer credit is real-time; interbank settlement is deferred and netted",true,"NPCI nets each bank's obligations and settles through RBI accounts in cycles through the day."),
  C("The confirmation is fake until settlement, when the banks finally agree it happened",false,"Bob's credit is real and spendable; settlement is a separate process."),
  C("UPI cannot settle at all",false,"Settlement happens in net cycles through the day."),
  C("NPCI retries the debit at settlement",false,"Settlement nets obligations; it does not retry the payment.")])
);
QUIZ_BANK["avoiding-double-payment"].push(
 H("diagnose",3,"A payment reached the server but the acknowledgement was lost. The client retries without a key. What results?",[
  C("A second charge",true,"The server cannot tell the retry from a new purchase."),
  C("A harmless no-op",false,"Only an idempotency check would make it harmless."),
  C("An automatic refund",false,"Nothing in the retry path refunds anything."),
  C("A rejected timeout",false,"The server simply executes the request again.")]),
 H("diagnose",5,"A client generates a new UUID on every retry. What happens to idempotency?",[
  C("It is defeated, since each retry looks like a new payment",true,"The client must create the key once and reuse it for retries."),
  C("It still works, since UUIDs are unique",false,"Uniqueness is the problem: the server never sees the same key twice."),
  C("It works only for Stripe",false,"Any service using idempotency keys depends on the same client behaviour."),
  C("It expires faster, so the server forgets the first attempt sooner",false,"Expiry is a server-side window, not tied to key reuse.")]),
 H("tradeoff",4,"On a repeat of a known idempotency key, what should the server return?",[
  C("The recorded outcome of the first execution",true,"Storing the answer lets later calls return the same result without executing again."),
  C("An error saying the key was used",false,"The repeat is the same operation observed twice, not an error."),
  C("A fresh charge with the same key",false,"That would create the duplicate the key exists to prevent."),
  C("Nothing, to avoid confusing the client",false,"The client needs the outcome to know it succeeded.")])
);
QUIZ_BANK["how-search-engines-work"].push(
 H("diagnose",1,"A search engine stops crawling for a year. What drifts?",[
  C("Freshness, as pages change and appear",true,"Discovery is never finished; the crawler is the system's freshness budget."),
  C("The ranking formula itself, which decays without fresh crawls",false,"Ranking logic is unchanged; its inputs go stale."),
  C("The browser's DNS cache",false,"The browser and DNS are part of a separate request path."),
  C("The TCP handshake",false,"Connections still work; the data is old.")]),
 H("tradeoff",2,"Why is the index organised around words rather than stored as a pile of pages?",[
  C("Queries arrive as words and need fast lookup",true,"Pointing each term back at its pages lets a question be answered quickly."),
  C("Words take less disk than pages",false,"The point is query speed, not storage size."),
  C("Pages cannot be downloaded twice",false,"Re-crawling is normal; indexing is about lookup."),
  C("It avoids needing a crawler",false,"The crawler is still the discovery stage.")]),
 H("tradeoff",6,"Why does a good page at position twenty matter so little?",[
  C("Almost nobody sees it, so order is the product",true,"Ranking turns the retrieved set into the list users actually read."),
  C("Retrieval hides it from the index",false,"It was retrieved; it was ranked low."),
  C("Query analysis deletes it",false,"Analysis interprets the query, not the results."),
  C("The browser never renders it",false,"Rendering is separate from where a result is placed.")])
);
QUIZ_BANK["design-google-maps"].push(
 H("tradeoff",3,"Why are map tiles easy to serve through a CDN?",[
  C("Each tile is a static, precomputed file",true,"Static files can be cached near users without changing."),
  C("Tiles are generated per user, on the device that asks for them",false,"Per-user content could not be cached for everyone."),
  C("Traffic is baked into every tile",false,"Live traffic is a separate component from static imagery."),
  C("The CDN computes routes",false,"Routes come from the route planner, not from tiles.")]),
 H("order",5,"Which order does the route planner follow?",[
  C("Find top-K paths, estimate time for each, rank them",true,"It keeps alternatives, predicts time with live and historical traffic, then ranks with preferences."),
  C("Rank paths, estimate time, find top-K",false,"There is nothing to rank before the candidate paths exist."),
  C("Estimate time, geocode, find paths",false,"Geocoding comes first, to turn an address into coordinates."),
  C("Find one shortest path and stop",false,"The shortest path is not always the fastest, so several are kept.")]),
 H("diagnose",4,"A user types an address as the destination. What must happen before route search?",[
  C("Geocoding resolves it to latitude and longitude",true,"Route calculation needs positions, not address text."),
  C("The client downloads every tile for the whole route first",false,"Tiles are for drawing, not for resolving an address."),
  C("The location service ranks routes",false,"The location service records pings."),
  C("Location pings are deleted",false,"Pings are kept to spot road changes and feed live traffic.")])
);
QUIZ_BANK["how-google-docs-works"].push(
 H("tradeoff",1,"Why do clients send operations rather than the whole document on each keystroke?",[
  C("It keeps the live channel small",true,"A change to make is far smaller than a copy of the file."),
  C("Documents cannot be stored whole",false,"Current content is stored; the point is traffic size."),
  C("WebSockets only accept short text",false,"The choice is about efficiency, not protocol limits."),
  C("It removes the need for a queue",false,"The queue still persists operations before transformation.")]),
 H("diagnose",4,"Alice inserts at position 5 while Bob deletes near position 5. Applying both naively does what?",[
  C("Loses an edit or leaves clients showing different text",true,"Concurrent edits against the same spot need conflict resolution."),
  C("Nothing, because the network orders them",false,"Both edits are valid; the collision is in the document, not the network."),
  C("Locks the document for both users",false,"The design aims at live concurrent editing, not locks."),
  C("Deletes the file metadata",false,"Metadata is stored separately from edits.")]),
 H("tradeoff",6,"Why store operations as well as the current content?",[
  C("They show how the document got there",true,"Operations let late joiners catch up and allow rebuilds or audits."),
  C("They replace the file metadata",false,"Metadata, content and operations are three separate stores."),
  C("They make WebSockets unnecessary",false,"Real-time delivery still uses the WebSocket channel."),
  C("They remove the need for conflict handling",false,"Concurrent edits still need transformation.")])
);

/* ---------- R5: held-out questions for lessons that had fewer than four ---------- */
QUIZ_BANK["consistent-hashing"].push(
 H("estimate",0,"A cache cluster using hash % N grows from 4 to 5 servers. About how many keys now map to a different server?",[
  C("About 80%",true,"Changing N changes the answer for nearly every key, so almost all of them miss at once."),
  C("About 20%",false,"That is what consistent hashing moves, roughly 1/N."),
  C("About 5%",false,"Only keys near the new server move under consistent hashing, and still about a fifth of them."),
  C("None, because hashes do not change",false,"The hashes stay the same but the modulus changes, so the placements do.")]),
 H("diagnose",3,"With four servers on a ring, server C dies and D suddenly carries twice the traffic of A or B. What would prevent this?",[
  C("Virtual nodes for each server",true,"Many small arcs per server spread a leaver's keys across all the others."),
  C("Hashing keys with a longer hash",false,"A longer hash does not make server arcs more even."),
  C("Switching to hash % N",false,"That would reshuffle nearly every key when a server leaves."),
  C("Removing the replicas",false,"Replicas are copies for durability; they do not set how arcs are sized.")]),
 H("tradeoff",4,"Each key is stored on the first three distinct servers clockwise. If its owner A dies, what happens?",[
  C("B and C still hold copies, and the next server takes A's share",true,"Replicas on the next servers keep the data available."),
  C("The key is lost until A returns",false,"That would be true with only one copy per key."),
  C("Every key on the ring is remapped",false,"Only the arc A owned is affected."),
  C("Clients stop using the ring",false,"Clients keep hashing and walking clockwise.")])
);
QUIZ_BANK["unique-ids"].push(
 H("diagnose",0,"Two shards each use AUTO_INCREMENT and both hand out id 1004. What breaks?",[
  C("Two different orders share one id",true,"Each shard counts alone, so uniqueness is lost across shards."),
  C("Neither shard can insert any more rows",false,"Each keeps inserting; the ids just collide across them."),
  C("The ids stop sorting by time inside a shard",false,"Within a shard the counter still increases."),
  C("The primary key index is corrupted",false,"Each index is fine; the problem is the same id on two shards.")]),
 H("diagnose",4,"A Snowflake machine's clock is corrected two seconds back. What can go wrong?",[
  C("It repeats timestamps and can issue duplicate ids",true,"The guard is to remember the last timestamp and refuse to go backwards."),
  C("Ids stop fitting in 64 bits",false,"The layout is fixed; its size does not change."),
  C("The machine id field is overwritten",false,"The machine id is a separate field of the id."),
  C("Other machines' ids become invalid",false,"Each machine's ids depend on its own clock and machine id.")]),
 H("tradeoff",3,"Why does leading an id with a timestamp (UUID v7) help the primary key's B-tree?",[
  C("Inserts return to the right-hand edge of the index",true,"New ids are larger than old ones, so they land on the last page."),
  C("It makes the id shorter than 64 bits",false,"UUID v7 is still 128 bits."),
  C("It removes the randomness entirely",false,"It keeps random bits after the 48-bit timestamp."),
  C("It needs a central ticket server",false,"It needs no coordination, only a clock.")])
);
QUIZ_BANK["cap"].push(
 H("tradeoff",1,"During a partition, a store keeps both regions accepting writes. What must it do afterwards?",[
  C("Resolve the conflicts when the copies reconnect",true,"Available systems are eventually consistent and must merge or pick between disagreeing writes."),
  C("Nothing, since the copies agree on their own",false,"They diverged, so somebody must decide which write wins or merge them."),
  C("Roll back every write made during the partition",false,"That would throw away the answers users were given."),
  C("Switch to a single region permanently",false,"The copies are reconciled, not retired.")]),
 H("estimate",3,"With N = 3 copies, which write and read settings always reach a copy that saw the latest write?",[
  C("W = 2 and R = 2",true,"W + R = 4 is more than N = 3, so every read overlaps a confirmed copy."),
  C("W = 1 and R = 1",false,"W + R = 2 does not exceed 3, so a read may hit a stale copy."),
  C("W = 1 and R = 2",false,"W + R = 3 equals N, so the sets can miss each other."),
  C("W = 0 and R = 3",false,"A write confirmed by no copy has no guarantee at all.")]),
 H("diagnose",2,"A user saves an address through the US copy, then corrects it two seconds later through the EU copy, and the old one wins. What went wrong?",[
  C("Last write wins trusted a US clock running fast",true,"Each server stamps writes with its own drifting clock, so newer can look older."),
  C("The EU copy was in a partition",false,"The correction reached the EU copy and was stored; the problem was how the winner was chosen."),
  C("A quorum read returned both values",false,"The failure came from timestamp comparison, not read quorums."),
  C("The database lost the write",false,"Nothing was lost; the wrong one was chosen.")])
);
QUIZ_BANK["consensus"].push(
 H("diagnose",0,"A is cut off from B and C. B stops hearing A and promotes itself. What follows if A keeps serving?",[
  C("Two leaders accept writes, creating split brain",true,"Two histories appear that can never be cleanly merged."),
  C("Both are blocked until the network heals",false,"Without a majority rule each side simply carries on."),
  C("The write log is automatically merged",false,"The histories diverge; nothing merges them cleanly."),
  C("C elects a third leader",false,"There is no automatic third leader in that setup, and it would not solve the problem.")]),
 H("estimate",4,"Why is a four-node cluster a trap compared with three?",[
  C("The majority is 3, so it still survives only one failure",true,"You pay for another machine that can fail without gaining tolerance."),
  C("It cannot elect a leader at all",false,"It can; it just gains nothing over three."),
  C("It survives two failures",false,"Two failures leave 2 of 4, which is not a majority."),
  C("It needs fencing tokens",false,"Fencing handles paused leaders, not cluster size.")]),
 H("diagnose",5,"Leader B freezes for 20 seconds, C is elected for term 3, then B wakes and writes. What stops it?",[
  C("Storage refuses B's write because its token is lower",true,"Every request carries the term as a fencing token and storage remembers the highest it has seen."),
  C("B notices its own pause and steps down",false,"B believes no time has passed, so it cannot rely on noticing."),
  C("The followers revert B's write later",false,"The stale write must be refused at storage, not repaired afterwards."),
  C("A heartbeat lock blocks the network",false,"The fix does not depend on timing or heartbeats.")])
);
QUIZ_BANK["transactions"].push(
 H("diagnose",0,"Ana and Ben both read 1 seat left under read committed, then both write a booking. Why did BEGIN and COMMIT not help?",[
  C("Each read saw the latest committed value, 1",true,"Read committed does not stop a second reader from deciding on the same value."),
  C("Transactions cannot contain reads",false,"They can; isolation is what decides what concurrent ones see."),
  C("COMMIT was never sent",false,"The booking committed; it was sold twice because both read before either wrote."),
  C("The database had no seats table",false,"The table existed; the issue is concurrent read-then-write.")]),
 H("diagnose",4,"Ana locks account A then B while Ben locks B then A, and both wait forever. What fixes the pattern?",[
  C("Always lock rows in a consistent order",true,"If both take A first, one simply waits and no cycle forms."),
  C("Add more indexes to the accounts table",false,"Indexes do not change lock order."),
  C("Use read committed instead of snapshot",false,"The isolation level does not remove the cycle."),
  C("Hold the locks for longer",false,"Longer holds make deadlocks more likely.")]),
 H("tradeoff",5,"A 3-second card payment is inside the booking transaction, holding a row lock. What should replace it?",[
  C("Hold the seat for ten minutes, pay outside, then confirm",true,"A short reservation commits at once; payment runs outside any transaction."),
  C("A bigger connection pool",false,"Waiting buyers still hold connections while the lock is held."),
  C("A serializable isolation level",false,"Stronger isolation does not shorten the lock."),
  C("Skipping the seat check",false,"That would allow double booking.")])
);
QUIZ_BANK["files"].push(
 H("tradeoff",1,"Why hand a phone a presigned URL instead of proxying a 2 GB upload through app servers?",[
  C("Servers stop holding connections just to pass bytes",true,"The phone uploads straight to storage with one-use permission."),
  C("Object storage cannot accept app uploads",false,"It can; the signed link is how permission is delegated."),
  C("It lets the database store the video",false,"The video bytes stay in object storage."),
  C("It makes the URL permanent",false,"The link allows one upload to one key for a short time.")]),
 H("diagnose",3,"A user deletes a photo: the database row goes but the files stay. What is the cost?",[
  C("Orphaned objects cost money and stay reachable by link",true,"Two stores can disagree, so deletes and pending rows need cleanup."),
  C("The CDN refuses to serve other photos",false,"Other objects are unaffected."),
  C("The database cannot restart",false,"The row is gone; the bytes just remain."),
  C("The presigned URL is revoked",false,"The link was for the upload and is unrelated to the delete.")]),
 H("diagnose",4,"A developer makes the storage bucket public so images show. What is the risk?",[
  C("Anyone can list it and download every object",true,"Public buckets are a common cause of leaks, including private originals."),
  C("Images load more slowly",false,"Speed is not the issue; exposure is."),
  C("The CDN stops caching",false,"A public bucket does not change CDN caching."),
  C("Uploads need larger parts",false,"Part size has nothing to do with access control.")])
);
QUIZ_BANK["stateless"].push(
 H("diagnose",4,"A profile photo is saved to Server A's disk, then Server B gets the next request and cannot find it. What is the fix?",[
  C("Store files in shared object storage",true,"Servers stay interchangeable when files do not live on one machine."),
  C("Enable sticky sessions for every user",false,"That pins users to a server, which breaks if it crashes."),
  C("Copy the disk to every server nightly",false,"Files would be missing until the next copy."),
  C("Use a longer session cookie",false,"The cookie does not carry the file.")])
);
QUIZ_BANK["cdn"].push(
 H("diagnose",4,"A personalised account page is cached at the edge and a second user sees the first user's name. What is the fix?",[
  C("Mark private pages so edges never cache them",true,"Only shared, static files belong in a shared cache."),
  C("Lower the TTL to one second",false,"Even a short TTL can serve one user's page to another."),
  C("Add an origin shield",false,"A shield reduces origin load; it does not decide what may be cached."),
  C("Give the page a fingerprinted name",false,"A version in the name does not stop different users sharing the same copy.")])
);
QUIZ_BANK["sql-nosql"].push(
 H("tradeoff",4,"Users need relevance-ranked full-text search across product descriptions. What fits?",[
  C("A search engine fed from the database",true,"A specialist index handles ranking while the database stays the source of truth."),
  C("A LIKE query with no index",false,"That scans every row and has no relevance ranking."),
  C("A key-value store by product id",false,"Key lookups cannot rank text matches."),
  C("A bigger relational server",false,"Machine size does not give the engine relevance ranking.")])
);
QUIZ_BANK["storage-engines"].push(
 H("tradeoff",4,"A service ingests huge volumes of small writes and rarely reads them back. Which engine fits?",[
  C("An LSM-tree",true,"Memtable and sequential flushes make writes cheap, at some read cost."),
  C("A B-tree",false,"B-trees favour reads and in-place updates, with costlier random writes."),
  C("A column store",false,"Columns suit analytical scans, not a stream of tiny writes."),
  C("A bigger WAL only",false,"The log alone does not make the engine write-friendly.")])
);
QUIZ_BANK["geohashing"].push(
 H("diagnose",3,"Two restaurants are 50 metres apart but on opposite sides of a cell edge, and share almost no prefix. What should the search do?",[
  C("Check neighbouring cells as well",true,"Nearby points can fall in adjacent cells, so a query must look at the neighbours."),
  C("Trust the longer prefix only",false,"That would miss nearby points across the boundary."),
  C("Switch to a full table scan",false,"The grid still shrinks the candidate set."),
  C("Drop the exact distance test",false,"The distance test is needed to trim the survivors.")])
);
/* R5: goal (and, where clear, kind) tags for the original questions, so a miss names the goal. */
(function(){var T={"request-lifecycle#0":[3],
"request-lifecycle#1":[4,"diagnose"],
"latency-throughput#0":[1],
"napkin-math#0":[0,"estimate"],
"vertical-horizontal#0":[1,"tradeoff"],
"load-balancing#0":[1],
"stateless#0":[2],
"caching#0":[4],
"cdn#0":[2],
"sql-nosql#0":[0],
"indexes#0":[2,"estimate"],
"storage-engines#0":[0],
"replication#0":[1],
"sharding#0":[1],
"consistent-hashing#0":[2,"estimate"],
"unique-ids#0":[3],
"cap#0":[1],
"consensus#0":[1],
"transactions#0":[2],
"files#0":[0],
"apis#0":[2,"tradeoff"],
"queues#0":[2],
"pubsub#0":[2],
"realtime#0":[2],
"redundancy#0":[0,"estimate"],
"rate-limiting#0":[1],
"timeouts-retries#0":[2],
"observability#0":[3],
"microservices#0":[1],
"service-discovery#0":[1],
"sagas#0":[2,"tradeoff"],
"batch-stream#0":[3],
"authentication#0":[0],
"authorization#0":[0],
"encryption#0":[3],
"testing#0":[2],
"cicd#0":[1],
"hld-lld#0":[0],
"design-url-shortener#0":[2],
"design-news-feed#0":[1],
"design-chat#0":[2],
"guarantees-tradeoffs#0":[0],
"consistency-in-practice#0":[0],
"scaling-judgement#0":[0],
"tcp-udp#0":[2],
"dns#0":[1],
"proxies#0":[1],
"api-gateway#0":[2],
"idempotency#0":[1],
"circuit-breaker#0":[2],
"backpressure#0":[1],
"event-sourcing#0":[1],
"normalization#0":[1],
"geohashing#0":[2],
"whatsapp#0":[2],
"whatsapp#1":[2,"diagnose"],
"discord-messages#0":[1,"tradeoff"],
"discord-messages#1":[3],
"slack-message#0":[2],
"slack-message#1":[3,"tradeoff"],
"youtube-uploads#0":[3,"tradeoff"],
"youtube-uploads#1":[1],
"live-streaming#0":[1],
"live-streaming#1":[2,"diagnose"],
"netflix-caching#0":[3],
"netflix-caching#1":[2],
"twitter-for-you#0":[1],
"twitter-for-you#1":[4,"diagnose"],
"design-gmail#0":[3],
"design-gmail#1":[4,"diagnose"],
"reddit-architecture#0":[4],
"reddit-architecture#1":[3],
"uber-api-layer#0":[1],
"uber-api-layer#1":[5],
"airbnb-soa#0":[3],
"airbnb-soa#1":[6],
"ecommerce-workflow#0":[2,"order"],
"ecommerce-workflow#1":[5],
"payment-system-design#0":[3],
"payment-system-design#1":[6],
"upi-in-india#0":[2],
"upi-in-india#1":[5],
"avoiding-double-payment#0":[1],
"avoiding-double-payment#1":[5],
"how-search-engines-work#0":[0],
"how-search-engines-work#1":[3,"order"],
"design-google-maps#0":[3],
"design-google-maps#1":[5,"order"],
"how-google-docs-works#0":[3],
"how-google-docs-works#1":[5]};
  Object.keys(T).forEach(function(k){var h=k.indexOf("#"),q=(QUIZ_BANK[k.slice(0,h)]||[])[+k.slice(h+1)];if(!q)return;q.goal=T[k][0];if(T[k][1])q.kind=T[k][1];});})();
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

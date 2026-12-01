// Shared formatting for HLD concepts and interview cases.
const levels = ['basic', 'basic', 'mid', 'mid', 'senior', 'senior', 'senior', 'scenario', 'scenario', 'scenario'];

export const section = (id, title, ...paragraphs) => ({ id, title, paragraphs });
export const source = (title, url) => ({ title, url });

const visuals = {
  'hld-video-streaming': 'Draw a narrow upload pipe feeding a row of transcoding workers, and a very wide fan of CDN edges serving short immutable segments to players that step their bitrate up and down.',
  'hld-id-generator': 'Draw one 64-bit long split into a 41-bit clock field, a 10-bit worker field and a 12-bit counter. Each server owns a leased worker number, and the clock only moves forward.',
  'hld-web-crawler': 'Draw priority queues on the left feeding one small queue per host, each with a clock showing when that host may be fetched again, and a seen-set filtering links on the way back.',
  'hld-google-docs': 'Draw several editors around one document owner. Each sends an edit stamped with the revision it saw; the owner shifts it past newer edits, numbers it, logs it and broadcasts it.',
  'hld-flash-sale': 'Draw a huge crowd at a CDN, a turnstile letting a steady line through, and a single counter of 10,000 that only ever moves down by one atomic step, with expired holds flowing back.',
  'hld-requirements': 'Picture two columns: product promises on the left and traffic, storage and latency assumptions on the right. Change one number on the right and see which promise becomes harder to keep.',
  'hld-scaling': 'Picture two independent JVMs and one seat row. Additional JVMs add processing capacity, but both claims must still cross the same ownership boundary at A1.',
  'hld-load-balancing': 'Follow one encrypted connection to the first component that can read its HTTP path. Draw a health indicator over each target and remove the one that fails readiness.',
  'hld-caching': 'Picture the advisory seat map on a short-lived copy while the database keeps the ownership record. The publish and delete arrows can race even when the write transaction succeeds.',
  'hld-databases': 'Draw one show shard with a primary, a slightly behind replica and a separate search projection. Label each outgoing read with the freshness it requires before choosing its destination.',
  'hld-cap': 'Divide two regions with a missing network link. Put a tick only on the side that still holds write authority. Now place the advisory browse operation onto both sides.',
  'hld-pacelc': 'Draw a healthy timeline with one local hop and one 80 ms cross-region hop. Then cut that second hop and decide separately which operations can still give a usable answer.',
  'hld-consistency': 'Keep version 9 on the client’s receipt and version 7 on the nearest replica. The receipt sets a minimum for the next read, even though other users can temporarily see version 7.',
  'hld-queues': 'Draw two partition logs and a consumer position on each. Put the event effect and processed marker in one box, then place the offset checkpoint after that box.',
  'hld-rate-limiting': 'Picture ten tokens for a tenant and two tokens added each second. Behind that admission budget sits a separate bound on requests that are already running.',
  'hld-idempotency': 'Put the key, payload fingerprint and response beside the business record in the same commit. A second request follows the key back to that commit instead of creating a new booking.',
  'hld-saga': 'Draw the hold, authorization and confirmation as three durable steps. Recovery starts at the last known step and follows a documented branch for unknown or irreversible outcomes.',
  'hld-microservices': 'Draw a boundary around each fact and its owner. Outside callers can send commands or read a projection. Cross-boundary actions need an explicit failure and recovery contract.',
  'hld-gateway': 'Draw a narrow ingress layer, a client-specific composition layer and an ownership layer. Only required calls should sit on the critical path of booking confirmation.',
  'hld-discovery': 'Keep a stable service name above a changing list of healthy addresses. A pooled socket can still point to an address from an older list after the registry has converged.',
  'hld-observability': 'Put a trace across three components and align its slow database span with pool saturation. Use the user-visible failure rate to decide whether the time spent is worth paging for.',
  'hld-url-shortener': 'Put the unique code lookup next to the API and draw a much thicker redirect arrow toward its cache. An edit or disable still crosses the ownership and freshness boundary.',
  'hld-bookmyshow': 'Draw a read-optimized catalogue beside a write-serialized show inventory. Keep each show’s seat IDs in its own group and publish the ticket only after the group hold and booking are settled.',
  'hld-whatsapp': 'Picture a durable log inside each conversation and one cursor per device. Online sockets move bytes quickly, while a missing sequence can be repaired from that log.',
  'hld-news-feed': 'Draw many write arrows for a normal author and just one write arrow for a celebrity. A read merges both inputs, then passes them through current visibility and ranking.',
  'hld-payment': 'Draw the provider operation and the local journal as two records linked by one identity. Reconciliation reconnects the evidence when a timeout leaves either side uncertain.',
  'hld-notification': 'A durable intent fans out to independent channel queues. Put fresh preference checks and a quota gate before each provider, with callbacks updating a separate delivery record.',
  'hld-distributed-cache': 'Draw several primaries over a ring and one viral key sitting on a single owner. A generation marker guards refills and a bounded origin path absorbs failures.',
  'hld-autocomplete': 'Every new prefix takes a slightly different retrieval path, but the client keeps only the latest request generation. Hot short prefixes use precomputed bounded candidate lists.',
  'hld-file-storage': 'Draw a multipart upload that finishes in object storage while the file list stays empty. The metadata commit is the moment the checked object version becomes visible.',
  'hld-rate-limiter-case': 'Draw a counter authority with a few finite token allocations at the edges. During a partition, each allocation has an expiry and an upper bound on remaining admissions.',
  'hld-ride-sharing': 'Draw fast-moving GPS markers over regional cells and a separate durable assignment record. Several riders can see one driver dot, while only one valid reservation can become an assignment.'
};

export function hldPage(id, { title, why, sections, steps, diagram, questions, mistakes, failures, tradeoffs, revision, docs, code, videos }) {
  const sequence = { kind: 'sequence', title, steps };
  return {
    id, why, sections,
    visual: visuals[id],
    diagram: diagram || sequence,
    ...(diagram && { sequence }),
    ...(code && { code }),
    mistakes, failures,
    tradeoffs: tradeoffs.map(([choice, use, avoid, alternative]) => ({ choice, use, avoid, alternative })),
    questions: questions.map(([q, short, senior, red, ...followups], i) => ({
      level: levels[i], q, short, senior, red,
      followups: followups.map(([q, a]) => ({ q, a }))
    })),
    revision, docs,
    prompt: [
      'Teach me ' + title + ' for a senior Java backend interview. Start with the requirement and walk through the request and data path.',
      'Use the following example and diagram steps to lead a 45-minute interview or a guided concept exercise: ' + steps.join(' → ') + '.',
      'Ask me to state assumptions, name the authoritative state and trace one failure. Let me answer before giving feedback.',
      'Explain a viable alternative and the signal that would make us change designs. Use Java 21 for any small runnable model.'
    ].join('\n'),
    ...(videos?.length && { videos })
  };
}

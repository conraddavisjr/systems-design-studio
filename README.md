# Systems Design Studio

An interactive architecture storyboard for backend systems-design interviews.

Open `index.html` directly in a browser. It is local-first and dependency-free.

The first complete scenario is **Build Amazon: Checkout and order placement**. It walks from the ambiguous interview prompt through scope clarification, requirements and SLOs, capacity, latency, data flow, partitioned storage, failure recovery, operations, and the end-user confirmation.

Included:

- Left-to-right SVG architecture whiteboard with pan, zoom, fit, and stage navigation.
- Scenario selector with Amazon available and Netflix, Facebook Stream, and Slack locked previews.
- Inline interviewer/candidate framing and scope-narrowing dialogue.
- Architecture nodes for gateways, load balancers, services, queues, clusters, shards, replicas, and consumers.
- Build mode with component placement tracking.
- Deterministic design-review checklist with local progress persistence.

Files are split by responsibility: `data/scenarios.js` owns curriculum content, `diagram.js` renders the whiteboard, `builder.js` owns build-mode checks, `review.js` owns scoring, and `storage.js` owns local state.

The prototype is separate from `agent-knowledge-map-fable` so the existing agent curriculum remains untouched.

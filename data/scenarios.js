const SCENARIOS=[
 {id:'amazon-checkout',label:'Amazon · Checkout + order placement',title:'Build Amazon: Checkout and order placement',subtitle:'Narrow the prompt, protect correctness, then move the order to the customer.',status:'available',stages:[
  {short:'Frame',title:'Frame the problem',eyebrow:'01 · Candidate move',kind:'frame',nodes:[
   {id:'prompt',x:70,y:155,w:260,h:110,title:'“Build Amazon.”',copy:'Interviewer prompt',type:'prompt'},
   {id:'interviewer',x:70,y:355,w:260,h:130,title:'Interviewer',copy:'“Design the full customer experience.”',type:'person'},
   {id:'candidate',x:400,y:255,w:320,h:175,title:'Candidate clarification',copy:'“Amazon is too broad. I’ll focus on checkout and order placement for signed-in customers—from cart submission through payment authorization and durable order confirmation.”',type:'person'},
   {id:'scope',x:830,y:255,w:320,h:175,title:'Narrowed scope',copy:'Checkout → payment → durable order → async fulfillment',type:'target'}],edges:[['prompt','interviewer'],['interviewer','candidate'],['candidate','scope']],bullets:['Functional: submit cart, reserve inventory, authorize payment, create order','Correctness: no double charge, no duplicate order, durable confirmation','Out of scope: product search, recommendations, warehouse optimization'],trade:'A strong candidate narrows the problem without losing the user journey.'},
  {short:'Requirements',title:'Requirements and SLOs',eyebrow:'02 · Make the contract explicit',kind:'requirements',nodes:[
   {id:'functional',x:90,y:170,w:280,h:170,title:'Functional requirements',copy:'Cart submission · inventory reservation · payment authorization · order confirmation',type:'note'},
   {id:'slo',x:470,y:170,w:280,h:170,title:'SLOs',copy:'99.99% checkout availability · p99 ≤ 800 ms before async work · durable order within 2 s',type:'note'},
   {id:'consistency',x:850,y:170,w:300,h:170,title:'Consistency contract',copy:'Strong correctness for payment/order creation. Eventual consistency for fulfillment and notifications.',type:'note'}],edges:[['functional','slo'],['slo','consistency']],bullets:['Ask who the users are and what “success” means','Separate synchronous checkout from asynchronous fulfillment','Name the consistency guarantee users actually observe'],trade:'Every later architectural choice should trace back to one of these requirements.'},
  {short:'Capacity',title:'Capacity estimation',eyebrow:'03 · Expose the pressure',kind:'capacity',nodes:[
   {id:'assumptions',x:90,y:170,w:300,h:180,title:'Interview assumptions',copy:'10M daily sessions · 5% checkout conversion · 10× peak factor · 2 KB order event',type:'note'},
   {id:'math',x:500,y:170,w:300,h:180,title:'Back-of-the-envelope',copy:'500k orders/day ≈ 6 orders/sec average ≈ 60 orders/sec peak. Add headroom for retries and fan-out.',type:'metric'},
   {id:'pressure',x:910,y:170,w:280,h:180,title:'Pressure points',copy:'Payment latency · inventory hot items · order writes · event fan-out · tenant/region hotspots',type:'warning'}],edges:[['assumptions','math'],['math','pressure']],bullets:['State assumptions before pretending the numbers are real','Separate average rate from peak rate','Carry replication, retries, and downstream fan-out in the budget'],trade:'The goal is not perfect arithmetic; it is revealing which constraint controls the design.'},
  {short:'Latency',title:'Allocate the latency budget',eyebrow:'04 · Spend time deliberately',kind:'latency',nodes:[
   {id:'edge',x:55,y:260,w:180,h:100,title:'Edge + API',copy:'80 ms',type:'service'},
   {id:'checkout',x:300,y:260,w:190,h:100,title:'Checkout service',copy:'120 ms',type:'service'},
   {id:'inventory',x:555,y:170,w:190,h:100,title:'Inventory',copy:'180 ms',type:'service'},
   {id:'payment',x:555,y:350,w:190,h:100,title:'Payment provider',copy:'300 ms',type:'service'},
   {id:'order',x:820,y:260,w:190,h:100,title:'Order write',copy:'100 ms',type:'database'},
   {id:'budget',x:1090,y:260,w:210,h:100,title:'Total p99',copy:'≤ 800 ms',type:'metric'}],edges:[['edge','checkout'],['checkout','inventory'],['checkout','payment'],['inventory','order'],['payment','order'],['order','budget']],bullets:['Parallelize inventory and payment where the business contract allows','Do not hide a slow dependency behind unlimited retries','Move fulfillment, email, and analytics off the synchronous path'],trade:'Latency budgets make the architecture explainable under interviewer pressure.'},
  {short:'Data flow',title:'Move the data',eyebrow:'05 · Make the request path visible',kind:'flow',nodes:[
   {id:'customer',x:45,y:260,w:180,h:100,title:'Customer',copy:'Submit cart',type:'user'},
   {id:'gateway',x:290,y:260,w:190,h:100,title:'API gateway',copy:'Auth · rate limit',type:'service'},
   {id:'lb',x:545,y:260,w:190,h:100,title:'Load balancer',copy:'Healthy checkout fleet',type:'service'},
   {id:'cs',x:800,y:260,w:190,h:100,title:'Checkout service',copy:'Orchestrates the write',type:'service'},
   {id:'deps',x:1055,y:155,w:210,h:100,title:'Inventory + payment',copy:'Parallel dependencies',type:'service'},
   {id:'orderdb',x:1055,y:390,w:210,h:100,title:'Order database',copy:'Durable order record',type:'database'}],edges:[['customer','gateway'],['gateway','lb'],['lb','cs'],['cs','deps'],['cs','orderdb']],bullets:['Use idempotency at the checkout boundary','Keep payment and inventory failures visible to the caller','Only return confirmation after the order is durable'],trade:'The request path should tell the interviewer where correctness lives.'},
  {short:'Store + scale',title:'Partition, replicate, and queue',eyebrow:'06 · Make growth and failure concrete',kind:'storage',nodes:[
   {id:'cluster',x:70,y:250,w:290,h:210,title:'Order database cluster',copy:'Primary + replicas · transactional order state',type:'cluster'},
   {id:'shard1',x:450,y:200,w:220,h:100,title:'Shard A',copy:'hash(order_id) · replicas',type:'shard'},
   {id:'shard2',x:450,y:340,w:220,h:100,title:'Shard B',copy:'hash(order_id) · replicas',type:'shard'},
   {id:'shard3',x:450,y:480,w:220,h:100,title:'Shard C',copy:'hash(order_id) · replicas',type:'shard'},
   {id:'events',x:825,y:250,w:280,h:150,title:'Order event bus',copy:'Partition by order_id · at-least-once delivery',type:'queue'},
   {id:'consumers',x:825,y:470,w:280,h:150,title:'Consumer groups',copy:'Fulfillment · notifications · analytics',type:'service'}],edges:[['cluster','shard1'],['cluster','shard2'],['cluster','shard3'],['cluster','events'],['events','consumers']],clusters:[{x:420,y:160,w:290,h:450,label:'Partitioned storage'}],bullets:['Partition orders by stable order_id; avoid a hot key such as product_id','Replicate the transactional store across failure domains','Use an event bus for work that does not belong in checkout'],trade:'The partition key is a scaling decision and a future migration problem—not a database footnote.'},
  {short:'Failures',title:'Model failures and recovery',eyebrow:'07 · Assume the network lies',kind:'failure',nodes:[
   {id:'retry',x:70,y:190,w:270,h:170,title:'Retry safely',copy:'Timeout + exponential backoff + idempotency key',type:'warning'},
   {id:'paymentfail',x:450,y:190,w:270,h:170,title:'Payment failure',copy:'Do not create a paid order. Return a retryable status.',type:'warning'},
   {id:'inventoryfail',x:830,y:190,w:270,h:170,title:'Inventory failure',copy:'Hold or compensate; never claim confirmed availability.',type:'warning'},
   {id:'recovery',x:450,y:430,w:650,h:120,title:'Recovery path',copy:'Outbox/event replay · dead-letter queue · reconciliation job · restore-tested backups',type:'target'}],edges:[['retry','paymentfail'],['retry','inventoryfail'],['paymentfail','recovery'],['inventoryfail','recovery']],bullets:['A lost response can follow a successful write','At-least-once delivery means consumers must tolerate duplicates','Recovery time and recovery point are requirements, not afterthoughts'],trade:'Failure handling is where “works in the happy path” becomes a production design.'},
  {short:'Operate',title:'Operate the system',eyebrow:'08 · Finish with the team that owns it',kind:'operate',nodes:[
   {id:'signals',x:70,y:190,w:280,h:170,title:'Observability',copy:'Latency · traffic · errors · saturation · correlation IDs',type:'service'},
   {id:'deploy',x:460,y:190,w:280,h:170,title:'Safe delivery',copy:'Canary deploys · compatible migrations · rollback',type:'service'},
   {id:'dr',x:850,y:190,w:280,h:170,title:'Disaster recovery',copy:'Multi-zone replicas · tested restore · regional failover',type:'database'},
   {id:'user',x:460,y:440,w:280,h:120,title:'End-user experience',copy:'“Order confirmed” only after durable state; fulfillment continues asynchronously.',type:'user'}],edges:[['signals','deploy'],['deploy','dr'],['dr','user']],bullets:['Define the signals that prove the SLO is healthy','Make schema changes backward compatible','Close the loop at the user: what does the customer see during failure?'],trade:'The architecture is finished when the operating model and the user-visible behavior are finished.'}
 ],rubric:['scope','requirements','capacity','latency','data','failure','operations']},
 {id:'netflix',label:'Netflix · Video delivery',title:'Build Netflix: Video delivery',subtitle:'Locked preview · CDN, encoding, manifests, and global read scale',status:'locked',stages:[],rubric:[]},
 {id:'facebook-stream',label:'Facebook Stream · Feed generation',title:'Build Facebook: Feed generation',subtitle:'Locked preview · fan-out, ranking, caching, and freshness',status:'locked',stages:[],rubric:[]},
 {id:'slack',label:'Slack · Messaging and presence',title:'Build Slack: Messaging and presence',subtitle:'Locked preview · ordering, delivery, presence, and replay',status:'locked',stages:[],rubric:[]}
];

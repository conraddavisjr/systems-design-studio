let svg, zoom = 1, pan = { x: 0, y: 0 }, drag = null;
const STAGE_WIDTH = 920;
const STAGE_GAP = 32;
const NODE_X_SCALE = 0.68;

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function illustration(node) {
  const title = node.title.toLowerCase();
  const common = 'fill="none" stroke="#16796f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const soft = '#dcefeb';
  const blue = '#e3ebf8';
  const orange = '#f8e5d5';
  let drawing;

  if (node.type === 'user') drawing = `<circle cx="32" cy="17" r="8" fill="${soft}" ${common}/><path d="M16 47c2-11 9-17 16-17s14 6 16 17" fill="${soft}" ${common}/><path d="M46 35h13l4 5-4 5H46z" fill="#fffdf8" ${common}/>`;
  else if (node.type === 'person') drawing = `<circle cx="32" cy="15" r="8" fill="${soft}" ${common}/><path d="M19 47c1-11 6-18 13-18s12 7 13 18" fill="${soft}" ${common}/><path d="M49 12h14v12H52l-4 4z" fill="#fffdf8" ${common}/>`;
  else if (title.includes('load balancer')) drawing = `<path d="M7 14h14M7 27h14M7 40h14M21 14h8M21 27h8M21 40h8" ${common}/><rect x="29" y="9" width="16" height="36" rx="3" fill="${soft}" ${common}/><path d="M45 16h10M45 27h10M45 38h10M55 16v22M55 16l7-5M55 27l7 0M55 38l7 5" ${common}/><circle cx="64" cy="11" r="3" fill="${soft}" ${common}/><circle cx="64" cy="27" r="3" fill="${soft}" ${common}/><circle cx="64" cy="43" r="3" fill="${soft}" ${common}/>`;
  else if (title.includes('gateway') || title.includes('edge + api')) drawing = `<path d="M9 44V20l23-12 23 12v24" fill="${soft}" ${common}/><path d="M20 44V29h24v15M27 20h10M32 29v15" ${common}/><path d="M55 15l10 0M60 10l5 5-5 5" ${common}/>`;
  else if (node.type === 'database' || node.type === 'cluster') drawing = `<ellipse cx="35" cy="12" rx="22" ry="7" fill="${blue}" ${common}/><path d="M13 12v26c0 4 10 7 22 7s22-3 22-7V12" fill="${blue}" ${common}/><path d="M13 25c0 4 10 7 22 7s22-3 22-7" ${common}/><path d="M13 37c0 4 10 7 22 7s22-3 22-7" ${common}/>`;
  else if (node.type === 'shard') drawing = `<path d="M34 7 55 27 34 48 13 27z" fill="${blue}" ${common}/><path d="M34 7v41M13 27h42" ${common}/><path d="M25 16l9 11 9-11M25 38l9-11 9 11" ${common}/>`;
  else if (node.type === 'queue') drawing = `<rect x="8" y="13" width="17" height="30" rx="3" fill="${soft}" ${common}/><rect x="29" y="13" width="17" height="30" rx="3" fill="${soft}" ${common}/><rect x="50" y="13" width="17" height="30" rx="3" fill="${soft}" ${common}/><path d="M14 21h5M14 28h5M35 21h5M35 28h5M56 21h5M56 28h5" ${common}/><path d="M25 28h4M46 28h4" ${common}/>`;
  else if (node.type === 'metric') drawing = `<path d="M8 45V10M8 45h60" ${common}/><path d="m15 37 13-12 11 6 19-17" ${common}/><circle cx="28" cy="25" r="2" fill="${soft}" ${common}/><circle cx="39" cy="31" r="2" fill="${soft}" ${common}/><circle cx="58" cy="14" r="2" fill="${soft}" ${common}/>`;
  else if (node.type === 'warning') drawing = `<path d="M36 8 65 48H7z" fill="${orange}" ${common}/><path d="M36 21v13M36 41v1" ${common}/>`;
  else if (node.type === 'prompt') drawing = `<path d="M10 12h52v27H29L17 49V39h-7z" fill="${soft}" ${common}/><path d="M24 23c0-4 3-6 6-6s6 2 6 6c0 5-6 5-6 10M30 36v1" ${common}/>`;
  else if (node.type === 'target') drawing = `<circle cx="35" cy="28" r="20" fill="${soft}" ${common}/><circle cx="35" cy="28" r="12" ${common}/><circle cx="35" cy="28" r="4" fill="#16796f"/><path d="m51 12 14-5-5 14" ${common}/><path d="m60 12-14 14" ${common}/>`;
  else if (node.type === 'note') drawing = `<path d="M15 8h34l12 12v29H15z" fill="${soft}" ${common}/><path d="M49 8v12h12M25 25h25M25 32h25M25 39h16" ${common}/><path d="m19 25 2 2 4-5M19 32l2 2 4-5" ${common}/>`;
  else if (title.includes('payment')) drawing = `<rect x="9" y="13" width="52" height="32" rx="5" fill="${soft}" ${common}/><path d="M9 23h52M19 35h13" ${common}/><circle cx="51" cy="35" r="3" fill="#16796f"/>`;
  else drawing = `<rect x="10" y="10" width="52" height="36" rx="5" fill="${soft}" ${common}/><path d="M10 21h52M20 16h1M27 16h1M20 30h14M20 37h26" ${common}/><circle cx="52" cy="35" r="3" fill="#16796f"/>`;

  return `<g class="node-illustration">${drawing}</g>`;
}

function splitLines(text, maxChars) {
  const lines = [];
  let line = "";
  String(text).split(" ").forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else line = next;
  });
  if (line) lines.push(line);
  return lines;
}

function renderLines(lines, x, y, cls, lineHeight) {
  return lines.map((line, index) => `<text class="${cls}" x="${x}" y="${y + index * lineHeight}">${esc(line)}</text>`).join("");
}

function splitCopyLines(copy, maxChars) {
  const entries = String(copy).split(' · ').map((item) => item.trim()).filter(Boolean);
  const hasBullets = entries.length > 1;
  return entries.flatMap((entry) => splitLines(entry, hasBullets ? Math.max(12, maxChars - 2) : maxChars).map((line, index) => ({ line, bullet: hasBullets && index === 0, indent: hasBullets })));
}

function renderCopyLines(lines, x, y) {
  return lines.map(({ line, bullet, indent }, index) => `${bullet ? `<text class="node-bullet" x="${x}" y="${y + index * 15}">•</text>` : ''}<text class="node-copy" x="${x + (indent ? 11 : 0)}" y="${y + index * 15}">${esc(line)}</text>`).join('');
}

function measureNode(node, offsetX) {
  let width = Math.max(120, Math.min(220, Math.round(node.w * 0.65)));
  let titleLines;
  let copyLines;
  let height;

  do {
    titleLines = splitLines(node.title, Math.max(13, Math.floor((width - 36) / 7.2)));
    copyLines = splitCopyLines(node.copy, Math.max(16, Math.floor((width - 36) / 6.3)));
    height = Math.max(142, 104 + titleLines.length * 16 + copyLines.length * 15);
    if (height > 220 && width < 300) width += 20;
    else break;
  } while (true);

  return {
    ...node,
    x: offsetX + node.x * NODE_X_SCALE,
    y: node.y * 0.84,
    w: width,
    h: Math.min(240, height),
    titleLines,
    copyLines,
  };
}

function stageOffset(index) {
  return index * (STAGE_WIDTH + STAGE_GAP);
}

function renderScenario(scenario, activeStage, mode) {
  svg = document.getElementById("diagram");
  const parts = [
    '<defs><marker id="arrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 z" fill="#75847c"/></marker></defs>',
    `<rect x="0" y="0" width="${scenario.stages.length * (STAGE_WIDTH + STAGE_GAP)}" height="930" fill="transparent"/>`,
  ];

  scenario.stages.forEach((stage, index) => {
    const offsetX = stageOffset(index);
    const boxes = Object.fromEntries(stage.nodes.map((node) => [node.id, measureNode(node, offsetX)]));
    const focused = index === activeStage;

    parts.push(`<g class="stage-frame ${focused ? "focused" : ""}" data-stage-frame="${index}"><rect x="${offsetX + 22}" y="20" width="${STAGE_WIDTH - 22}" height="850" rx="24" fill="${focused ? "#ffffffaa" : "#faf9f488"}" stroke="${focused ? "#16796f" : "#d7ddd5"}" stroke-width="${focused ? "2.5" : "1"}"/><text x="${offsetX + 55}" y="55" class="diagram-label">${String(index + 1).padStart(2, "0")} · ${esc(stage.eyebrow.replace(/^\d+\s·\s*/, ""))}</text><text x="${offsetX + 55}" y="92" class="diagram-title">${esc(stage.title)}</text>`);

    (stage.clusters || []).forEach((cluster) => {
      parts.push(`<rect class="cluster" x="${offsetX + cluster.x * NODE_X_SCALE}" y="${cluster.y * 0.84}" width="${cluster.w * 0.74}" height="${cluster.h * 0.84}" rx="18"/><text class="diagram-label" x="${offsetX + cluster.x * NODE_X_SCALE + 16}" y="${cluster.y * 0.84 + 25}">${esc(cluster.label)}</text>`);
    });

    (stage.edges || []).forEach(([from, to]) => {
      const source = boxes[from];
      const destination = boxes[to];
      if (!source || !destination) return;
      if (destination.y > source.y + source.h * 0.6) {
        const x1 = source.x + source.w / 2;
        const y1 = source.y + source.h;
        const x2 = destination.x + destination.w / 2;
        const y2 = destination.y;
        parts.push(`<path class="edge" d="M${x1} ${y1} C${x1} ${y1 + 46},${x2} ${y2 - 46},${x2} ${y2}"/>`);
      } else {
        const x1 = source.x + source.w;
        const y1 = source.y + source.h / 2;
        const x2 = destination.x;
        const y2 = destination.y + destination.h / 2;
        parts.push(`<path class="edge" d="M${x1} ${y1} C${x1 + 44} ${y1},${x2 - 44} ${y2},${x2} ${y2}"/>`);
      }
    });

    Object.values(boxes).forEach((box) => {
      const progress = getProgress(scenario.id, index);
      const inBuildMode = mode === "build" && focused;
      const placed = (progress.placed || []).includes(box.id);
      const classes = inBuildMode ? `build-slot ${placed ? "good" : ""}` : "";
      const titleY = 79;
      const copyY = titleY + box.titleLines.length * 16 + 5;
      parts.push(`<g class="node-card ${classes}" data-node="${box.id}" data-stage="${index}" transform="translate(${box.x},${box.y})"><rect width="${box.w}" height="${box.h}" rx="13"/>${illustration(box)}<text class="node-mini" x="86" y="24">${esc(box.type)}</text>${renderLines(box.titleLines, 18, titleY, "node-head", 16)}${renderCopyLines(box.copyLines, 18, copyY)}</g>`);
    });

    const calloutWidth = STAGE_WIDTH - 110;
    const calloutLines = splitLines(stage.trade, Math.floor((calloutWidth - 40) / 6.3));
    parts.push(`<g class="callout" transform="translate(${offsetX + 55},650)"><rect width="${calloutWidth}" height="112" rx="14"/><text class="diagram-label" x="20" y="25">INTERVIEW CHECKPOINT</text>${renderLines(calloutLines, 20, 53, "callout-copy", 17)}</g></g>`);
  });

  for (let index = 0; index < scenario.stages.length - 1; index += 1) {
    const x = stageOffset(index) + STAGE_WIDTH - 10;
    parts.push(`<path class="edge" d="M${x} 895 C${x + 18} 895,${x + 18} 895,${x + STAGE_GAP + 25} 895"/><text class="diagram-label" x="${x + 4}" y="885">next →</text>`);
  }

  if (mode === "build") parts.push('<text x="55" y="915" class="diagram-label">BUILD MODE · SELECT COMPONENTS IN THE ACTIVE STAGE</text>');
  svg.innerHTML = parts.join("");
  applyZoom();
}

function applyZoom() {
  svg.style.transform = `translate(${pan.x}px,${pan.y}px) scale(${zoom})`;
  document.getElementById("zoomValue").textContent = `${Math.round(zoom * 100)}%`;
}

function zoomDiagram(amount, point) {
  const rect = canvas.getBoundingClientRect();
  const x = point ? point.clientX - rect.left : canvas.clientWidth / 2;
  const y = point ? point.clientY - rect.top : canvas.clientHeight / 2;
  const diagramX = (x + canvas.scrollLeft - pan.x) / zoom;
  const diagramY = (y + canvas.scrollTop - pan.y) / zoom;
  zoom = Math.max(0.32, Math.min(1.5, zoom * amount));
  pan = { x: x + canvas.scrollLeft - diagramX * zoom, y: y + canvas.scrollTop - diagramY * zoom };
  applyZoom();
}

function fitDiagram() {
  const scenario = currentScenario();
  zoom = Math.min(0.95, Math.max(0.32, (canvas.clientWidth - 30) / (scenario.stages.length * (STAGE_WIDTH + STAGE_GAP))));
  pan = { x: 15, y: 0 };
  applyZoom();
}

function focusStage(index) {
  canvas.scrollLeft = 0;
  canvas.scrollTop = 0;
  const stageHeight = 850;
  zoom = Math.max(0.32, Math.min(1.15, Math.min((canvas.clientWidth - 72) / STAGE_WIDTH, (canvas.clientHeight - 54) / stageHeight)));
  pan = {
    x: canvas.clientWidth / 2 - (stageOffset(index) + STAGE_WIDTH / 2) * zoom,
    y: canvas.clientHeight / 2 - (20 + stageHeight / 2) * zoom,
  };
  applyZoom();
}

const canvas = document.getElementById("canvas");
canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  const node = event.target.closest?.(".node-card");
  drag = { x: event.clientX - pan.x, y: event.clientY - pan.y, startX: event.clientX, startY: event.clientY, moved: false, nodeId: node?.dataset.node, stageIndex: node ? Number(node.dataset.stage) : null };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (!drag) return;
  event.preventDefault();
  if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) drag.moved = true;
  if (!drag.moved) return;
  pan = { x: event.clientX - drag.x, y: event.clientY - drag.y };
  applyZoom();
});
canvas.addEventListener("pointerup", () => {
  if (!drag) return;
  const intent = drag;
  drag = null;
  if (!intent.moved && intent.nodeId) {
    const scenario = currentScenario();
    openNode(scenario.stages[intent.stageIndex], intent.nodeId, state.mode, intent.stageIndex);
  }
});
canvas.addEventListener("pointercancel", () => { drag = null; });
canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  zoomDiagram(Math.exp(-Math.max(-70, Math.min(70, event.deltaY)) * 0.0018), event);
}, { passive: false });

function openNode(stage, id, mode, stageIndex) {
  const node = stage.nodes.find((item) => item.id === id);
  if (!node) return;
  const scenario = currentScenario();
  const progress = getProgress(scenario.id, stageIndex);
  document.getElementById("drawerBody").innerHTML = `<span class="eyebrow">${esc(node.type)} · stage ${stageIndex + 1}</span><h2>${esc(node.title)}</h2><p>${esc(node.copy)}</p>${mode === "build" && stageIndex === state.stage ? `<button class="button primary" id="placeButton">${(progress.placed || []).includes(id) ? "Placed ✓" : "Place this component"}</button>` : ""}<h3>Why it matters</h3><p>${esc(stage.trade)}</p><h3>Ask yourself</h3><div class="trade">What requirement, failure mode, or user-visible behavior justifies this node?</div>`;
  document.getElementById("drawer").classList.add("open");
  if (mode === "build" && stageIndex === state.stage) document.getElementById("placeButton").onclick = () => {
    const placed = new Set(progress.placed || []);
    placed.add(id);
    setProgress(scenario.id, stageIndex, { ...progress, placed: [...placed] });
    render();
    openNode(stage, id, mode, stageIndex);
  };
}

function closeDrawer() {
  document.getElementById("drawer").classList.remove("open");
}

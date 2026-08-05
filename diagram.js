let svg, zoom = 1, pan = { x: 0, y: 0 }, drag = null;
const STAGE_WIDTH = 920;
const STAGE_GAP = 32;
const NODE_X_SCALE = 0.68;

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function icon(type, x, y) {
  const symbol = { user: "●", person: "◉", database: "▦", cluster: "▦", shard: "▤", queue: "≋", warning: "!", prompt: "“", target: "✓", metric: "∿", service: "◆", note: "•" }[type] || "◆";
  const fill = type === "warning" ? "#f8e5d5" : ["database", "cluster", "shard"].includes(type) ? "#e3ebf8" : "#dcefeb";
  return `<circle cx="${x + 22}" cy="${y + 22}" r="15" fill="${fill}"/><text x="${x + 22}" y="${y + 28}" text-anchor="middle" font-size="16" font-weight="700" fill="#16796f">${symbol}</text>`;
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

function measureNode(node, offsetX) {
  let width = Math.max(120, Math.min(220, Math.round(node.w * 0.65)));
  let titleLines;
  let copyLines;
  let height;

  do {
    titleLines = splitLines(node.title, Math.max(13, Math.floor((width - 36) / 7.2)));
    copyLines = splitLines(node.copy, Math.max(16, Math.floor((width - 36) / 6.3)));
    height = Math.max(82, 60 + titleLines.length * 16 + copyLines.length * 16);
    if (height > 180 && width < 300) width += 20;
    else break;
  } while (true);

  return {
    ...node,
    x: offsetX + node.x * NODE_X_SCALE,
    y: node.y * 0.84,
    w: width,
    h: Math.min(180, height),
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
      const titleY = 57;
      const copyY = titleY + box.titleLines.length * 16 + 5;
      parts.push(`<g class="node-card ${classes}" data-node="${box.id}" data-stage="${index}" transform="translate(${box.x},${box.y})"><rect width="${box.w}" height="${box.h}" rx="13"/>${icon(box.type, 0, 0)}<text class="node-mini" x="48" y="18">${esc(box.type)}</text>${renderLines(box.titleLines, 18, titleY, "node-head", 16)}${renderLines(box.copyLines, 18, copyY, "node-copy", 16)}</g>`);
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

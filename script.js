let nodeIdCounter = 0;

class TrieNode {
    constructor(char) {
        this.char = char;
        this.children = {};
        this.end = false;
        this.id = nodeIdCounter++;
    }
}

class Trie {
    constructor() {
        this.root = new TrieNode("");
    }

    insert(word) {
        let node = this.root;
        for (let c of word) {
            if (!node.children[c]) {
                node.children[c] = new TrieNode(c);
            }
            node = node.children[c];
        }
        node.end = true;
    }

    find(word) {
        let node = this.root;
        let path = [node];
        for (let c of word) {
            if (!node.children[c]) return { found: false, path };
            node = node.children[c];
            path.push(node);
        }
        return { found: node.end, path };
    }

    delete(word) {
        const remove = (node, word, depth) => {
            if (depth === word.length) {
                if (!node.end) return false;
                node.end = false;
                return Object.keys(node.children).length === 0;
            }
            let ch = word[depth];
            if (node.children[ch] && remove(node.children[ch], word, depth + 1)) {
                delete node.children[ch];
                return Object.keys(node.children).length === 0 && !node.end;
            }
            return false;
        };
        remove(this.root, word, 0);
    }

    print() {
        let res = [];
        function dfs(node, str) {
            if (node.end) res.push(str);
            for (let c in node.children) dfs(node.children[c], str + c);
        }
        dfs(this.root, "");
        return res;
    }

    clear() {
        nodeIdCounter = 0;
        this.root = new TrieNode("");
    }
}

// ─── Code definitions for the panel ───────────────────────────────────────────
const CODE = {
    insert: [
        { code: `function insert(word) {`,                          info: `Start insert for "<w>"` },
        { code: `  let node = root;`,                               info: `Begin at the root node` },
        { code: `  for (let char of word) {`,                       info: `Loop through each character of "<w>"` },
        { code: `    if (!node.children[char]) {`,                  info: `Check if child "<c>" exists` },
        { code: `      node.children[char] = new TrieNode(char);`,  info: `Create new node for "<c>"` },
        { code: `    }`,                                             info: `` },
        { code: `    node = node.children[char];`,                  info: `Move down to child "<c>"` },
        { code: `  }`,                                               info: `` },
        { code: `  node.end = true;`,                               info: `Mark end of word "<w>"` },
        { code: `}`,                                                 info: `Insert complete` },
    ],
    search: [
        { code: `function search(word) {`,                          info: `Start search for "<w>"` },
        { code: `  let node = root;`,                               info: `Begin at the root node` },
        { code: `  for (let char of word) {`,                       info: `Loop through each character of "<w>"` },
        { code: `    if (!node.children[char]) {`,                  info: `Check if child "<c>" exists` },
        { code: `      return false; // not found`,                 info: `"<c>" missing — word not in trie` },
        { code: `    }`,                                             info: `` },
        { code: `    node = node.children[char];`,                  info: `Move down to child "<c>"` },
        { code: `  }`,                                               info: `` },
        { code: `  return node.end; // true if word exists`,        info: `Return whether this is a complete word` },
        { code: `}`,                                                 info: `` },
    ],
    delete: [
        { code: `function delete(word) {`,                          info: `Start delete for "<w>"` },
        { code: `  function remove(node, depth) {`,                 info: `Recursive helper` },
        { code: `    if (depth === word.length) {`,                 info: `Reached end of "<w>"` },
        { code: `      if (!node.end) return false;`,               info: `Word doesn't exist — nothing to delete` },
        { code: `      node.end = false;`,                          info: `Unmark end of word "<w>"` },
        { code: `      return children.length === 0;`,              info: `Safe to delete if no children` },
        { code: `    }`,                                             info: `` },
        { code: `    let ch = word[depth];`,                        info: `Current char is "<c>"` },
        { code: `    if (remove(node.children[ch], depth+1)) {`,    info: `Recurse into child "<c>"` },
        { code: `      delete node.children[ch];`,                  info: `Remove child node "<c>"` },
        { code: `    }`,                                             info: `` },
        { code: `  }`,                                               info: `` },
        { code: `  remove(root, 0);`,                               info: `Kick off recursion from root` },
        { code: `}`,                                                 info: `Delete complete` },
    ]
};

let currentTab = 'insert';

function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.code-tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.code-tab').forEach(b => {
        if (b.textContent.toLowerCase() === tab) b.classList.add('active');
    });
    renderCode(tab, -1, []);
    document.getElementById('stepInfo').innerHTML = 'Run an operation to see step-by-step execution.';
    // reset stepper state on manual tab switch
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    stepList = []; stepIndex = -1;
    const btn = document.getElementById('btnPlay');
    btn.textContent = '▶ Play';
    btn.classList.remove('playing');
    updateStepButtons();
}

function renderCode(tab, activeLine, doneLines, word = '', char = '') {
    const lines = CODE[tab];
    const pre = document.getElementById('codeDisplay');
    pre.innerHTML = lines.map((l, i) => {
        let cls = 'code-line';
        if (i === activeLine) cls += ' active-line';
        else if (doneLines.includes(i)) cls += ' done-line';
        return `<span class="${cls}">${escHtml(l.code)}</span>`;
    }).join('');
}

function escHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function fillInfo(template, word, char) {
    return template.replace(/<w>/g, `<span class="highlight-word">${word}</span>`)
                   .replace(/<c>/g, `<span class="highlight-word">${char}</span>`);
}

// ─── Step engine (manual Prev / Play / Next) ──────────────────────────────────
let stepList = [];       // all steps for current operation
let stepIndex = -1;      // current position (-1 = not started)
let stepDoneLines = [];  // lines already passed
let playTimer = null;    // interval handle when playing
let stepOnDone = null;   // callback after last step

function stepApply(i) {
    if (i < 0 || i >= stepList.length) return;
    const s = stepList[i];

    // rebuild doneLines = all lines before current step
    stepDoneLines = stepList.slice(0, i).map(x => x.line);

    renderCode(s.tab, s.line, stepDoneLines);
    if (s.info) {
        const counter = `<span style="float:right;opacity:.5">${i + 1} / ${stepList.length}</span>`;
        document.getElementById('stepInfo').innerHTML =
            fillInfo(s.info, s.word || '', s.char || '') + counter;
    }

    // If last step, fire onDone
    if (i === stepList.length - 1 && stepOnDone) {
        stepOnDone();
        stepOnDone = null;
    }

    updateStepButtons();
}

function updateStepButtons() {
    const atStart = stepIndex <= 0;
    const atEnd   = stepIndex >= stepList.length - 1;
    document.getElementById('btnPrev').disabled = atStart || stepList.length === 0;
    document.getElementById('btnNext').disabled = atEnd   || stepList.length === 0;
}

function stepNext() {
    if (stepIndex < stepList.length - 1) {
        stepIndex++;
        stepApply(stepIndex);
    }
}

function stepPrev() {
    if (stepIndex > 0) {
        stepIndex--;
        stepApply(stepIndex);
    }
}

function stepPlayPause() {
    const btn = document.getElementById('btnPlay');
    if (playTimer) {
        // Pause
        clearInterval(playTimer);
        playTimer = null;
        btn.textContent = '▶ Play';
        btn.classList.remove('playing');
    } else {
        // Play — if already at end, restart
        if (stepIndex >= stepList.length - 1) stepIndex = -1;
        btn.textContent = '⏸ Pause';
        btn.classList.add('playing');
        playTimer = setInterval(() => {
            if (stepIndex < stepList.length - 1) {
                stepNext();
            } else {
                clearInterval(playTimer);
                playTimer = null;
                btn.textContent = '▶ Play';
                btn.classList.remove('playing');
            }
        }, 520);
    }
}

function loadSteps(steps, onDone) {
    // Stop any running playback
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    const btn = document.getElementById('btnPlay');
    btn.textContent = '▶ Play';
    btn.classList.remove('playing');

    stepList = steps;
    stepIndex = 0;
    stepDoneLines = [];
    stepOnDone = onDone;
    stepApply(0);
    updateStepButtons();
}

// ─── Trie + D3 setup ──────────────────────────────────────────────────────────
const trie = new Trie();
const svg = d3.select("#svg");
const svgNode = document.getElementById("svg");

const width = svgNode.clientWidth || window.innerWidth - 660;
const height = svgNode.clientHeight || window.innerHeight;

const g = svg.append("g");

const zoom = d3.zoom()
    .scaleExtent([0.3, 3])
    .on("zoom", e => g.attr("transform", e.transform));

svg.call(zoom);

const initialX = width / 2;
const initialY = 60;
svg.call(zoom.translateBy, initialX, initialY);

function handleEnter(e) {
    if (e.key === 'Enter') insertWord();
}

// ─── Operations ───────────────────────────────────────────────────────────────
function insertWord() {
    const inputEl = document.getElementById("word");
    const w = inputEl.value.trim().toLowerCase();
    if (!w) return;

    switchTab('insert');
    inputEl.value = "";
    highlightPath = [];

    const steps = [];
    steps.push({ tab:'insert', line:0, info:`Start insert for "<w>"`, word:w, char:'' });
    steps.push({ tab:'insert', line:1, info:`Begin at the root node`, word:w, char:'' });

    let node = trie.root;
    for (let ci = 0; ci < w.length; ci++) {
        const c = w[ci];
        steps.push({ tab:'insert', line:2, info:`Loop — processing char "<c>"`, word:w, char:c });
        steps.push({ tab:'insert', line:3, info:`Does child "<c>" exist?`, word:w, char:c });
        if (!node.children[c]) {
            steps.push({ tab:'insert', line:4, info:`No — creating new node for "<c>"`, word:w, char:c });
            node.children[c] = new TrieNode(c);
        }
        steps.push({ tab:'insert', line:6, info:`Move down to node "<c>"`, word:w, char:c });
        node = node.children[c];
    }
    steps.push({ tab:'insert', line:8, info:`Mark end of word "<w>"`, word:w, char:'' });
    node.end = true;
    steps.push({ tab:'insert', line:9, info:`Insert of "<w>" complete ✓`, word:w, char:'' });

    loadSteps(steps, () => {
        setStatus(`Node Added! <br><span style="color:var(--text-main);font-weight:600">"${w}"</span> successfully inserted.`);
    });
    draw();
}

function searchWord() {
    const inputEl = document.getElementById("word");
    const w = inputEl.value.trim().toLowerCase();
    if (!w) return;

    switchTab('search');
    const steps = [];

    steps.push({ tab:'search', line:0, info:`Start search for "<w>"`, word:w, char:'' });
    steps.push({ tab:'search', line:1, info:`Begin at the root node`, word:w, char:'' });

    let node = trie.root;
    const path = [node];
    let found = true;

    for (let ci = 0; ci < w.length; ci++) {
        const c = w[ci];
        steps.push({ tab:'search', line:2, info:`Loop — checking char "<c>"`, word:w, char:c });
        steps.push({ tab:'search', line:3, info:`Does child "<c>" exist?`, word:w, char:c });
        if (!node.children[c]) {
            steps.push({ tab:'search', line:4, info:`"<c>" not found — word is missing`, word:w, char:c });
            found = false;
            break;
        }
        steps.push({ tab:'search', line:6, info:`Found "<c>" — moving down`, word:w, char:c });
        node = node.children[c];
        path.push(node);
    }

    if (found) {
        steps.push({ tab:'search', line:8, info:`Checking node.end — is this a complete word?`, word:w, char:'' });
    }

    const finalFound = found && node.end;
    loadSteps(steps, () => {
        highlightPath = path;
        if (finalFound) {
            setStatus(`Search Result: <br><span style="color:var(--success);font-weight:600">"${w}"</span> exists in the Trie.`);
            document.getElementById('stepInfo').innerHTML = `<span class="success-word">"${w}"</span> found — node.end is true.`;
        } else {
            setStatus(`Search Result: <br><span style="color:var(--highlight);font-weight:600">"${w}"</span> is missing.`);
            if (found) document.getElementById('stepInfo').innerHTML = `<span class="fail-word">"${w}"</span> path exists but node.end is false.`;
        }
        draw();
    });
}

function deleteWord() {
    const inputEl = document.getElementById("word");
    const w = inputEl.value.trim().toLowerCase();
    if (!w) return;

    switchTab('delete');
    const steps = [];

    steps.push({ tab:'delete', line:0, info:`Start delete for "<w>"`, word:w, char:'' });
    steps.push({ tab:'delete', line:1, info:`Define recursive helper`, word:w, char:'' });
    steps.push({ tab:'delete', line:12, info:`Call remove(root, 0)`, word:w, char:'' });

    let node = trie.root;
    let exists = true;
    for (let ci = 0; ci < w.length; ci++) {
        const c = w[ci];
        steps.push({ tab:'delete', line:7, info:`Current char is "<c>" at depth ${ci}`, word:w, char:c });
        steps.push({ tab:'delete', line:8, info:`Recurse into child "<c>"`, word:w, char:c });
        if (!node.children[c]) { exists = false; break; }
        node = node.children[c];
    }

    if (exists) {
        steps.push({ tab:'delete', line:2, info:`Reached end of "<w>"`, word:w, char:'' });
        if (node.end) {
            steps.push({ tab:'delete', line:4, info:`Unmark end of word "<w>"`, word:w, char:'' });
            steps.push({ tab:'delete', line:5, info:`Check if node has children — prune if safe`, word:w, char:'' });
        } else {
            steps.push({ tab:'delete', line:3, info:`"<w>" doesn't exist — nothing to delete`, word:w, char:'' });
        }
    }
    steps.push({ tab:'delete', line:13, info:`Delete of "<w>" complete ✓`, word:w, char:'' });

    trie.delete(w);

    loadSteps(steps, () => {
        setStatus(`Node Deleted: <span style="color:var(--text-main)">"${w}"</span> removed.`);
        highlightPath = [];
        draw();
    });
}

function printWords() {
    const words = trie.print();
    if (words.length === 0) {
        setStatus("Tree is empty.");
    } else {
        setStatus(`Words in Trie: <br><span style="color:var(--text-main)">${words.join(", ")}</span>`);
    }
    highlightPath = [];
    draw();
}

function clearTrie() {
    trie.clear();
    setStatus("Trie has been fully cleared.");
    highlightPath = [];
    svg.transition().duration(750).call(
        zoom.transform,
        d3.zoomIdentity.translate(initialX, initialY)
    );
    draw();
}

function setStatus(msg) {
    document.getElementById("status").innerHTML = msg;
}

// ─── D3 Drawing ───────────────────────────────────────────────────────────────
function convert(node) {
    let children = [];
    for (let c of Object.keys(node.children).sort()) {
        children.push(convert(node.children[c]));
    }
    return { name: node.char || "Root", end: node.end, id: node.id, ref: node, children };
}

let highlightPath = [];

function draw() {
    const duration = 500;
    const root = d3.hierarchy(convert(trie.root));
    const tree = d3.tree().nodeSize([70, 90]);
    tree(root);

    const links = root.links();
    const descendants = root.descendants();

    // Links
    let linkSel = g.selectAll(".link").data(links, d => d.target.data.id);

    let linkEnter = linkSel.enter().insert("path", "g")
        .attr("class", "link")
        .attr("d", d => {
            const sx = d.source.x0 ?? d.source.x, sy = d.source.y0 ?? d.source.y;
            const o = { x: sx, y: sy };
            return d3.linkVertical().x(f => f.x).y(f => f.y)({ source: o, target: o });
        })
        .style("opacity", 0);

    linkEnter.merge(linkSel).transition().duration(duration)
        .attr("d", d3.linkVertical().x(d => d.x).y(d => d.y))
        .style("opacity", 1)
        .attr("class", d => {
            const hi = highlightPath.includes(d.source.data.ref) && highlightPath.includes(d.target.data.ref);
            return hi ? "link highlight" : "link";
        });

    linkSel.exit().transition().duration(duration)
        .attr("d", d => {
            const o = { x: d.source.x, y: d.source.y };
            return d3.linkVertical().x(f => f.x).y(f => f.y)({ source: o, target: o });
        })
        .style("opacity", 0).remove();

    // Nodes
    let nodeSel = g.selectAll("g.node").data(descendants, d => d.data.id);

    let nodeEnter = nodeSel.enter().append("g")
        .attr("class", d => "node" + (d.data.end ? " end" : ""))
        .attr("transform", d => {
            const p = d.parent || d;
            return `translate(${p.x0 ?? p.x},${p.y0 ?? p.y})`;
        })
        .style("opacity", 0);

    nodeEnter.append("circle").attr("r", 0);
    nodeEnter.append("text").attr("dy", 5).text(d => d.data.name);

    let nodeUpdate = nodeEnter.merge(nodeSel);

    nodeUpdate.attr("class", d => {
        let cls = "node";
        if (d.data.end) cls += " end";
        if (highlightPath.includes(d.data.ref)) cls += " highlight";
        return cls;
    });

    nodeUpdate.transition().duration(duration)
        .attr("transform", d => `translate(${d.x},${d.y})`)
        .style("opacity", 1);

    nodeUpdate.select("circle").transition().duration(duration).attr("r", 20);

    nodeSel.exit().transition().duration(duration)
        .attr("transform", d => {
            const p = d.parent || d;
            return `translate(${p.x},${p.y})`;
        })
        .style("opacity", 0).remove();

    descendants.forEach(d => { d.x0 = d.x; d.y0 = d.y; });
}

// Init
renderCode('insert', -1, []);
draw();

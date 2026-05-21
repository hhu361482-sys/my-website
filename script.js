/* 图文工具箱 — 纯前端实现
 * 所有处理在浏览器本地完成,不上传任何文件到服务器
 */

// ========== 工具注册表 ==========
const CATEGORIES = [
  { id: 'image',  name: '📷 图片处理' },
  { id: 'pdf',    name: '📄 PDF 处理' },
  { id: 'thesis', name: '📚 论文工具' },
  { id: 'other',  name: '🎨 其他工具' },
];
const TOOLS = [
  { id: 'img-compress',  cat: 'image', icon: '🗜️', name: '图片压缩',     desc: 'JPG/PNG/WebP 调质量压缩' },
  { id: 'img-convert',   cat: 'image', icon: '🔄', name: '图片格式转换', desc: 'JPG/PNG/WebP/HEIC 互转' },
  { id: 'img-crop',      cat: 'image', icon: '✂️', name: '图片裁剪',     desc: '框选区域裁剪,支持预设比例' },
  { id: 'img-resize',    cat: 'image', icon: '📐', name: '图片改尺寸',   desc: '按像素或百分比缩放' },
  { id: 'img-watermark', cat: 'image', icon: '💧', name: '图片加水印',   desc: '加文字水印,可调位置透明度' },
  { id: 'img-to-pdf',    cat: 'image', icon: '📑', name: '图片转 PDF',   desc: '多图合成 A4 PDF' },
  { id: 'img-collage',   cat: 'image', icon: '🖼️', name: '图片拼图',     desc: '网格拼图,可加文字说明' },
  { id: 'img-longjoin',  cat: 'image', icon: '📜', name: '长图拼接',     desc: '纵向拼成长图' },
  { id: 'img-bg',        cat: 'image', icon: '🎨', name: '证件照换底色', desc: '蓝/白/红底切换' },
  { id: 'pdf-merge',     cat: 'pdf',   icon: '🔗', name: 'PDF 合并',     desc: '多个 PDF 顺序合并' },
  { id: 'pdf-split',     cat: 'pdf',   icon: '✂️', name: 'PDF 拆分',     desc: '按页码范围提取页面' },
  { id: 'pdf-delete',    cat: 'pdf',   icon: '🗑️', name: 'PDF 删除页面', desc: '删除指定页码' },
  { id: 'pdf-rotate',    cat: 'pdf',   icon: '🔃', name: 'PDF 旋转页面', desc: '90°/180°/270° 旋转' },
  { id: 'pdf-watermark', cat: 'pdf',   icon: '💧', name: 'PDF 加水印',   desc: '加中文文字水印' },
  { id: 'pdf-pagenum',   cat: 'pdf',   icon: '🔢', name: 'PDF 加页码',   desc: '论文打印常用' },
  { id: 'pdf-compress',  cat: 'pdf',   icon: '🗜️', name: 'PDF 压缩',     desc: '降低体积,适合扫描件' },
  { id: 'pdf-to-img',    cat: 'pdf',   icon: '🖼️', name: 'PDF 转图片',   desc: '每页导出为 PNG' },
  { id: 'thesis-format', cat: 'thesis', icon: '📚', name: '论文格式修改', desc: 'Word/WPS 论文一键调格式、加章节号、刷目录' },
  { id: 'qrcode',        cat: 'other', icon: '📱', name: '二维码生成',   desc: '文字/网址转二维码' },
];

// ========== 侧栏 + 首页广场生成 ==========
function buildSidebar() {
  const nav = document.getElementById('side-nav');
  CATEGORIES.forEach(cat => {
    const tools = TOOLS.filter(t => t.cat === cat.id);
    if (!tools.length) return;
    const group = document.createElement('div');
    group.className = 'side-group';
    group.dataset.cat = cat.id;
    const head = document.createElement('button');
    head.className = 'side-cat';
    head.innerHTML = `<span class="cat-arrow">▾</span><span>${cat.name}</span>`;
    head.addEventListener('click', () => group.classList.toggle('collapsed'));
    group.appendChild(head);
    const list = document.createElement('div');
    list.className = 'side-tools';
    tools.forEach(t => {
      const a = document.createElement('a');
      a.className = 'side-tool';
      a.href = '#/' + t.id;
      a.dataset.id = t.id;
      a.textContent = t.name;
      list.appendChild(a);
    });
    group.appendChild(list);
    nav.appendChild(group);
  });
}
// 当前工具所在分类自动展开,其余分类自动收起
function syncSidebarGroups(activeId) {
  const tool = TOOLS.find(t => t.id === activeId);
  document.querySelectorAll('.side-group').forEach(g => {
    if (tool && g.dataset.cat === tool.cat) g.classList.remove('collapsed');
    else g.classList.add('collapsed');
  });
}
function buildHomeGrid() {
  const grid = document.getElementById('home-grid');
  CATEGORIES.forEach(cat => {
    const tools = TOOLS.filter(t => t.cat === cat.id);
    if (!tools.length) return;
    const block = document.createElement('div');
    block.className = 'home-cat';
    block.innerHTML = `<h2>${cat.name}</h2><div class="home-grid"></div>`;
    const inner = block.querySelector('.home-grid');
    tools.forEach(t => {
      const card = document.createElement('a');
      card.className = 'tool-card';
      card.href = '#/' + t.id;
      card.innerHTML = `<div class="tool-icon">${t.icon}</div><div class="tool-name">${t.name}</div><div class="tool-desc">${t.desc}</div>`;
      inner.appendChild(card);
    });
    grid.appendChild(block);
  });
}

// ========== 哈希路由 ==========
function route() {
  const hash = location.hash.replace(/^#\/?/, '') || 'home';
  const id = TOOLS.find(t => t.id === hash) ? hash : (hash === 'home' ? 'home' : 'home');
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById(id);
  if (panel) panel.classList.add('active');
  document.querySelectorAll('.side-item, .side-tool').forEach(el => {
    el.classList.toggle('active', el.dataset.id === id);
  });
  syncSidebarGroups(id);
  window.scrollTo({ top: 0, behavior: 'instant' });
  // 手机端切完关掉抽屉
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-mask').classList.remove('open');
}
window.addEventListener('hashchange', route);

// ========== 手机端侧栏 ==========
document.getElementById('menu-btn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-mask').classList.add('open');
});
document.getElementById('sidebar-mask').addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-mask').classList.remove('open');
});

// 初始化导航
buildSidebar();
buildHomeGrid();
route();

// ========== 通用工具函数 ==========
function bindDropzone(zoneId, inputId, onFiles) {
  const zone = document.getElementById(zoneId);
  const input = document.getElementById(inputId);
  zone.addEventListener('click', (e) => { if (e.target === zone || e.target.tagName === 'P') input.click(); });
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('dragover');
    onFiles(Array.from(e.dataTransfer.files));
  });
  input.addEventListener('change', () => onFiles(Array.from(input.files)));
}

function showResult(id, html, type='success') {
  document.getElementById(id).innerHTML = `<div class="${type}">${html}</div>`;
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024*1024) return (bytes/1024).toFixed(1) + ' KB';
  return (bytes/1024/1024).toFixed(2) + ' MB';
}
function readFileAsArrayBuffer(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsArrayBuffer(file);
  });
}
function loadImage(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

// ========== 1. 图片压缩 ==========
let icFile = null;
bindDropzone('ic-drop', 'ic-file', files => {
  if (!files.length) return;
  icFile = files[0];
  document.getElementById('ic-controls').style.display = 'flex';
  showResult('ic-result', `已选择:${icFile.name}(${formatBytes(icFile.size)})`, 'info');
});
document.getElementById('ic-quality').addEventListener('input', e => {
  document.getElementById('ic-quality-val').textContent = e.target.value + '%';
});
document.getElementById('ic-run').addEventListener('click', async () => {
  if (!icFile) return;
  const quality = parseInt(document.getElementById('ic-quality').value) / 100;
  showResult('ic-result', '正在压缩...', 'info');
  try {
    const img = await loadImage(icFile);
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    // PNG透明背景压成JPG时补白底
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    canvas.toBlob(blob => {
      const saved = (1 - blob.size / icFile.size) * 100;
      const url = URL.createObjectURL(blob);
      const outName = icFile.name.replace(/\.[^.]+$/, '') + '_compressed.jpg';
      showResult('ic-result',
        `原始大小:<strong>${formatBytes(icFile.size)}</strong> → 压缩后:<strong>${formatBytes(blob.size)}</strong>(节省 ${saved.toFixed(1)}%)
         <br><a class="download-link" href="${url}" download="${outName}">下载压缩后图片</a>`);
    }, 'image/jpeg', quality);
  } catch (e) {
    showResult('ic-result', '压缩失败:' + e.message, 'error');
  }
});

// ========== 2. 图片转PDF ==========
let i2pFiles = [];
function renderI2pList() {
  const ul = document.getElementById('i2p-list');
  ul.innerHTML = '';
  i2pFiles.forEach((f, i) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <img src="${URL.createObjectURL(f)}" alt="">
      <div class="info-block"><div class="fname">${f.name}</div><div style="color:#888;font-size:12px">${formatBytes(f.size)}</div></div>
      <div class="actions">
        <button title="上移" ${i===0?'disabled':''}>↑</button>
        <button title="下移" ${i===i2pFiles.length-1?'disabled':''}>↓</button>
        <button title="删除">✕</button>
      </div>`;
    const [up, down, del] = li.querySelectorAll('.actions button');
    up.onclick = () => { if (i>0) { [i2pFiles[i-1], i2pFiles[i]] = [i2pFiles[i], i2pFiles[i-1]]; renderI2pList(); } };
    down.onclick = () => { if (i<i2pFiles.length-1) { [i2pFiles[i+1], i2pFiles[i]] = [i2pFiles[i], i2pFiles[i+1]]; renderI2pList(); } };
    del.onclick = () => { i2pFiles.splice(i,1); renderI2pList(); if(!i2pFiles.length) document.getElementById('i2p-controls').style.display='none'; };
    ul.appendChild(li);
  });
}
bindDropzone('i2p-drop', 'i2p-file', files => {
  i2pFiles = i2pFiles.concat(files.filter(f => f.type.startsWith('image/')));
  if (i2pFiles.length) document.getElementById('i2p-controls').style.display = 'flex';
  renderI2pList();
});
document.getElementById('i2p-run').addEventListener('click', async () => {
  if (!i2pFiles.length) return;
  showResult('i2p-result', '正在生成 PDF...', 'info');
  try {
    const { PDFDocument } = PDFLib;
    const pdfDoc = await PDFDocument.create();
    // A4 尺寸 (pt): 595 × 842
    const A4 = { w: 595, h: 842 }, margin = 30;
    for (const file of i2pFiles) {
      const buf = await readFileAsArrayBuffer(file);
      let img;
      if (file.type === 'image/png') img = await pdfDoc.embedPng(buf);
      else {
        // 非 JPG/PNG 时,先转 JPG
        if (file.type !== 'image/jpeg') {
          const conv = await convertToJpeg(file);
          img = await pdfDoc.embedJpg(conv);
        } else {
          img = await pdfDoc.embedJpg(buf);
        }
      }
      const page = pdfDoc.addPage([A4.w, A4.h]);
      const maxW = A4.w - margin*2, maxH = A4.h - margin*2;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const w = img.width * scale, h = img.height * scale;
      page.drawImage(img, { x: (A4.w - w)/2, y: (A4.h - h)/2, width: w, height: h });
    }
    const bytes = await pdfDoc.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    downloadBlob(blob, '图片合集.pdf');
    showResult('i2p-result', `已生成 ${i2pFiles.length} 页 PDF,大小 ${formatBytes(blob.size)}`);
  } catch (e) {
    showResult('i2p-result', '生成失败:' + e.message, 'error');
  }
});
async function convertToJpeg(file) {
  const img = await loadImage(file);
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0,0,c.width,c.height);
  ctx.drawImage(img, 0, 0);
  return new Promise(res => c.toBlob(b => b.arrayBuffer().then(res), 'image/jpeg', 0.92));
}

// ========== 3. 图片拼图 ==========
let colItems = []; // { file, label }
function renderColList() {
  const ul = document.getElementById('col-list');
  ul.innerHTML = '';
  colItems.forEach((it, i) => {
    const li = document.createElement('li');
    const fname = it.file.name;
    li.innerHTML = `
      <img src="${URL.createObjectURL(it.file)}" alt="">
      <div class="info-block">
        <div class="fname">${fname}</div>
        <input class="label-input" type="text" value="${it.label}" placeholder="留空则不显示文字">
      </div>
      <div class="actions">
        <button ${i===0?'disabled':''}>↑</button>
        <button ${i===colItems.length-1?'disabled':''}>↓</button>
        <button>✕</button>
      </div>`;
    const input = li.querySelector('.label-input');
    input.oninput = e => { colItems[i].label = e.target.value; };
    const [up, down, del] = li.querySelectorAll('.actions button');
    up.onclick = () => { if (i>0) { [colItems[i-1], colItems[i]] = [colItems[i], colItems[i-1]]; renderColList(); } };
    down.onclick = () => { if (i<colItems.length-1) { [colItems[i+1], colItems[i]] = [colItems[i], colItems[i+1]]; renderColList(); } };
    del.onclick = () => { colItems.splice(i,1); renderColList(); if(!colItems.length) document.getElementById('col-controls').style.display='none'; };
    ul.appendChild(li);
  });
}
bindDropzone('col-drop', 'col-file', files => {
  files.filter(f => f.type.startsWith('image/')).forEach(f => {
    colItems.push({ file: f, label: f.name.replace(/\.[^.]+$/, '') });
  });
  if (colItems.length) document.getElementById('col-controls').style.display = 'flex';
  renderColList();
});

async function buildCollage(mime, quality) {
  const cols = parseInt(document.getElementById('col-cols').value);
  const gap = 16, cellW = 400, labelH = 30, bg = '#ffffff';
  // 载入所有图像
  const imgs = await Promise.all(colItems.map(it => loadImage(it.file)));
  // 每行的单元高度根据该行最大宽高比决定
  const rows = Math.ceil(imgs.length / cols);
  const rowHeights = [];
  for (let r = 0; r < rows; r++) {
    let maxH = 0;
    for (let c = 0; c < cols; c++) {
      const i = r*cols + c;
      if (i >= imgs.length) break;
      const img = imgs[i];
      const h = cellW * (img.height / img.width);
      if (h > maxH) maxH = h;
    }
    rowHeights.push(maxH);
  }
  const totalW = cols * cellW + (cols + 1) * gap;
  const hasLabel = colItems.some(it => it.label && it.label.trim());
  const rowExtra = hasLabel ? labelH : 0;
  const totalH = rowHeights.reduce((a,b) => a+b+rowExtra, 0) + (rows + 1) * gap;
  const canvas = document.getElementById('col-canvas');
  canvas.width = totalW; canvas.height = totalH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, totalW, totalH);
  ctx.fillStyle = '#333';
  ctx.font = '16px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = gap;
  for (let r = 0; r < rows; r++) {
    const rh = rowHeights[r];
    for (let c = 0; c < cols; c++) {
      const i = r*cols + c;
      if (i >= imgs.length) break;
      const img = imgs[i];
      const x = gap + c * (cellW + gap);
      const drawH = cellW * (img.height / img.width);
      const drawY = y + (rh - drawH) / 2;
      ctx.drawImage(img, x, drawY, cellW, drawH);
      const label = colItems[i].label && colItems[i].label.trim();
      if (label) {
        ctx.fillStyle = '#333';
        ctx.fillText(label, x + cellW/2, y + rh + labelH/2 + 4);
      }
    }
    y += rh + rowExtra + gap;
  }
  return new Promise(res => canvas.toBlob(res, mime, quality));
}
document.getElementById('col-png').addEventListener('click', async () => {
  if (!colItems.length) return;
  showResult('col-result', '正在生成拼图...', 'info');
  try {
    const blob = await buildCollage('image/png');
    downloadBlob(blob, '拼图.png');
    showResult('col-result', `已生成,大小 ${formatBytes(blob.size)}`);
  } catch (e) { showResult('col-result', '生成失败:' + e.message, 'error'); }
});
document.getElementById('col-jpg').addEventListener('click', async () => {
  if (!colItems.length) return;
  showResult('col-result', '正在生成拼图...', 'info');
  try {
    const blob = await buildCollage('image/jpeg', 0.92);
    downloadBlob(blob, '拼图.jpg');
    showResult('col-result', `已生成,大小 ${formatBytes(blob.size)}`);
  } catch (e) { showResult('col-result', '生成失败:' + e.message, 'error'); }
});

// ========== 4. PDF 合并 ==========
let pmFiles = [];
function renderPmList() {
  const ul = document.getElementById('pm-list');
  ul.innerHTML = '';
  pmFiles.forEach((f, i) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div style="width:60px;height:60px;background:#dc2626;color:#fff;display:flex;align-items:center;justify-content:center;border-radius:4px;font-weight:700">PDF</div>
      <div class="info-block"><div class="fname">${f.name}</div><div style="color:#888;font-size:12px">${formatBytes(f.size)}</div></div>
      <div class="actions">
        <button ${i===0?'disabled':''}>↑</button>
        <button ${i===pmFiles.length-1?'disabled':''}>↓</button>
        <button>✕</button>
      </div>`;
    const [up, down, del] = li.querySelectorAll('.actions button');
    up.onclick = () => { if (i>0) { [pmFiles[i-1], pmFiles[i]] = [pmFiles[i], pmFiles[i-1]]; renderPmList(); } };
    down.onclick = () => { if (i<pmFiles.length-1) { [pmFiles[i+1], pmFiles[i]] = [pmFiles[i], pmFiles[i+1]]; renderPmList(); } };
    del.onclick = () => { pmFiles.splice(i,1); renderPmList(); if(!pmFiles.length) document.getElementById('pm-controls').style.display='none'; };
    ul.appendChild(li);
  });
}
bindDropzone('pm-drop', 'pm-file', files => {
  pmFiles = pmFiles.concat(files.filter(f => f.type === 'application/pdf'));
  if (pmFiles.length) document.getElementById('pm-controls').style.display = 'flex';
  renderPmList();
});
document.getElementById('pm-run').addEventListener('click', async () => {
  if (pmFiles.length < 1) return;
  showResult('pm-result', '正在合并...', 'info');
  try {
    const { PDFDocument } = PDFLib;
    const out = await PDFDocument.create();
    for (const f of pmFiles) {
      const buf = await readFileAsArrayBuffer(f);
      const src = await PDFDocument.load(buf);
      const pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach(p => out.addPage(p));
    }
    const bytes = await out.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    downloadBlob(blob, '合并.pdf');
    showResult('pm-result', `合并完成,共 ${out.getPageCount()} 页,大小 ${formatBytes(blob.size)}`);
  } catch (e) {
    showResult('pm-result', '合并失败:' + e.message, 'error');
  }
});

// ========== 5. PDF 拆分 ==========
let psFile = null, psPageCount = 0;
bindDropzone('ps-drop', 'ps-file', async files => {
  if (!files.length) return;
  psFile = files[0];
  try {
    const { PDFDocument } = PDFLib;
    const buf = await readFileAsArrayBuffer(psFile);
    const src = await PDFDocument.load(buf);
    psPageCount = src.getPageCount();
    document.getElementById('ps-controls').style.display = 'flex';
    document.getElementById('ps-info').textContent = `已选择:${psFile.name},共 ${psPageCount} 页`;
    showResult('ps-result', '', 'info');
  } catch (e) {
    showResult('ps-result', '无法读取 PDF:' + e.message, 'error');
  }
});
function parseRange(input, max) {
  const pages = [];
  for (const seg of input.split(',').map(s => s.trim()).filter(Boolean)) {
    if (seg.includes('-')) {
      const [a, b] = seg.split('-').map(n => parseInt(n));
      if (!a || !b || a > b || a < 1 || b > max) throw new Error(`范围 "${seg}" 无效`);
      for (let i = a; i <= b; i++) pages.push(i);
    } else {
      const n = parseInt(seg);
      if (!n || n < 1 || n > max) throw new Error(`页码 "${seg}" 无效`);
      pages.push(n);
    }
  }
  return pages;
}
document.getElementById('ps-run').addEventListener('click', async () => {
  if (!psFile) return;
  const range = document.getElementById('ps-range').value.trim();
  if (!range) { showResult('ps-result', '请输入页码范围', 'error'); return; }
  try {
    const pages = parseRange(range, psPageCount);
    showResult('ps-result', '正在提取...', 'info');
    const { PDFDocument } = PDFLib;
    const buf = await readFileAsArrayBuffer(psFile);
    const src = await PDFDocument.load(buf);
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, pages.map(n => n-1));
    copied.forEach(p => out.addPage(p));
    const bytes = await out.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    downloadBlob(blob, '提取_' + psFile.name);
    showResult('ps-result', `已提取 ${pages.length} 页,大小 ${formatBytes(blob.size)}`);
  } catch (e) {
    showResult('ps-result', e.message, 'error');
  }
});

// ========== 6. PDF 压缩 ==========
let pcFile = null;
bindDropzone('pc-drop', 'pc-file', files => {
  if (!files.length) return;
  pcFile = files[0];
  document.getElementById('pc-controls').style.display = 'flex';
  showResult('pc-result', `已选择:${pcFile.name}(${formatBytes(pcFile.size)})`, 'info');
});
document.getElementById('pc-quality').addEventListener('input', e => {
  document.getElementById('pc-quality-val').textContent = e.target.value + '%';
});
document.getElementById('pc-run').addEventListener('click', async () => {
  if (!pcFile) return;
  const quality = parseInt(document.getElementById('pc-quality').value) / 100;
  const scale = parseFloat(document.getElementById('pc-scale').value);
  showResult('pc-result', '正在处理,文件较大时可能需要稍候...', 'info');
  try {
    const buf = await readFileAsArrayBuffer(pcFile);
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const { PDFDocument } = PDFLib;
    const out = await PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      showResult('pc-result', `正在处理第 ${i} / ${pdf.numPages} 页...`, 'info');
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const jpgBlob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', quality));
      const jpgBuf = await jpgBlob.arrayBuffer();
      const img = await out.embedJpg(jpgBuf);
      const p = out.addPage([viewport.width, viewport.height]);
      p.drawImage(img, { x: 0, y: 0, width: viewport.width, height: viewport.height });
    }
    const bytes = await out.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const saved = (1 - blob.size / pcFile.size) * 100;
    const url = URL.createObjectURL(blob);
    const outName = pcFile.name.replace(/\.pdf$/i, '') + '_compressed.pdf';
    showResult('pc-result',
      `原大小:<strong>${formatBytes(pcFile.size)}</strong> → 压缩后:<strong>${formatBytes(blob.size)}</strong>(${saved>=0?'节省':'增大'} ${Math.abs(saved).toFixed(1)}%)
       <br><a class="download-link" href="${url}" download="${outName}">下载压缩后 PDF</a>
       <br><small style="color:#666">提示:压缩后文字已变成图片,无法选中或搜索。若变大说明原 PDF 主要是文字,建议跳过压缩。</small>`);
  } catch (e) {
    showResult('pc-result', '压缩失败:' + e.message, 'error');
  }
});

// ========== 7. PDF 转图片 ==========
let p2iFile = null;
bindDropzone('p2i-drop', 'p2i-file', files => {
  if (!files.length) return;
  p2iFile = files[0];
  document.getElementById('p2i-controls').style.display = 'flex';
  showResult('p2i-result', `已选择:${p2iFile.name}`, 'info');
});
document.getElementById('p2i-run').addEventListener('click', async () => {
  if (!p2iFile) return;
  const scale = parseFloat(document.getElementById('p2i-scale').value);
  showResult('p2i-result', '正在转换...', 'info');
  try {
    const buf = await readFileAsArrayBuffer(p2iFile);
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const baseName = p2iFile.name.replace(/\.pdf$/i, '');
    if (pdf.numPages === 1) {
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      downloadBlob(blob, `${baseName}.png`);
      showResult('p2i-result', `已下载 1 张图片,大小 ${formatBytes(blob.size)}`);
    } else {
      const zip = new JSZip();
      for (let i = 1; i <= pdf.numPages; i++) {
        showResult('p2i-result', `正在渲染第 ${i} / ${pdf.numPages} 页...`, 'info');
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width; canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        zip.file(`${baseName}_第${String(i).padStart(3,'0')}页.png`, blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${baseName}.zip`);
      showResult('p2i-result', `已打包 ${pdf.numPages} 张图片,zip 大小 ${formatBytes(zipBlob.size)}`);
    }
  } catch (e) {
    showResult('p2i-result', '转换失败:' + e.message, 'error');
  }
});

// ========== 8. 二维码 ==========
let qrInstance = null;
function genQr() {
  const text = document.getElementById('qr-text').value.trim();
  const size = parseInt(document.getElementById('qr-size').value);
  const level = document.getElementById('qr-level').value;
  const display = document.getElementById('qr-display');
  display.innerHTML = '';
  if (!text) {
    display.innerHTML = '<p style="color:#888">请在上方输入文字或网址</p>';
    qrInstance = null;
    return;
  }
  qrInstance = new QRCode(display, {
    text,
    width: size,
    height: size,
    correctLevel: QRCode.CorrectLevel[level]
  });
}
document.getElementById('qr-text').addEventListener('input', genQr);
document.getElementById('qr-size').addEventListener('change', genQr);
document.getElementById('qr-level').addEventListener('change', genQr);
document.getElementById('qr-download').addEventListener('click', () => {
  const display = document.getElementById('qr-display');
  const canvas = display.querySelector('canvas');
  const img = display.querySelector('img');
  if (canvas) {
    canvas.toBlob(b => downloadBlob(b, 'qrcode.png'));
  } else if (img) {
    fetch(img.src).then(r => r.blob()).then(b => downloadBlob(b, 'qrcode.png'));
  }
});
// 初始化
genQr();

// ========== 通用:可拖动顺序的文件列表 ==========
function renderFileList(ulId, arr, onChange, opts={}) {
  const ul = document.getElementById(ulId);
  ul.innerHTML = '';
  arr.forEach((it, i) => {
    const file = it.file || it;
    const li = document.createElement('li');
    const isImg = file.type && file.type.startsWith('image/');
    const thumb = isImg
      ? `<img src="${URL.createObjectURL(file)}" alt="">`
      : `<div style="width:60px;height:60px;background:#dc2626;color:#fff;display:flex;align-items:center;justify-content:center;border-radius:4px;font-weight:700">PDF</div>`;
    li.innerHTML = `${thumb}
      <div class="info-block"><div class="fname">${file.name}</div><div style="color:#888;font-size:12px">${formatBytes(file.size)}</div></div>
      <div class="actions">
        <button ${i===0?'disabled':''}>↑</button>
        <button ${i===arr.length-1?'disabled':''}>↓</button>
        <button>✕</button>
      </div>`;
    const [up, down, del] = li.querySelectorAll('.actions button');
    up.onclick = () => { if(i>0){ [arr[i-1],arr[i]]=[arr[i],arr[i-1]]; onChange(); } };
    down.onclick = () => { if(i<arr.length-1){ [arr[i+1],arr[i]]=[arr[i],arr[i+1]]; onChange(); } };
    del.onclick = () => { arr.splice(i,1); onChange(); };
    ul.appendChild(li);
  });
}

// ========== 懒加载 heic2any(HEIC 转换库) ==========
let heicLoadPromise = null;
function ensureHeic() {
  if (window.heic2any) return Promise.resolve();
  if (heicLoadPromise) return heicLoadPromise;
  heicLoadPromise = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
    s.onload = res;
    s.onerror = () => rej(new Error('HEIC 库加载失败'));
    document.head.appendChild(s);
  });
  return heicLoadPromise;
}

// ========== 4. 图片格式转换 ==========
let cvFiles = [];
bindDropzone('cv-drop', 'cv-file', files => {
  cvFiles = cvFiles.concat(files);
  if (cvFiles.length) document.getElementById('cv-controls').style.display = 'flex';
  renderFileList('cv-list', cvFiles, () => renderFileList('cv-list', cvFiles, ()=>{}));
});
document.getElementById('cv-quality').addEventListener('input', e => {
  document.getElementById('cv-quality-val').textContent = e.target.value + '%';
});
document.getElementById('cv-run').addEventListener('click', async () => {
  if (!cvFiles.length) return;
  const mime = document.getElementById('cv-format').value;
  const quality = parseInt(document.getElementById('cv-quality').value) / 100;
  const ext = mime.split('/')[1].replace('jpeg','jpg');
  showResult('cv-result', '正在转换...', 'info');
  try {
    const out = [];
    for (const f of cvFiles) {
      let src = f;
      const isHeic = /\.(heic|heif)$/i.test(f.name) || f.type === 'image/heic' || f.type === 'image/heif';
      if (isHeic) {
        await ensureHeic();
        const blob = await heic2any({ blob: f, toType: 'image/jpeg', quality: 0.95 });
        src = new File([blob], f.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg' });
      }
      const img = await loadImage(src);
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d');
      if (mime === 'image/jpeg') { ctx.fillStyle='#fff'; ctx.fillRect(0,0,c.width,c.height); }
      ctx.drawImage(img, 0, 0);
      const outBlob = await new Promise(r => c.toBlob(r, mime, quality));
      out.push({ name: f.name.replace(/\.[^.]+$/, '') + '.' + ext, blob: outBlob });
    }
    if (out.length === 1) {
      downloadBlob(out[0].blob, out[0].name);
    } else {
      const zip = new JSZip();
      out.forEach(x => zip.file(x.name, x.blob));
      const zb = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zb, '转换结果.zip');
    }
    showResult('cv-result', `已转换 ${out.length} 张图片为 ${ext.toUpperCase()}`);
  } catch (e) {
    showResult('cv-result', '转换失败:' + e.message, 'error');
  }
});

// ========== 5. 图片裁剪 ==========
let crImg = null, crSel = null, crScale = 1;
bindDropzone('cr-drop', 'cr-file', async files => {
  if (!files.length) return;
  crImg = await loadImage(files[0]);
  document.getElementById('cr-workspace').style.display = 'block';
  const cv = document.getElementById('cr-canvas');
  const maxW = 800;
  crScale = Math.min(1, maxW / crImg.width);
  cv.width = crImg.width * crScale;
  cv.height = crImg.height * crScale;
  cv.getContext('2d').drawImage(crImg, 0, 0, cv.width, cv.height);
  crSel = null;
  document.getElementById('cr-box').style.display = 'none';
});
(function setupCropDrag() {
  const cv = document.getElementById('cr-canvas');
  const box = document.getElementById('cr-box');
  let start = null;
  cv.addEventListener('mousedown', e => {
    const rect = cv.getBoundingClientRect();
    start = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });
  cv.addEventListener('mousemove', e => {
    if (!start) return;
    const rect = cv.getBoundingClientRect();
    let x = e.clientX - rect.left, y = e.clientY - rect.top;
    let w = x - start.x, h = y - start.y;
    const ratio = parseFloat(document.getElementById('cr-ratio').value);
    if (ratio) h = Math.sign(h || 1) * Math.abs(w) / ratio;
    const x0 = w < 0 ? start.x + w : start.x;
    const y0 = h < 0 ? start.y + h : start.y;
    box.style.display = 'block';
    box.style.left = (cv.offsetLeft + x0) + 'px';
    box.style.top = (cv.offsetTop + y0) + 'px';
    box.style.width = Math.abs(w) + 'px';
    box.style.height = Math.abs(h) + 'px';
    crSel = { x: x0, y: y0, w: Math.abs(w), h: Math.abs(h) };
  });
  window.addEventListener('mouseup', () => { start = null; });
})();
document.getElementById('cr-reset').addEventListener('click', () => {
  crSel = null;
  document.getElementById('cr-box').style.display = 'none';
});
document.getElementById('cr-run').addEventListener('click', () => {
  if (!crImg || !crSel || crSel.w < 5 || crSel.h < 5) {
    showResult('cr-result', '请在图片上框选裁剪区域', 'error');
    return;
  }
  const c = document.createElement('canvas');
  c.width = crSel.w / crScale;
  c.height = crSel.h / crScale;
  c.getContext('2d').drawImage(crImg, crSel.x/crScale, crSel.y/crScale, c.width, c.height, 0, 0, c.width, c.height);
  c.toBlob(b => {
    downloadBlob(b, '裁剪.png');
    showResult('cr-result', `已裁剪 ${Math.round(c.width)}×${Math.round(c.height)}`);
  }, 'image/png');
});

// ========== 6. 图片改尺寸 ==========
let rsImg = null;
bindDropzone('rs-drop', 'rs-file', async files => {
  if (!files.length) return;
  rsImg = await loadImage(files[0]);
  rsImg._name = files[0].name;
  document.getElementById('rs-controls').style.display = 'flex';
  document.getElementById('rs-info').textContent = `原图尺寸:${rsImg.width} × ${rsImg.height}`;
  document.getElementById('rs-w').value = rsImg.width;
  document.getElementById('rs-h').value = rsImg.height;
});
document.getElementById('rs-w').addEventListener('input', e => {
  if (!rsImg || !document.getElementById('rs-lock').checked) return;
  document.getElementById('rs-h').value = Math.round(parseInt(e.target.value) * rsImg.height / rsImg.width);
});
document.getElementById('rs-h').addEventListener('input', e => {
  if (!rsImg || !document.getElementById('rs-lock').checked) return;
  document.getElementById('rs-w').value = Math.round(parseInt(e.target.value) * rsImg.width / rsImg.height);
});
document.getElementById('rs-pct-apply').addEventListener('click', () => {
  if (!rsImg) return;
  const pct = parseInt(document.getElementById('rs-pct').value);
  if (!pct) return;
  document.getElementById('rs-w').value = Math.round(rsImg.width * pct / 100);
  document.getElementById('rs-h').value = Math.round(rsImg.height * pct / 100);
});
document.getElementById('rs-run').addEventListener('click', () => {
  if (!rsImg) return;
  const w = parseInt(document.getElementById('rs-w').value);
  const h = parseInt(document.getElementById('rs-h').value);
  const mime = document.getElementById('rs-format').value;
  if (!w || !h) return;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (mime === 'image/jpeg') { ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h); }
  ctx.drawImage(rsImg, 0, 0, w, h);
  c.toBlob(b => {
    const ext = mime === 'image/jpeg' ? 'jpg' : 'png';
    downloadBlob(b, rsImg._name.replace(/\.[^.]+$/, '') + `_${w}x${h}.` + ext);
    showResult('rs-result', `已缩放为 ${w}×${h},大小 ${formatBytes(b.size)}`);
  }, mime, 0.92);
});

// ========== 7. 图片加水印(文字 + 图片两种模式) ==========
let iwImg = null, iwLogoImg = null;
bindDropzone('iw-drop', 'iw-file', async files => {
  if (!files.length) return;
  iwImg = await loadImage(files[0]);
  iwImg._name = files[0].name;
  document.getElementById('iw-workspace').style.display = 'block';
});
bindDropzone('iw-logo-drop', 'iw-logo-file', async files => {
  if (!files.length) return;
  iwLogoImg = await loadImage(files[0]);
  showResult('iw-result', `已选择 Logo:${files[0].name}`, 'info');
});
document.getElementById('iw-opacity').addEventListener('input', e => {
  document.getElementById('iw-opacity-val').textContent = e.target.value + '%';
});
document.getElementById('iw-logo-size').addEventListener('input', e => {
  document.getElementById('iw-logo-size-val').textContent = e.target.value + '%';
});
document.getElementById('iw-logo-opacity').addEventListener('input', e => {
  document.getElementById('iw-logo-opacity-val').textContent = e.target.value + '%';
});

// 文字模式
document.getElementById('iw-run').addEventListener('click', () => {
  if (!iwImg) return;
  const text = document.getElementById('iw-text').value || '';
  const fontId = document.getElementById('iw-font').value;
  const bold = document.getElementById('iw-bold').checked;
  const italic = document.getElementById('iw-italic').checked;
  const size = parseInt(document.getElementById('iw-size').value);
  const color = document.getElementById('iw-color').value;
  const opacity = parseInt(document.getElementById('iw-opacity').value) / 100;
  const stroke = document.getElementById('iw-stroke').checked;
  const strokeColor = document.getElementById('iw-stroke-color').value;
  const pos = document.getElementById('iw-pos').value;
  const font = fontCss(fontId);

  const c = document.createElement('canvas');
  c.width = iwImg.width; c.height = iwImg.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(iwImg, 0, 0);
  ctx.globalAlpha = opacity;
  ctx.font = `${italic?'italic':'normal'} ${bold?'bold':'normal'} ${size}px ${font}`;
  const m = 20;
  const drawOpts = { font, size, bold, italic, color, stroke, strokeColor };
  if (pos === 'tile') {
    ctx.save();
    ctx.translate(c.width/2, c.height/2);
    ctx.rotate(-Math.PI/4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 100;
    const h = size * 3;
    for (let y = -c.height; y < c.height; y += h) {
      for (let x = -c.width; x < c.width; x += w) {
        drawStyledText(ctx, text, x, y, drawOpts);
      }
    }
    ctx.restore();
  } else {
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    const tw = ctx.measureText(text).width;
    let x, y;
    if (pos === 'br') { x = c.width - tw - m; y = c.height - m; }
    else if (pos === 'bl') { x = m; y = c.height - m; }
    else if (pos === 'tr') { x = c.width - tw - m; y = size + m; }
    else if (pos === 'tl') { x = m; y = size + m; }
    else { x = (c.width - tw)/2; y = c.height/2; }
    drawStyledText(ctx, text, x, y, drawOpts);
  }
  c.toBlob(b => {
    downloadBlob(b, iwImg._name.replace(/\.[^.]+$/, '') + '_水印.png');
    showResult('iw-result', `已添加文字水印,大小 ${formatBytes(b.size)}`);
  }, 'image/png');
});

// 图片/Logo 模式
document.getElementById('iw-logo-run').addEventListener('click', () => {
  if (!iwImg) { showResult('iw-result', '请先上传底图', 'error'); return; }
  if (!iwLogoImg) { showResult('iw-result', '请上传 Logo 图片', 'error'); return; }
  const sizePct = parseInt(document.getElementById('iw-logo-size').value) / 100;
  const opacity = parseInt(document.getElementById('iw-logo-opacity').value) / 100;
  const pos = document.getElementById('iw-logo-pos').value;
  const c = document.createElement('canvas');
  c.width = iwImg.width; c.height = iwImg.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(iwImg, 0, 0);
  ctx.globalAlpha = opacity;
  const lw = c.width * sizePct;
  const lh = lw * iwLogoImg.height / iwLogoImg.width;
  const m = 20;
  if (pos === 'tile') {
    const step = lw * 1.5;
    for (let y = 0; y < c.height; y += step) {
      for (let x = 0; x < c.width; x += step) {
        ctx.drawImage(iwLogoImg, x, y, lw, lh);
      }
    }
  } else {
    let x, y;
    if (pos === 'br') { x = c.width - lw - m; y = c.height - lh - m; }
    else if (pos === 'bl') { x = m; y = c.height - lh - m; }
    else if (pos === 'tr') { x = c.width - lw - m; y = m; }
    else if (pos === 'tl') { x = m; y = m; }
    else { x = (c.width - lw)/2; y = (c.height - lh)/2; }
    ctx.drawImage(iwLogoImg, x, y, lw, lh);
  }
  c.toBlob(b => {
    downloadBlob(b, iwImg._name.replace(/\.[^.]+$/, '') + '_logo水印.png');
    showResult('iw-result', `已添加图片水印,大小 ${formatBytes(b.size)}`);
  }, 'image/png');
});

// ========== 8. 长图拼接 ==========
let ljFiles = [];
function rerenderLj() { renderFileList('lj-list', ljFiles, rerenderLj); }
bindDropzone('lj-drop', 'lj-file', files => {
  ljFiles = ljFiles.concat(files.filter(f => f.type.startsWith('image/')));
  if (ljFiles.length) document.getElementById('lj-controls').style.display = 'flex';
  rerenderLj();
});
async function buildLongJoin(mime, q) {
  const dir = document.getElementById('lj-dir').value;
  const gap = parseInt(document.getElementById('lj-gap').value) || 0;
  const bg = document.getElementById('lj-bg').value;
  const imgs = await Promise.all(ljFiles.map(loadImage));
  let W, H;
  if (dir === 'v') {
    W = Math.max(...imgs.map(i => i.width));
    H = imgs.reduce((s,i) => s + Math.round(i.height * W / i.width), 0) + gap*(imgs.length-1);
  } else {
    H = Math.max(...imgs.map(i => i.height));
    W = imgs.reduce((s,i) => s + Math.round(i.width * H / i.height), 0) + gap*(imgs.length-1);
  }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);
  let cur = 0;
  for (const img of imgs) {
    if (dir === 'v') {
      const h = Math.round(img.height * W / img.width);
      ctx.drawImage(img, 0, cur, W, h);
      cur += h + gap;
    } else {
      const w = Math.round(img.width * H / img.height);
      ctx.drawImage(img, cur, 0, w, H);
      cur += w + gap;
    }
  }
  return new Promise(r => c.toBlob(r, mime, q));
}
document.getElementById('lj-png').addEventListener('click', async () => {
  if (!ljFiles.length) return;
  showResult('lj-result', '生成中...', 'info');
  const b = await buildLongJoin('image/png');
  downloadBlob(b, '长图.png');
  showResult('lj-result', `已生成,大小 ${formatBytes(b.size)}`);
});
document.getElementById('lj-jpg').addEventListener('click', async () => {
  if (!ljFiles.length) return;
  showResult('lj-result', '生成中...', 'info');
  const b = await buildLongJoin('image/jpeg', 0.92);
  downloadBlob(b, '长图.jpg');
  showResult('lj-result', `已生成,大小 ${formatBytes(b.size)}`);
});

// ========== 9. 证件照换底色 ==========
let bgImg = null, bgResultBlob = null;
bindDropzone('bg-drop', 'bg-file', async files => {
  if (!files.length) return;
  bgImg = await loadImage(files[0]);
  bgImg._name = files[0].name;
  document.getElementById('bg-controls').style.display = 'flex';
});
document.getElementById('bg-tol').addEventListener('input', e => {
  document.getElementById('bg-tol-val').textContent = e.target.value;
});
document.getElementById('bg-preset').addEventListener('change', e => {
  if (e.target.value !== 'custom') document.getElementById('bg-color').value = e.target.value;
});
document.getElementById('bg-color').addEventListener('input', () => {
  document.getElementById('bg-preset').value = 'custom';
});
document.getElementById('bg-run').addEventListener('click', () => {
  if (!bgImg) return;
  const tol = parseInt(document.getElementById('bg-tol').value);
  const newColor = document.getElementById('bg-color').value;
  const nr = parseInt(newColor.slice(1,3), 16);
  const ng = parseInt(newColor.slice(3,5), 16);
  const nb = parseInt(newColor.slice(5,7), 16);
  const c = document.createElement('canvas');
  c.width = bgImg.width; c.height = bgImg.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(bgImg, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  // 取 4 个角各 10x10 像素的平均色作为背景色估计
  let sr=0, sg=0, sb=0, cnt=0;
  const corners = [[0,0],[c.width-10,0],[0,c.height-10],[c.width-10,c.height-10]];
  for (const [cx,cy] of corners) {
    for (let dy=0; dy<10; dy++) for (let dx=0; dx<10; dx++) {
      const i = ((cy+dy)*c.width + (cx+dx)) * 4;
      sr+=data.data[i]; sg+=data.data[i+1]; sb+=data.data[i+2]; cnt++;
    }
  }
  const br = sr/cnt, bg2 = sg/cnt, bb = sb/cnt;
  // 替换背景:在阈值内的像素改为新颜色,边缘做软过渡
  for (let i=0; i<data.data.length; i+=4) {
    const dr = data.data[i]-br, dg = data.data[i+1]-bg2, db = data.data[i+2]-bb;
    const dist = Math.sqrt(dr*dr+dg*dg+db*db);
    if (dist < tol) {
      data.data[i] = nr; data.data[i+1] = ng; data.data[i+2] = nb;
    } else if (dist < tol*1.5) {
      const t = (dist - tol) / (tol*0.5);
      data.data[i] = nr*(1-t) + data.data[i]*t;
      data.data[i+1] = ng*(1-t) + data.data[i+1]*t;
      data.data[i+2] = nb*(1-t) + data.data[i+2]*t;
    }
  }
  ctx.putImageData(data, 0, 0);
  c.toBlob(b => {
    bgResultBlob = b;
    const url = URL.createObjectURL(b);
    document.getElementById('bg-preview').innerHTML = `<img src="${url}">`;
    document.getElementById('bg-download').style.display = 'inline-block';
    showResult('bg-result', '预览已生成,如效果不理想可调整容差后重试');
  }, 'image/png');
});
document.getElementById('bg-download').addEventListener('click', () => {
  if (bgResultBlob) downloadBlob(bgResultBlob, bgImg._name.replace(/\.[^.]+$/, '') + '_换底.png');
});

// ========== 字体列表(供水印工具使用) ==========
// emoji 后备字体放最后,保证彩色 emoji 正常渲染
const EMOJI_FB = `, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"`;
const FONT_LIST = [
  { id: 'default', name: '默认黑体',   css: `"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif` },
  { id: 'songti',  name: '宋体',       css: `"Songti SC", "SimSun", serif` },
  { id: 'kaiti',   name: '楷体',       css: `"KaiTi", "STKaiti", "楷体", serif` },
  { id: 'xingkai', name: '行楷',       css: `"STXingkai", "华文行楷", "KaiTi", cursive` },
  { id: 'lishu',   name: '隶书',       css: `"LiSu", "STLiti", "隶书", serif` },
  { id: 'xinwei',  name: '华文新魏',   css: `"STXinwei", "华文新魏", serif` },
  { id: 'fangsong',name: '仿宋',       css: `"FangSong", "STFangsong", "仿宋", serif` },
  { id: 'pacifico',name: '艺术(Pacifico)',     css: `"Pacifico", cursive` },
  { id: 'caveat',  name: '手写(Caveat)',       css: `"Caveat", cursive` },
  { id: 'dancing', name: '手写(Dancing Script)', css: `"Dancing Script", cursive` },
  { id: 'lobster', name: '艺术(Lobster)',      css: `"Lobster", cursive` },
  { id: 'marker',  name: '马克笔(Permanent Marker)', css: `"Permanent Marker", cursive` },
];
function populateFontSelects() {
  document.querySelectorAll('.font-select').forEach(sel => {
    if (sel.options.length) return;
    FONT_LIST.forEach(f => {
      const o = document.createElement('option');
      o.value = f.id;
      o.textContent = f.name;
      o.style.fontFamily = f.css;
      sel.appendChild(o);
    });
  });
}
function fontCss(id) {
  const f = FONT_LIST.find(x => x.id === id) || FONT_LIST[0];
  return f.css + EMOJI_FB;
}

// ========== 模式切换(文字水印 / 图片水印) ==========
document.querySelectorAll('.mode-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.target;
    const mode = tab.dataset.mode;
    document.querySelectorAll(`.mode-tab[data-target="${target}"]`).forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`${target}-mode-text`).style.display = mode === 'text' ? 'block' : 'none';
    document.getElementById(`${target}-mode-image`).style.display = mode === 'image' ? 'block' : 'none';
  });
});

// ========== 表情快捷插入 ==========
document.querySelectorAll('.emoji-quick').forEach(box => {
  const targetId = box.dataset.target;
  box.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(targetId);
      const e = btn.dataset.emoji;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + e + input.value.slice(end);
      input.focus();
      input.selectionStart = input.selectionEnd = start + e.length;
    });
  });
});

// 在 canvas 上绘制文字(支持字体/粗细/斜体/描边)
function drawStyledText(ctx, text, x, y, opts) {
  const { font, size, bold, italic, color, stroke, strokeColor, strokeWidth=Math.max(2, size*0.06) } = opts;
  const weight = bold ? 'bold' : 'normal';
  const style = italic ? 'italic' : 'normal';
  ctx.font = `${style} ${weight} ${size}px ${font}`;
  if (stroke) {
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = strokeColor;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ========== 通用:把文字渲染成 PNG(用于 PDF 水印,支持中文/艺术字/描边) ==========
async function textToPngBytes(text, opts={}) {
  const {
    size=60, color='#cccccc', opacity=0.4, rotate=0,
    fontId='default', bold=false, italic=false,
    stroke=false, strokeColor='#000000'
  } = opts;
  const font = fontCss(fontId);
  const c = document.createElement('canvas');
  const ctx0 = c.getContext('2d');
  const weight = bold ? 'bold' : 'normal';
  const style = italic ? 'italic' : 'normal';
  ctx0.font = `${style} ${weight} ${size}px ${font}`;
  const m = ctx0.measureText(text);
  const strokeW = stroke ? Math.max(2, size*0.06) : 0;
  const w = Math.ceil(m.width) + 40 + strokeW*2;
  const h = size * 1.8 + strokeW*2;
  if (rotate) {
    const diag = Math.ceil(Math.sqrt(w*w + h*h)) + 20;
    c.width = diag; c.height = diag;
  } else {
    c.width = w; c.height = h;
  }
  const ctx = c.getContext('2d');
  ctx.translate(c.width/2, c.height/2);
  ctx.rotate(rotate * Math.PI / 180);
  ctx.globalAlpha = opacity;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawStyledText(ctx, text, 0, 0, { font, size, bold, italic, color, stroke, strokeColor });
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  return { bytes: await blob.arrayBuffer(), w: c.width, h: c.height };
}

populateFontSelects();

// ========== 10. PDF 加水印(文字 + 图片两种模式) ==========
let pwFile = null, pwLogoFile = null;
bindDropzone('pw-drop', 'pw-file', files => {
  if (!files.length) return;
  pwFile = files[0];
  document.getElementById('pw-workspace').style.display = 'block';
  showResult('pw-result', `已选择:${pwFile.name}`, 'info');
});
bindDropzone('pw-logo-drop', 'pw-logo-file', async files => {
  if (!files.length) return;
  pwLogoFile = files[0];
  showResult('pw-result', `已选择 Logo:${pwLogoFile.name}`, 'info');
});
document.getElementById('pw-opacity').addEventListener('input', e => {
  document.getElementById('pw-opacity-val').textContent = e.target.value + '%';
});
document.getElementById('pw-logo-size').addEventListener('input', e => {
  document.getElementById('pw-logo-size-val').textContent = e.target.value + '%';
});
document.getElementById('pw-logo-opacity').addEventListener('input', e => {
  document.getElementById('pw-logo-opacity-val').textContent = e.target.value + '%';
});

// 文字模式
document.getElementById('pw-run').addEventListener('click', async () => {
  if (!pwFile) return;
  const text = document.getElementById('pw-text').value;
  const fontId = document.getElementById('pw-font').value;
  const bold = document.getElementById('pw-bold').checked;
  const italic = document.getElementById('pw-italic').checked;
  const size = parseInt(document.getElementById('pw-size').value);
  const color = document.getElementById('pw-color').value;
  const opacity = parseInt(document.getElementById('pw-opacity').value) / 100;
  const stroke = document.getElementById('pw-stroke').checked;
  const strokeColor = document.getElementById('pw-stroke-color').value;
  const style = document.getElementById('pw-style').value;
  showResult('pw-result', '处理中...', 'info');
  try {
    const { PDFDocument } = PDFLib;
    const buf = await readFileAsArrayBuffer(pwFile);
    const pdf = await PDFDocument.load(buf);
    const rotate = style === 'tile' ? -30 : 0;
    const wm = await textToPngBytes(text, { size, color, opacity, rotate, fontId, bold, italic, stroke, strokeColor });
    const wmImg = await pdf.embedPng(wm.bytes);
    for (const page of pdf.getPages()) {
      const { width, height } = page.getSize();
      if (style === 'tile') {
        const step = wm.w * 0.85;
        for (let y = -wm.h; y < height + wm.h; y += step) {
          for (let x = -wm.w; x < width + wm.w; x += step) {
            page.drawImage(wmImg, { x, y, width: wm.w, height: wm.h });
          }
        }
      } else if (style === 'center') {
        page.drawImage(wmImg, { x: (width-wm.w)/2, y: (height-wm.h)/2, width: wm.w, height: wm.h });
      } else {
        page.drawImage(wmImg, { x: width - wm.w - 20, y: 20, width: wm.w, height: wm.h });
      }
    }
    const out = await pdf.save();
    const blob = new Blob([out], { type: 'application/pdf' });
    downloadBlob(blob, pwFile.name.replace(/\.pdf$/i, '') + '_水印.pdf');
    showResult('pw-result', `已添加文字水印,共 ${pdf.getPageCount()} 页`);
  } catch (e) {
    showResult('pw-result', '失败:' + e.message, 'error');
  }
});

// 图片/Logo 模式
document.getElementById('pw-logo-run').addEventListener('click', async () => {
  if (!pwFile) { showResult('pw-result', '请先上传 PDF', 'error'); return; }
  if (!pwLogoFile) { showResult('pw-result', '请上传 Logo 图片', 'error'); return; }
  const sizePct = parseInt(document.getElementById('pw-logo-size').value) / 100;
  const opacity = parseInt(document.getElementById('pw-logo-opacity').value) / 100;
  const pos = document.getElementById('pw-logo-pos').value;
  showResult('pw-result', '处理中...', 'info');
  try {
    const { PDFDocument } = PDFLib;
    // 把 Logo 标准化成带透明度的 PNG(经过 canvas,确保格式干净)
    const logoImg = await loadImage(pwLogoFile);
    const cv = document.createElement('canvas');
    cv.width = logoImg.width; cv.height = logoImg.height;
    const cctx = cv.getContext('2d');
    cctx.globalAlpha = opacity;
    cctx.drawImage(logoImg, 0, 0);
    const logoBlob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const logoBuf = await logoBlob.arrayBuffer();
    const buf = await readFileAsArrayBuffer(pwFile);
    const pdf = await PDFDocument.load(buf);
    const embedded = await pdf.embedPng(logoBuf);
    for (const page of pdf.getPages()) {
      const { width, height } = page.getSize();
      const lw = width * sizePct;
      const lh = lw * logoImg.height / logoImg.width;
      const m = 20;
      if (pos === 'tile') {
        const step = lw * 1.4;
        for (let y = 0; y < height; y += step) {
          for (let x = 0; x < width; x += step) {
            page.drawImage(embedded, { x, y, width: lw, height: lh });
          }
        }
      } else {
        let x, y;
        if (pos === 'br') { x = width - lw - m; y = m; }
        else if (pos === 'bl') { x = m; y = m; }
        else if (pos === 'tr') { x = width - lw - m; y = height - lh - m; }
        else if (pos === 'tl') { x = m; y = height - lh - m; }
        else { x = (width - lw)/2; y = (height - lh)/2; }
        page.drawImage(embedded, { x, y, width: lw, height: lh });
      }
    }
    const out = await pdf.save();
    const blob = new Blob([out], { type: 'application/pdf' });
    downloadBlob(blob, pwFile.name.replace(/\.pdf$/i, '') + '_logo水印.pdf');
    showResult('pw-result', `已添加图片水印,共 ${pdf.getPageCount()} 页`);
  } catch (e) {
    showResult('pw-result', '失败:' + e.message, 'error');
  }
});

// ========== 11. PDF 旋转页面 ==========
let prFile = null, prCount = 0;
bindDropzone('pr-drop', 'pr-file', async files => {
  if (!files.length) return;
  prFile = files[0];
  const buf = await readFileAsArrayBuffer(prFile);
  const pdf = await PDFLib.PDFDocument.load(buf);
  prCount = pdf.getPageCount();
  document.getElementById('pr-controls').style.display = 'flex';
  document.getElementById('pr-info').textContent = `已选择:${prFile.name},共 ${prCount} 页`;
});
document.getElementById('pr-run').addEventListener('click', async () => {
  if (!prFile) return;
  const rangeStr = document.getElementById('pr-range').value.trim();
  const angle = parseInt(document.getElementById('pr-angle').value);
  showResult('pr-result', '处理中...', 'info');
  try {
    const buf = await readFileAsArrayBuffer(prFile);
    const pdf = await PDFLib.PDFDocument.load(buf);
    let pages;
    if (rangeStr) pages = parseRange(rangeStr, prCount).map(n => n-1);
    else pages = pdf.getPageIndices();
    for (const i of pages) {
      const p = pdf.getPage(i);
      const curr = p.getRotation().angle;
      p.setRotation(PDFLib.degrees((curr + angle) % 360));
    }
    const out = await pdf.save();
    const blob = new Blob([out], { type: 'application/pdf' });
    downloadBlob(blob, prFile.name.replace(/\.pdf$/i, '') + '_旋转.pdf');
    showResult('pr-result', `已旋转 ${pages.length} 页`);
  } catch (e) {
    showResult('pr-result', e.message, 'error');
  }
});

// ========== 12. PDF 删除页面 ==========
let pdFile = null, pdCount = 0;
bindDropzone('pd-drop', 'pd-file', async files => {
  if (!files.length) return;
  pdFile = files[0];
  const buf = await readFileAsArrayBuffer(pdFile);
  const pdf = await PDFLib.PDFDocument.load(buf);
  pdCount = pdf.getPageCount();
  document.getElementById('pd-controls').style.display = 'flex';
  document.getElementById('pd-info').textContent = `已选择:${pdFile.name},共 ${pdCount} 页`;
});
document.getElementById('pd-run').addEventListener('click', async () => {
  if (!pdFile) return;
  const rangeStr = document.getElementById('pd-range').value.trim();
  if (!rangeStr) { showResult('pd-result', '请输入要删除的页码', 'error'); return; }
  try {
    const removeSet = new Set(parseRange(rangeStr, pdCount));
    const keep = [];
    for (let i = 1; i <= pdCount; i++) if (!removeSet.has(i)) keep.push(i-1);
    if (!keep.length) { showResult('pd-result', '不能删除所有页面', 'error'); return; }
    showResult('pd-result', '处理中...', 'info');
    const buf = await readFileAsArrayBuffer(pdFile);
    const src = await PDFLib.PDFDocument.load(buf);
    const out = await PDFLib.PDFDocument.create();
    const copied = await out.copyPages(src, keep);
    copied.forEach(p => out.addPage(p));
    const bytes = await out.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    downloadBlob(blob, pdFile.name.replace(/\.pdf$/i, '') + '_删页.pdf');
    showResult('pd-result', `已删除 ${removeSet.size} 页,剩余 ${keep.length} 页`);
  } catch (e) {
    showResult('pd-result', e.message, 'error');
  }
});

// ========== 13. PDF 加页码 ==========
let pnFile = null;
bindDropzone('pn-drop', 'pn-file', files => {
  if (!files.length) return;
  pnFile = files[0];
  document.getElementById('pn-controls').style.display = 'flex';
  showResult('pn-result', `已选择:${pnFile.name}`, 'info');
});
function formatPageNum(fmt, cur, total) {
  return fmt
    .replace('x', cur)
    .replace('y', total);
}
document.getElementById('pn-run').addEventListener('click', async () => {
  if (!pnFile) return;
  const pos = document.getElementById('pn-pos').value;
  const fmt = document.getElementById('pn-fmt').value;
  const size = parseInt(document.getElementById('pn-size').value);
  const start = parseInt(document.getElementById('pn-start').value) || 1;
  showResult('pn-result', '处理中...', 'info');
  try {
    const buf = await readFileAsArrayBuffer(pnFile);
    const pdf = await PDFLib.PDFDocument.load(buf);
    const total = pdf.getPageCount();
    const margin = 30;
    for (let i = 0; i < total; i++) {
      const page = pdf.getPage(i);
      const { width, height } = page.getSize();
      const text = formatPageNum(fmt, i + start, total + start - 1);
      // 用 canvas 渲染中文文本为 PNG
      const wm = await textToPngBytes(text, { size, color: '#000000', opacity: 1, rotate: 0 });
      const img = await pdf.embedPng(wm.bytes);
      let x, y;
      const isTop = pos[0] === 't';
      y = isTop ? height - margin - wm.h : margin;
      if (pos[1] === 'c') x = (width - wm.w)/2;
      else if (pos[1] === 'l') x = margin;
      else x = width - wm.w - margin;
      page.drawImage(img, { x, y, width: wm.w, height: wm.h });
    }
    const out = await pdf.save();
    const blob = new Blob([out], { type: 'application/pdf' });
    downloadBlob(blob, pnFile.name.replace(/\.pdf$/i, '') + '_页码.pdf');
    showResult('pn-result', `已加页码,共 ${total} 页`);
  } catch (e) {
    showResult('pn-result', e.message, 'error');
  }
});


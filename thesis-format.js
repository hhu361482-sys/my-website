/* 论文格式修改工具
 * 纯前端实现:用 JSZip 解压 .docx → DOMParser 改 XML → 重新打包
 * 关键策略:样式驱动(改 styles.xml + 每段挂 pStyle),Word 原生方式
 */
(function () {

// ===================== 常量 =====================

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

// 字号(磅)与 docx 半磅值的映射;docx 中 w:sz 用半磅
const HALF = pt => Math.round(pt * 2);
// cm → twips (1 cm = 567 twips)
const CM = cm => Math.round(cm * 567);
// pt → twips (1 pt = 20 twips)
const PT_T = pt => Math.round(pt * 20);

const CN_SIZES = [
  { name: '初号',   pt: 42 }, { name: '小初', pt: 36 },
  { name: '一号',   pt: 26 }, { name: '小一', pt: 24 },
  { name: '二号',   pt: 22 }, { name: '小二', pt: 18 },
  { name: '三号',   pt: 16 }, { name: '小三', pt: 15 },
  { name: '四号',   pt: 14 }, { name: '小四', pt: 12 },
  { name: '五号',   pt: 10.5 }, { name: '小五', pt: 9 },
  { name: '六号',   pt: 7.5 }, { name: '小六', pt: 6.5 },
];
const CN_FONTS = ['宋体', '黑体', '楷体', '仿宋', '微软雅黑', '华文中宋', '华文新魏', '隶书', '幼圆'];
const EN_FONTS = ['Times New Roman', 'Arial', 'Calibri', 'Cambria', 'Garamond', 'Georgia'];

// 预设。字号单位:磅。行距:数字=倍数,"pt-N"=固定 N 磅
// 标题 numStyle 选项:'cn-章'=第一章 / 'cn-num-章'=第1章 / 'chapter-en'=Chapter 1 / 'arabic'=1 / 'none'=无编号
// 标题 numStyle (h2/h3): 'n.n' / 'n-n' / 'arabic'
// numSep:' '=半角空格 / '　'=全角空格 / '.'=点 / ''=无
const PRESETS = {
  ug: {
    label: '本科毕业论文通用',
    page: { top: 2.54, bottom: 2.54, left: 3.17, right: 3.17 },
    body:          { cnFont: '宋体', enFont: 'Times New Roman', size: 12,   bold: false, line: 1.5,    firstIndent: 2, before: 0, after: 0, jc: 'both' },
    heading1:      { cnFont: '黑体', enFont: 'Times New Roman', size: 16,   bold: true,  line: 1.5,    before: 24, after: 18, jc: 'center', numStyle: 'cn-章',  numSep: ' ' },
    heading2:      { cnFont: '黑体', enFont: 'Times New Roman', size: 14,   bold: true,  line: 1.5,    before: 12, after: 6,  jc: 'left',   numStyle: 'n.n',    numSep: ' ' },
    heading3:      { cnFont: '宋体', enFont: 'Times New Roman', size: 12,   bold: true,  line: 1.5,    before: 6,  after: 6,  jc: 'left',   numStyle: 'n.n.n',  numSep: ' ' },
    figureCaption: { cnFont: '宋体', enFont: 'Times New Roman', size: 10.5, bold: false, line: 1.5,    before: 6,  after: 6,  jc: 'center' },
    tableCaption:  { cnFont: '宋体', enFont: 'Times New Roman', size: 10.5, bold: false, line: 1.5,    before: 6,  after: 6,  jc: 'center' },
    reference:     { cnFont: '宋体', enFont: 'Times New Roman', size: 10.5, bold: false, line: 'pt-18', hangingIndent: 0.74, before: 0, after: 0, jc: 'both' },
    table:         { threeLine: true, center: true, cellCnFont: '宋体', cellEnFont: 'Times New Roman', cellSize: 10.5 },
    pageNumber:    { enabled: true, position: 'bc', size: 10.5 }, // bc=页脚居中, br=页脚右
  },
  master: {
    label: '硕士学位论文通用',
    page: { top: 3.0, bottom: 2.5, left: 3.0, right: 2.5 },
    body:          { cnFont: '宋体', enFont: 'Times New Roman', size: 12,   bold: false, line: 'pt-20', firstIndent: 2, before: 0, after: 0, jc: 'both' },
    heading1:      { cnFont: '黑体', enFont: 'Times New Roman', size: 18,   bold: true,  line: 1.5,    before: 24, after: 18, jc: 'center', numStyle: 'cn-章',  numSep: '　' },
    heading2:      { cnFont: '黑体', enFont: 'Times New Roman', size: 15,   bold: true,  line: 1.5,    before: 18, after: 12, jc: 'left',   numStyle: 'n.n',    numSep: ' ' },
    heading3:      { cnFont: '黑体', enFont: 'Times New Roman', size: 14,   bold: true,  line: 1.5,    before: 12, after: 6,  jc: 'left',   numStyle: 'n.n.n',  numSep: ' ' },
    figureCaption: { cnFont: '宋体', enFont: 'Times New Roman', size: 10.5, bold: true,  line: 1.5,    before: 6,  after: 6,  jc: 'center' },
    tableCaption:  { cnFont: '宋体', enFont: 'Times New Roman', size: 10.5, bold: true,  line: 1.5,    before: 6,  after: 6,  jc: 'center' },
    reference:     { cnFont: '宋体', enFont: 'Times New Roman', size: 10.5, bold: false, line: 'pt-18', hangingIndent: 0.74, before: 0, after: 0, jc: 'both' },
    table:         { threeLine: true, center: true, cellCnFont: '宋体', cellEnFont: 'Times New Roman', cellSize: 10.5 },
    pageNumber:    { enabled: true, position: 'bc', size: 10.5 },
  },
};

// 已知标题样式 ID 名(各版本 Word/WPS 使用的 styleId)
const HEADING_STYLE_IDS = {
  1: ['Heading1', '标题1', '1'],
  2: ['Heading2', '标题2', '2'],
  3: ['Heading3', '标题3', '3'],
};
const SPECIAL_HEADINGS = /^\s*(摘\s*要|Abstract|目\s*录|Contents|参考文献|References|致\s*谢|Acknowledgments?|附\s*录\s*[A-Z\d]*|结\s*论|引\s*言|前\s*言)\s*$/i;

// 检测正文中已有的章节编号(用于剥离重新编号)
const NUM_H1 = /^(第[一二三四五六七八九十百千零〇\d]+[章节篇]|Chapter\s+[\dIVX]+|\d+\s)[\s　、:.：]*(.*)$/i;
const NUM_H2 = /^(\d+[\.\-]\d+)(?![\.\-]\d)[\s　、:.：]*(.*)$/;
const NUM_H3 = /^(\d+[\.\-]\d+[\.\-]\d+)(?![\.\-]\d)[\s　、:.：]*(.*)$/;
// 图题/表题:支持 "图 1-1"、"图1.1"、"Figure 1-1" 等
const FIG_CAP = /^\s*(图|Figure|Fig\.?)\s*\d+[\.\-]?\d*[\.\-]?\d*\s/i;
const TBL_CAP = /^\s*(表|Table|Tab\.?)\s*\d+[\.\-]?\d*[\.\-]?\d*\s/i;
// 参考文献条目:[1]、[2]、1.、1)
const REF_ITEM = /^\s*(\[\d+\]|\d+[\.\)、])/;

// ===================== XML 辅助 =====================

const parser = new DOMParser();
const serializer = new XMLSerializer();

function parseXml(text) { return parser.parseFromString(text, 'application/xml'); }
function serializeXml(doc) { return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + serializer.serializeToString(doc.documentElement); }

function W(doc, tag, attrs = {}) {
  const el = doc.createElementNS(W_NS, 'w:' + tag);
  for (const k in attrs) el.setAttributeNS(W_NS, 'w:' + k, String(attrs[k]));
  return el;
}
function findAllW(node, tag) {
  return Array.from(node.getElementsByTagNameNS(W_NS, tag));
}
function findFirstW(node, tag) {
  const list = node.getElementsByTagNameNS(W_NS, tag);
  return list.length ? list[0] : null;
}
function getOrCreateChild(parent, tag) {
  // 只在 parent 的直接子节点里找,不递归
  for (const c of parent.childNodes) {
    if (c.nodeType === 1 && c.localName === tag && c.namespaceURI === W_NS) return c;
  }
  const e = W(parent.ownerDocument, tag);
  parent.appendChild(e);
  return e;
}
function removeDirectChild(parent, tag) {
  for (const c of Array.from(parent.childNodes)) {
    if (c.nodeType === 1 && c.localName === tag && c.namespaceURI === W_NS) parent.removeChild(c);
  }
}
function pText(p) {
  // 收集段落所有 w:t 文本
  return findAllW(p, 't').map(t => t.textContent).join('');
}
function pStyleVal(p) {
  const pPr = findFirstW(p, 'pPr');
  if (!pPr) return null;
  const ps = findFirstW(pPr, 'pStyle');
  return ps ? ps.getAttributeNS(W_NS, 'val') : null;
}

// ===================== 段落分类 =====================

function classifyParagraph(p, idx, allParas, inRefSection) {
  // 返回:'h1' | 'h2' | 'h3' | 'special-h1' | 'fig-cap' | 'tbl-cap' | 'reference' | 'body' | 'toc' | 'skip'
  const styleId = pStyleVal(p);
  if (styleId) {
    if (/^TOC/i.test(styleId) || /目录/.test(styleId)) return 'toc';
    if (HEADING_STYLE_IDS[1].includes(styleId)) return 'h1';
    if (HEADING_STYLE_IDS[2].includes(styleId)) return 'h2';
    if (HEADING_STYLE_IDS[3].includes(styleId)) return 'h3';
    if (/Caption|题注|图题|表题/i.test(styleId)) {
      const t = pText(p).trim();
      if (TBL_CAP.test(t)) return 'tbl-cap';
      if (FIG_CAP.test(t)) return 'fig-cap';
    }
  }
  const txt = pText(p).trim();
  if (!txt) return 'body';

  // 特殊章节(摘要/参考文献/致谢/Abstract...)
  if (SPECIAL_HEADINGS.test(txt) && txt.length <= 15) return 'special-h1';

  // 图题、表题(在标题判断之前,避免短行被误判)
  if (txt.length <= 100) {
    if (FIG_CAP.test(txt)) return 'fig-cap';
    if (TBL_CAP.test(txt)) return 'tbl-cap';
  }

  // 启发式标题匹配
  if (NUM_H3.test(txt) && txt.length <= 40) return 'h3';
  if (NUM_H2.test(txt) && txt.length <= 40) return 'h2';
  if (NUM_H1.test(txt) && txt.length <= 40) return 'h1';

  // 在参考文献章节内 + 有编号格式 → 参考文献条目
  if (inRefSection && REF_ITEM.test(txt)) return 'reference';

  return 'body';
}

// 检测哪些段落处于"参考文献"章节内(从该特殊标题开始,到下一个 h1/special-h1 结束)
function markReferenceSection(paragraphs) {
  const inRef = new Array(paragraphs.length).fill(false);
  let active = false;
  for (let i = 0; i < paragraphs.length; i++) {
    const txt = pText(paragraphs[i]).trim();
    if (/^\s*(参考文献|References|Bibliography)\s*$/i.test(txt)) {
      active = true;
      continue;
    }
    if (active) {
      // 遇到下一个 h1/特殊章节就停止
      const styleId = pStyleVal(paragraphs[i]);
      const isNewH1 = (styleId && HEADING_STYLE_IDS[1].includes(styleId))
        || (SPECIAL_HEADINGS.test(txt) && txt.length <= 15 && !/参考文献|References/i.test(txt))
        || (NUM_H1.test(txt) && txt.length <= 40);
      if (isNewH1) { active = false; continue; }
      inRef[i] = true;
    }
  }
  return inRef;
}

// 剥离已有的章节号(用于自动编号)
function stripChapterNum(text, level) {
  text = text.trim();
  if (level === 'h1') {
    const m = NUM_H1.exec(text);
    if (m) return m[2].trim() || text;
  } else if (level === 'h2') {
    const m = NUM_H2.exec(text);
    if (m) return m[2].trim() || text;
  } else if (level === 'h3') {
    const m = NUM_H3.exec(text);
    if (m) return m[2].trim() || text;
  }
  return text;
}

// 把段落的文字内容整体替换为新文字(用于重写标题)
function setParagraphText(p, newText) {
  const doc = p.ownerDocument;
  // 移除所有现有 run 但保留 pPr
  const pPr = findFirstW(p, 'pPr');
  Array.from(p.childNodes).forEach(c => {
    if (c.nodeType === 1 && c.localName !== 'pPr') p.removeChild(c);
  });
  // 添加一个新 run
  const r = W(doc, 'r');
  const t = W(doc, 't');
  t.setAttribute('xml:space', 'preserve');
  t.textContent = newText;
  r.appendChild(t);
  p.appendChild(r);
}

// ===================== 段落 / 样式 格式构建 =====================

// 构造 line spacing 的 spacing 元素属性
function lineAttrs(line) {
  if (typeof line === 'string' && line.startsWith('pt-')) {
    const pt = parseFloat(line.slice(3));
    return { line: PT_T(pt), lineRule: 'exact' }; // 固定磅值
  }
  // 倍数:docx 的 line 单位是 1/240,1.5 倍 = 360
  return { line: Math.round(line * 240), lineRule: 'auto' };
}

// 给一个 w:pPr 写入段落级属性
function fillPPr(pPr, fmt) {
  const doc = pPr.ownerDocument;
  removeDirectChild(pPr, 'spacing');
  removeDirectChild(pPr, 'ind');
  removeDirectChild(pPr, 'jc');
  const spacing = W(doc, 'spacing', {
    ...lineAttrs(fmt.line),
    before: PT_T(fmt.before || 0),
    after:  PT_T(fmt.after  || 0),
  });
  pPr.appendChild(spacing);
  if (fmt.hangingIndent) {
    // 悬挂缩进(参考文献用):整段左移 N cm,首行回到 0
    pPr.appendChild(W(doc, 'ind', { left: CM(fmt.hangingIndent), hanging: CM(fmt.hangingIndent) }));
  } else if (fmt.firstIndent) {
    pPr.appendChild(W(doc, 'ind', { firstLineChars: fmt.firstIndent * 100, firstLine: fmt.firstIndent * fmt.size * 20 }));
  }
  if (fmt.jc) {
    pPr.appendChild(W(doc, 'jc', { val: fmt.jc }));
  }
}

// 给一个 w:rPr 写入字符级属性(供样式定义使用)
function fillRPr(rPr, fmt) {
  const doc = rPr.ownerDocument;
  removeDirectChild(rPr, 'rFonts');
  removeDirectChild(rPr, 'sz');
  removeDirectChild(rPr, 'szCs');
  removeDirectChild(rPr, 'b');
  removeDirectChild(rPr, 'bCs');
  rPr.appendChild(W(doc, 'rFonts', { ascii: fmt.enFont, hAnsi: fmt.enFont, eastAsia: fmt.cnFont, cs: fmt.enFont }));
  rPr.appendChild(W(doc, 'sz',   { val: HALF(fmt.size) }));
  rPr.appendChild(W(doc, 'szCs', { val: HALF(fmt.size) }));
  if (fmt.bold) {
    rPr.appendChild(W(doc, 'b'));
    rPr.appendChild(W(doc, 'bCs'));
  }
}

// ===================== 样式表(styles.xml)改造 =====================

// 按 numStyle / numSep 生成标题编号前缀
const H1_CN_NUM = ['零','一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','二十一','二十二','二十三','二十四','二十五'];
function formatHeadingNumber(level, h1, h2, h3, fmt) {
  const sep = fmt.numSep == null ? ' ' : fmt.numSep;
  if (level === 1) {
    if (fmt.numStyle === 'none') return '';
    if (fmt.numStyle === 'arabic') return `${h1}${sep}`;
    if (fmt.numStyle === 'chapter-en') return `Chapter ${h1}${sep}`;
    if (fmt.numStyle === 'cn-num-章') return `第${h1}章${sep}`;
    return `第${H1_CN_NUM[h1] || h1}章${sep}`; // cn-章 默认
  }
  if (level === 2) {
    if (fmt.numStyle === 'none') return '';
    if (fmt.numStyle === 'n-n') return `${h1}-${h2}${sep}`;
    return `${h1}.${h2}${sep}`;
  }
  if (level === 3) {
    if (fmt.numStyle === 'none') return '';
    if (fmt.numStyle === 'n-n-n') return `${h1}-${h2}-${h3}${sep}`;
    return `${h1}.${h2}.${h3}${sep}`;
  }
  return '';
}

// 在 styles.xml 中确保某个样式存在并应用目标格式
function ensureStyle(stylesDoc, styleId, styleName, fmt, basedOn = null) {
  const root = stylesDoc.documentElement;
  // 找现有样式
  let style = findAllW(root, 'style').find(s => s.getAttributeNS(W_NS, 'styleId') === styleId);
  if (!style) {
    style = W(stylesDoc, 'style', { type: 'paragraph', styleId });
    // 在文档样式默认值后追加
    root.appendChild(style);
    style.appendChild(W(stylesDoc, 'name', { val: styleName }));
    if (basedOn) style.appendChild(W(stylesDoc, 'basedOn', { val: basedOn }));
    style.appendChild(W(stylesDoc, 'qFormat'));
  }
  // 清旧的 pPr/rPr
  removeDirectChild(style, 'pPr');
  removeDirectChild(style, 'rPr');
  const pPr = W(stylesDoc, 'pPr');
  fillPPr(pPr, fmt);
  style.appendChild(pPr);
  const rPr = W(stylesDoc, 'rPr');
  fillRPr(rPr, fmt);
  style.appendChild(rPr);
  return style;
}

// ===================== 体检扫描 =====================

function scanIssues(paragraphs, classification, preset) {
  const issues = [];
  const counts = { h1: 0, h2: 0, h3: 0, body: 0, special: 0, figCap: 0, tblCap: 0, ref: 0 };
  let bodyNoIndent = 0;
  let multiSpace = 0, multiBlank = 0;
  let cnEnNoSpace = 0;
  let prevEmpty = false;
  paragraphs.forEach((p, idx) => {
    const cls = classification[idx];
    if (cls === 'h1') counts.h1++;
    else if (cls === 'h2') counts.h2++;
    else if (cls === 'h3') counts.h3++;
    else if (cls === 'special-h1') counts.special++;
    else if (cls === 'fig-cap') counts.figCap++;
    else if (cls === 'tbl-cap') counts.tblCap++;
    else if (cls === 'reference') counts.ref++;
    else counts.body++;

    const txt = pText(p);
    const trimmed = txt.trim();

    // 正文未首行缩进:检查 pPr/ind 的 firstLineChars/firstLine
    if (cls === 'body' && trimmed.length > 0) {
      const pPr = findFirstW(p, 'pPr');
      const ind = pPr ? findFirstW(pPr, 'ind') : null;
      const fl = ind ? (ind.getAttributeNS(W_NS, 'firstLineChars') || ind.getAttributeNS(W_NS, 'firstLine')) : null;
      if (!fl || parseInt(fl) === 0) bodyNoIndent++;
    }

    // 连续多空格
    if (/  +/.test(txt) || /　　+/.test(txt)) multiSpace++;
    // 中英文之间无空格(粗略检测)
    if (/[一-龥][A-Za-z]|[A-Za-z][一-龥]/.test(txt)) cnEnNoSpace++;

    // 连续空段
    if (trimmed === '' && prevEmpty) multiBlank++;
    prevEmpty = trimmed === '';
  });

  issues.push({ key: 'styles', sev: 'info', text:
    `识别到:${counts.h1} 个一级标题 · ${counts.h2} 个二级 · ${counts.h3} 个三级 · ${counts.special} 个特殊章节(摘要/参考文献/致谢) · ${counts.figCap} 个图题 · ${counts.tblCap} 个表题 · ${counts.ref} 条参考文献 · ${counts.body} 段正文`,
    fixable: false });
  issues.push({ key: 'apply-format', sev: 'warn', text: `所有段落的字体、字号、行距将统一应用"${preset.label || '自定义'}"格式`, fixable: true, checked: true });
  if (bodyNoIndent > 0) issues.push({ key: 'first-indent', sev: 'warn', text: `${bodyNoIndent} 段正文未首行缩进(将统一为缩进 ${preset.body.firstIndent} 字符)`, fixable: true, checked: true });
  if (multiSpace > 0) issues.push({ key: 'multi-space', sev: 'warn', text: `${multiSpace} 段含有连续多空格,可能是粘贴遗留`, fixable: true, checked: false });
  if (multiBlank > 0) issues.push({ key: 'multi-blank', sev: 'warn', text: `检测到 ${multiBlank} 处连续空段落`, fixable: true, checked: false });
  if (cnEnNoSpace > 0) issues.push({ key: 'cn-en-space', sev: 'info', text: `${cnEnNoSpace} 段中英文之间缺少空格(国标推荐添加)`, fixable: true, checked: false });

  return issues;
}

// ===================== 表格 / 页码处理 =====================

// 三线表 + 表内文字格式
function applyTableStyling(docDoc, tableFmt) {
  const tables = findAllW(docDoc.documentElement, 'tbl');
  tables.forEach(tbl => {
    // tblPr:三线表边框 + 居中
    const tblPr = getOrCreateChild(tbl, 'tblPr');
    if (tableFmt.threeLine) {
      removeDirectChild(tblPr, 'tblBorders');
      const tblBorders = W(docDoc, 'tblBorders');
      tblBorders.appendChild(W(docDoc, 'top',     { val: 'single', sz: 12, color: '000000' }));
      tblBorders.appendChild(W(docDoc, 'bottom',  { val: 'single', sz: 12, color: '000000' }));
      tblBorders.appendChild(W(docDoc, 'left',    { val: 'nil' }));
      tblBorders.appendChild(W(docDoc, 'right',   { val: 'nil' }));
      tblBorders.appendChild(W(docDoc, 'insideH', { val: 'nil' }));
      tblBorders.appendChild(W(docDoc, 'insideV', { val: 'nil' }));
      tblPr.appendChild(tblBorders);
    }
    if (tableFmt.center) {
      removeDirectChild(tblPr, 'jc');
      tblPr.appendChild(W(docDoc, 'jc', { val: 'center' }));
    }
    // 三线表:首行下边框单线
    const rows = findAllW(tbl, 'tr');
    if (tableFmt.threeLine && rows.length) {
      const firstRow = rows[0];
      findAllW(firstRow, 'tc').forEach(tc => {
        const tcPr = getOrCreateChild(tc, 'tcPr');
        removeDirectChild(tcPr, 'tcBorders');
        const tcBorders = W(docDoc, 'tcBorders');
        tcBorders.appendChild(W(docDoc, 'top',    { val: 'single', sz: 12, color: '000000' }));
        tcBorders.appendChild(W(docDoc, 'bottom', { val: 'single', sz: 6,  color: '000000' }));
        tcBorders.appendChild(W(docDoc, 'left',   { val: 'nil' }));
        tcBorders.appendChild(W(docDoc, 'right',  { val: 'nil' }));
        tcPr.appendChild(tcBorders);
      });
    }
    // 单元格文字字体字号
    if (tableFmt.cellCnFont || tableFmt.cellSize) {
      findAllW(tbl, 'r').forEach(r => {
        const rPr = getOrCreateChild(r, 'rPr');
        removeDirectChild(rPr, 'rFonts');
        removeDirectChild(rPr, 'sz');
        removeDirectChild(rPr, 'szCs');
        rPr.appendChild(W(docDoc, 'rFonts', {
          ascii: tableFmt.cellEnFont || 'Times New Roman',
          hAnsi: tableFmt.cellEnFont || 'Times New Roman',
          eastAsia: tableFmt.cellCnFont || '宋体',
        }));
        rPr.appendChild(W(docDoc, 'sz',   { val: HALF(tableFmt.cellSize || 10.5) }));
        rPr.appendChild(W(docDoc, 'szCs', { val: HALF(tableFmt.cellSize || 10.5) }));
      });
    }
  });
}

// 修改现有页脚中的页码字号
async function applyPageNumberStyling(zip, pageNumFmt) {
  if (!pageNumFmt || !pageNumFmt.enabled) return;
  // 遍历 word/footer*.xml
  const footerFiles = Object.keys(zip.files).filter(n => /^word\/footer\d*\.xml$/.test(n));
  for (const name of footerFiles) {
    const xml = await zip.file(name).async('string');
    const doc = parseXml(xml);
    // 只调整字体字号(对齐通常已由模板设定,改动风险大)
    findAllW(doc.documentElement, 'r').forEach(r => {
      const rPr = getOrCreateChild(r, 'rPr');
      removeDirectChild(rPr, 'rFonts');
      removeDirectChild(rPr, 'sz');
      removeDirectChild(rPr, 'szCs');
      rPr.appendChild(W(doc, 'rFonts', { ascii: 'Times New Roman', hAnsi: 'Times New Roman', eastAsia: '宋体' }));
      rPr.appendChild(W(doc, 'sz',   { val: HALF(pageNumFmt.size) }));
      rPr.appendChild(W(doc, 'szCs', { val: HALF(pageNumFmt.size) }));
    });
    zip.file(name, serializeXml(doc));
  }
}

// ===================== 应用格式 =====================

function applyFormatting(state, options) {
  const { docDoc, stylesDoc, settingsDoc, paragraphs, classification } = state;
  const { preset, autoNum, updateToc, fixSpace, cnEnSpace, fixBlank } = options;

  // 1) 在 styles.xml 写入目标样式
  ensureStyle(stylesDoc, 'Normal',        '正文',     preset.body);
  ensureStyle(stylesDoc, 'Heading1',      '标题 1',   preset.heading1, 'Normal');
  ensureStyle(stylesDoc, 'Heading2',      '标题 2',   preset.heading2, 'Normal');
  ensureStyle(stylesDoc, 'Heading3',      '标题 3',   preset.heading3, 'Normal');
  if (preset.figureCaption) ensureStyle(stylesDoc, 'FigureCaption', '图题', preset.figureCaption, 'Normal');
  if (preset.tableCaption)  ensureStyle(stylesDoc, 'TableCaption',  '表题', preset.tableCaption,  'Normal');
  if (preset.reference)     ensureStyle(stylesDoc, 'Reference',     '参考文献', preset.reference, 'Normal');

  // 2) 计数器
  let h1Idx = 0, h2Idx = 0, h3Idx = 0;

  // 3) 遍历段落:设 pStyle、剥离冲突格式、可能改写文字
  paragraphs.forEach((p, idx) => {
    const cls = classification[idx];
    if (cls === 'toc' || cls === 'skip') return;

    let targetStyle = 'Normal';
    if (cls === 'h1' || cls === 'special-h1') targetStyle = 'Heading1';
    else if (cls === 'h2') targetStyle = 'Heading2';
    else if (cls === 'h3') targetStyle = 'Heading3';
    else if (cls === 'fig-cap') targetStyle = 'FigureCaption';
    else if (cls === 'tbl-cap') targetStyle = 'TableCaption';
    else if (cls === 'reference') targetStyle = 'Reference';

    const pPr = getOrCreateChild(p, 'pPr');
    removeDirectChild(pPr, 'pStyle');
    const ps = W(docDoc, 'pStyle', { val: targetStyle });
    pPr.insertBefore(ps, pPr.firstChild);
    removeDirectChild(pPr, 'spacing');
    removeDirectChild(pPr, 'ind');
    removeDirectChild(pPr, 'jc');

    findAllW(p, 'rPr').forEach(rPr => {
      removeDirectChild(rPr, 'rFonts');
      removeDirectChild(rPr, 'sz');
      removeDirectChild(rPr, 'szCs');
    });

    // 自动编号:重写标题文字(图题/表题不动,因为编号常关联章节,改动风险高)
    if (autoNum) {
      if (cls === 'h1') {
        h1Idx++; h2Idx = 0; h3Idx = 0;
        const title = stripChapterNum(pText(p), 'h1');
        setParagraphText(p, formatHeadingNumber(1, h1Idx, 0, 0, preset.heading1) + title);
      } else if (cls === 'special-h1') {
        h2Idx = 0; h3Idx = 0;
      } else if (cls === 'h2') {
        h2Idx++; h3Idx = 0;
        const title = stripChapterNum(pText(p), 'h2');
        setParagraphText(p, formatHeadingNumber(2, h1Idx, h2Idx, 0, preset.heading2) + title);
      } else if (cls === 'h3') {
        h3Idx++;
        const title = stripChapterNum(pText(p), 'h3');
        setParagraphText(p, formatHeadingNumber(3, h1Idx, h2Idx, h3Idx, preset.heading3) + title);
      }
    }

    if (fixSpace || cnEnSpace) {
      findAllW(p, 't').forEach(t => {
        let s = t.textContent;
        if (fixSpace) s = s.replace(/ {2,}/g, ' ').replace(/　{2,}/g, '　');
        if (cnEnSpace) {
          s = s.replace(/([一-龥])([A-Za-z0-9])/g, '$1 $2')
               .replace(/([A-Za-z0-9])([一-龥])/g, '$1 $2');
        }
        t.textContent = s;
      });
    }
  });

  // 4) 表格样式
  if (preset.table) applyTableStyling(docDoc, preset.table);

  // 4) 移除连续空段
  if (fixBlank) {
    let prevEmpty = false;
    Array.from(paragraphs).forEach(p => {
      const empty = pText(p).trim() === '';
      if (empty && prevEmpty) p.parentNode.removeChild(p);
      prevEmpty = empty;
    });
  }

  // 5) 页边距(sectPr → pgMar)
  const sectPr = findFirstW(docDoc.documentElement, 'sectPr');
  if (sectPr) {
    removeDirectChild(sectPr, 'pgMar');
    sectPr.appendChild(W(docDoc, 'pgMar', {
      top: CM(preset.page.top), bottom: CM(preset.page.bottom),
      left: CM(preset.page.left), right: CM(preset.page.right),
      header: 720, footer: 720, gutter: 0,
    }));
  }

  // 6) 设置目录自动更新
  if (updateToc && settingsDoc) {
    const root = settingsDoc.documentElement;
    removeDirectChild(root, 'updateFields');
    root.appendChild(W(settingsDoc, 'updateFields', { val: 'true' }));
  }
}

// ===================== 加载 / 打包 =====================

async function loadDocx(file) {
  const zip = await JSZip.loadAsync(file);
  const docXml = await zip.file('word/document.xml').async('string');
  const stylesXml = (zip.file('word/styles.xml') ? await zip.file('word/styles.xml').async('string') : '<?xml version="1.0"?><w:styles xmlns:w="' + W_NS + '"/>');
  const settingsXml = (zip.file('word/settings.xml') ? await zip.file('word/settings.xml').async('string') : null);
  const docDoc = parseXml(docXml);
  const stylesDoc = parseXml(stylesXml);
  const settingsDoc = settingsXml ? parseXml(settingsXml) : null;
  const paragraphs = findAllW(docDoc.documentElement, 'p');
  return { zip, docDoc, stylesDoc, settingsDoc, paragraphs };
}

async function packDocx(state, options) {
  const { zip, docDoc, stylesDoc, settingsDoc } = state;
  zip.file('word/document.xml', serializeXml(docDoc));
  zip.file('word/styles.xml', serializeXml(stylesDoc));
  if (settingsDoc) zip.file('word/settings.xml', serializeXml(settingsDoc));
  if (options && options.preset && options.preset.pageNumber) {
    await applyPageNumberStyling(zip, options.preset.pageNumber);
  }
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

// ===================== UI =====================

let tfState = null;
let tfFile = null;

const $ = id => document.getElementById(id);

// 上传
function bindUpload() {
  const drop = $('tf-drop');
  const inp = $('tf-file');
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('dragover'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
  drop.addEventListener('drop', e => {
    e.preventDefault(); drop.classList.remove('dragover');
    if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
  });
  inp.addEventListener('change', () => { if (inp.files.length) handleFile(inp.files[0]); });
}

async function handleFile(f) {
  if (!/\.docx$/i.test(f.name)) {
    $('tf-load-info').style.display = 'block';
    $('tf-load-info').className = 'error';
    $('tf-load-info').textContent = '仅支持 .docx 格式。.doc 请先在 Word 中另存为 .docx。';
    return;
  }
  tfFile = f;
  $('tf-load-info').style.display = 'block';
  $('tf-load-info').className = 'info';
  $('tf-load-info').textContent = '正在解析文档...';
  try {
    tfState = await loadDocx(f);
    const inRef = markReferenceSection(tfState.paragraphs);
    tfState.classification = tfState.paragraphs.map((p, i) => classifyParagraph(p, i, tfState.paragraphs, inRef[i]));
    const tblCount = findAllW(tfState.docDoc.documentElement, 'tbl').length;
    $('tf-load-info').textContent = `已载入:${f.name}(${(f.size/1024).toFixed(1)} KB,共 ${tfState.paragraphs.length} 段,${tblCount} 张表格)`;
    $('tf-step2').style.display = 'block';
    $('tf-step3').style.display = 'block';
    refreshDetail();
    refreshScan();
  } catch (e) {
    $('tf-load-info').className = 'error';
    $('tf-load-info').textContent = '解析失败:' + e.message + '。请确认文件未损坏。';
  }
}

// 详细格式设置面板
function refreshDetail() {
  const presetKey = $('tf-preset').value;
  const body = $('tf-detail-body');
  if (presetKey !== 'custom') {
    const p = PRESETS[presetKey];
    body.innerHTML = `
      <p style="color:#666;font-size:13px">当前预设的具体参数(只读,切换为"自定义"可调整):</p>
      ${renderFmtSummary('正文', p.body)}
      ${renderFmtSummary('一级标题(章)', p.heading1)}
      ${renderFmtSummary('二级标题', p.heading2)}
      ${renderFmtSummary('三级标题', p.heading3)}
      ${renderFmtSummary('图题', p.figureCaption)}
      ${renderFmtSummary('表题', p.tableCaption)}
      ${renderFmtSummary('参考文献', p.reference)}
      <div class="tf-fmt-block"><h4>表格样式</h4><div style="font-size:13px;color:#444">${p.table.threeLine?'三线表':'保留原边框'}${p.table.center?' · 居中':''} · 单元格 ${p.table.cellCnFont} ${p.table.cellSize}pt</div></div>
      <div class="tf-fmt-block"><h4>页码</h4><div style="font-size:13px;color:#444">${p.pageNumber.enabled?'位置 '+{bc:'页脚居中',br:'页脚右'}[p.pageNumber.position]+' · '+p.pageNumber.size+'pt':'不修改'}</div></div>
      <div class="tf-fmt-block"><h4>页边距</h4><div style="font-size:13px;color:#444">上 ${p.page.top}cm · 下 ${p.page.bottom}cm · 左 ${p.page.left}cm · 右 ${p.page.right}cm</div></div>
    `;
  } else {
    body.innerHTML = renderCustomForm();
  }
}

function renderFmtSummary(label, f) {
  if (!f) return '';
  const line = typeof f.line === 'string' ? f.line.replace('pt-', '') + ' 磅(固定)' : f.line + ' 倍行距';
  const num = f.numStyle ? ` · 编号 "${({['cn-章']:'第一章',['cn-num-章']:'第1章',['chapter-en']:'Chapter 1',arabic:'1','n.n':'1.1','n-n':'1-1','n.n.n':'1.1.1','n-n-n':'1-1-1',none:'无'})[f.numStyle] || f.numStyle}"` : '';
  return `<div class="tf-fmt-block"><h4>${label}</h4>
    <div style="font-size:13px;color:#444">
      ${f.cnFont} / ${f.enFont} · ${f.size}pt · ${f.bold?'加粗':'常规'} · ${line} ·
      ${{both:'两端对齐',center:'居中',left:'左对齐',right:'右对齐'}[f.jc]||''}
      ${f.firstIndent?' · 首行缩进 '+f.firstIndent+' 字符':''}
      ${f.hangingIndent?' · 悬挂缩进 '+f.hangingIndent+' cm':''}
      ${num}
    </div></div>`;
}

function renderCustomForm() {
  const fontOpt = (list, sel) => list.map(f => `<option value="${f}" ${f===sel?'selected':''}>${f}</option>`).join('');
  const sizeOpt = sel => [42,36,26,24,22,18,16,15,14,12,10.5,9,7.5].map(pt =>
    `<option value="${pt}" ${pt===sel?'selected':''}>${(CN_SIZES.find(c=>c.pt===pt)||{}).name||pt+'pt'}(${pt}pt)</option>`).join('');
  const lineOpt = sel => [
    ['1','单倍'],['1.25','1.25 倍'],['1.5','1.5 倍'],['1.75','1.75 倍'],['2','2 倍'],
    ['pt-18','固定 18 磅'],['pt-20','固定 20 磅'],['pt-22','固定 22 磅'],['pt-24','固定 24 磅']
  ].map(([v,n]) => `<option value="${v}" ${String(sel)===v?'selected':''}>${n}</option>`).join('');
  const jcOpt = sel => [['both','两端对齐'],['left','左对齐'],['center','居中'],['right','右对齐']]
    .map(([v,n]) => `<option value="${v}" ${v===sel?'selected':''}>${n}</option>`).join('');

  // 标题编号样式选项
  const numH1Opt = sel => [['cn-章','第一章'],['cn-num-章','第1章'],['chapter-en','Chapter 1'],['arabic','1'],['none','无编号']]
    .map(([v,n]) => `<option value="${v}" ${v===sel?'selected':''}>${n}</option>`).join('');
  const numHnOpt = (sel, lvl) => {
    const opts = lvl===2 ? [['n.n','1.1'],['n-n','1-1'],['none','无编号']]
                          : [['n.n.n','1.1.1'],['n-n-n','1-1-1'],['none','无编号']];
    return opts.map(([v,n]) => `<option value="${v}" ${v===sel?'selected':''}>${n}</option>`).join('');
  };
  const sepOpt = sel => [[' ','半角空格'],['　','全角空格'],['. ','点+空格'],['',  '无分隔']]
    .map(([v,n]) => `<option value="${JSON.stringify(v).slice(1,-1)}" ${v===sel?'selected':''}>${n}</option>`).join('');

  const fontBlock = (key, label, f) => `
    <div class="tf-fmt-row">
      <label>中文字体:<select data-f="cnFont">${fontOpt(CN_FONTS, f.cnFont)}</select></label>
      <label>西文字体:<select data-f="enFont">${fontOpt(EN_FONTS, f.enFont)}</select></label>
      <label>字号:<select data-f="size">${sizeOpt(f.size)}</select></label>
      <label><input type="checkbox" data-f="bold" ${f.bold?'checked':''}>加粗</label>
    </div>
    <div class="tf-fmt-row">
      <label>行距:<select data-f="line">${lineOpt(f.line)}</select></label>
      <label>对齐:<select data-f="jc">${jcOpt(f.jc)}</select></label>
      <label>段前:<input type="number" data-f="before" value="${f.before||0}" min="0" max="100">pt</label>
      <label>段后:<input type="number" data-f="after" value="${f.after||0}" min="0" max="100">pt</label>
    </div>`;

  const headingBlock = (key, label, f, level) => `
    <details class="tf-fmt-block" data-key="${key}" open>
      <summary><h4 style="display:inline">${label}</h4></summary>
      ${fontBlock(key, label, f)}
      <div class="tf-fmt-row">
        <label>编号样式:<select data-f="numStyle">${level===1?numH1Opt(f.numStyle):numHnOpt(f.numStyle,level)}</select></label>
        <label>编号与标题间分隔:<select data-f="numSep">${sepOpt(f.numSep)}</select></label>
      </div>
    </details>`;

  const bodyBlock = (f) => `
    <details class="tf-fmt-block" data-key="body" open>
      <summary><h4 style="display:inline">正文</h4></summary>
      ${fontBlock('body','正文',f)}
      <div class="tf-fmt-row">
        <label>首行缩进:<input type="number" data-f="firstIndent" value="${f.firstIndent||2}" min="0" max="4" step="0.5">字符</label>
      </div>
    </details>`;

  const captionBlock = (key, label, f) => `
    <details class="tf-fmt-block" data-key="${key}">
      <summary><h4 style="display:inline">${label}</h4></summary>
      ${fontBlock(key, label, f)}
    </details>`;

  const refBlock = (f) => `
    <details class="tf-fmt-block" data-key="reference">
      <summary><h4 style="display:inline">参考文献</h4></summary>
      ${fontBlock('reference','参考文献',f)}
      <div class="tf-fmt-row">
        <label>悬挂缩进:<input type="number" data-f="hangingIndent" value="${f.hangingIndent||0.74}" min="0" max="3" step="0.01">cm
        <small style="color:#888">(0 = 不悬挂)</small></label>
      </div>
    </details>`;

  const seed = PRESETS.ug;
  return `
    <p style="color:#666;font-size:13px">点击各模块标题展开/收起。所有段落会按此设置统一应用。</p>
    ${bodyBlock(seed.body)}
    ${headingBlock('heading1','一级标题(章)', seed.heading1, 1)}
    ${headingBlock('heading2','二级标题',     seed.heading2, 2)}
    ${headingBlock('heading3','三级标题',     seed.heading3, 3)}
    ${captionBlock('figureCaption','图题(图 1-1 标题)', seed.figureCaption)}
    ${captionBlock('tableCaption', '表题(表 1-1 标题)', seed.tableCaption)}
    ${refBlock(seed.reference)}

    <details class="tf-fmt-block" data-key="table">
      <summary><h4 style="display:inline">表格样式</h4></summary>
      <div class="tf-fmt-row">
        <label><input type="checkbox" data-f="threeLine" ${seed.table.threeLine?'checked':''}>使用三线表(上下粗线 + 表头横线)</label>
        <label><input type="checkbox" data-f="center" ${seed.table.center?'checked':''}>表格居中</label>
      </div>
      <div class="tf-fmt-row">
        <label>单元格中文字体:<select data-f="cellCnFont">${fontOpt(CN_FONTS, seed.table.cellCnFont)}</select></label>
        <label>单元格西文字体:<select data-f="cellEnFont">${fontOpt(EN_FONTS, seed.table.cellEnFont)}</select></label>
        <label>单元格字号:<select data-f="cellSize">${sizeOpt(seed.table.cellSize)}</select></label>
      </div>
    </details>

    <details class="tf-fmt-block" data-key="pageNumber">
      <summary><h4 style="display:inline">页码</h4></summary>
      <div class="tf-fmt-row">
        <label><input type="checkbox" data-f="enabled" ${seed.pageNumber.enabled?'checked':''}>调整现有页脚的页码字号</label>
        <label>位置参考:<select data-f="position">
          <option value="bc" ${seed.pageNumber.position==='bc'?'selected':''}>页脚居中</option>
          <option value="br" ${seed.pageNumber.position==='br'?'selected':''}>页脚右</option>
        </select></label>
        <label>字号:<select data-f="size">${sizeOpt(seed.pageNumber.size)}</select></label>
      </div>
      <p style="font-size:12px;color:#888;margin-top:6px">注:本工具只调整已有页脚的字号,不会新建页脚。若文档没有页码,请在 Word/WPS 中添加。</p>
    </details>

    <details class="tf-fmt-block" data-page-section open>
      <summary><h4 style="display:inline">页边距(cm)</h4></summary>
      <div class="tf-fmt-row">
        <label>上:<input type="number" data-page="top"    value="${seed.page.top}" step="0.1" min="0" max="5"></label>
        <label>下:<input type="number" data-page="bottom" value="${seed.page.bottom}" step="0.1" min="0" max="5"></label>
        <label>左:<input type="number" data-page="left"   value="${seed.page.left}" step="0.1" min="0" max="5"></label>
        <label>右:<input type="number" data-page="right"  value="${seed.page.right}" step="0.1" min="0" max="5"></label>
      </div>
    </details>`;
}

function collectCustomPreset() {
  const out = {
    label: '自定义', page: {},
    body: {}, heading1: {}, heading2: {}, heading3: {},
    figureCaption: {}, tableCaption: {}, reference: {},
    table: {}, pageNumber: {},
  };
  $('tf-detail-body').querySelectorAll('.tf-fmt-block').forEach(blk => {
    // 页边距块
    if (blk.hasAttribute('data-page-section')) {
      blk.querySelectorAll('[data-page]').forEach(inp => out.page[inp.dataset.page] = parseFloat(inp.value));
      return;
    }
    const key = blk.dataset.key;
    if (!key || !out[key]) return;
    blk.querySelectorAll('[data-f]').forEach(el => {
      const f = el.dataset.f;
      let v;
      if (el.type === 'checkbox') v = el.checked;
      else if (el.type === 'number') v = parseFloat(el.value);
      else v = el.value;
      // size 类字段始终用数字
      if (['size','cellSize','firstIndent','hangingIndent','before','after'].includes(f)) v = parseFloat(el.value);
      // line:支持 'pt-20' 字符串或数字字符串
      if (f === 'line') v = /^pt-/.test(el.value) ? el.value : parseFloat(el.value);
      out[key][f] = v;
    });
  });
  return out;
}

function currentPreset() {
  const key = $('tf-preset').value;
  if (key === 'custom') return collectCustomPreset();
  return PRESETS[key];
}

function refreshScan() {
  if (!tfState) return;
  const preset = currentPreset();
  const issues = scanIssues(tfState.paragraphs, tfState.classification, preset);
  const head = issues.find(i => i.key === 'styles');
  $('tf-scan').innerHTML = head ? head.text : '';
  const body = $('tf-issues');
  body.innerHTML = '';
  issues.filter(i => i.fixable).forEach(i => {
    const div = document.createElement('label');
    div.className = 'tf-issue';
    div.innerHTML = `<input type="checkbox" data-key="${i.key}" ${i.checked?'checked':''}><span class="sev-${i.sev}">${i.text}</span>`;
    body.appendChild(div);
  });
}

$('tf-preset').addEventListener('change', () => { refreshDetail(); refreshScan(); });

// 监听自定义表单变化,实时刷新体检
document.addEventListener('input', e => {
  if (e.target.closest && e.target.closest('#tf-detail-body')) refreshScan();
});

// 执行
$('tf-run').addEventListener('click', async () => {
  if (!tfState) return;
  const issueChecks = {};
  $('tf-issues').querySelectorAll('input[type="checkbox"]').forEach(cb => {
    issueChecks[cb.dataset.key] = cb.checked;
  });
  const options = {
    preset: currentPreset(),
    autoNum: $('tf-auto-num').checked,
    updateToc: $('tf-update-toc').checked && issueChecks['apply-format'] !== false,
    fixSpace: !!issueChecks['multi-space'] || $('tf-fix-space').checked,
    cnEnSpace: !!issueChecks['cn-en-space'] || $('tf-cn-en-space').checked,
    fixBlank: !!issueChecks['multi-blank'],
  };
  $('tf-result').innerHTML = '<div class="info">正在处理...</div>';
  try {
    // 重新载入(因为之前的 docDoc 可能被前一次操作改过)
    tfState = await loadDocx(tfFile);
    const inRef = markReferenceSection(tfState.paragraphs);
    tfState.classification = tfState.paragraphs.map((p, i) => classifyParagraph(p, i, tfState.paragraphs, inRef[i]));
    applyFormatting(tfState, options);
    const blob = await packDocx(tfState, options);
    const url = URL.createObjectURL(blob);
    const outName = tfFile.name.replace(/\.docx$/i, '') + '_已修改.docx';
    $('tf-result').innerHTML = `<div class="success">处理完成,大小 ${(blob.size/1024).toFixed(1)} KB
      <br><a class="download-link" href="${url}" download="${outName}">下载修改后的论文</a>
      <br><small style="color:#666;margin-top:8px;display:inline-block">打开后 Word/WPS 会询问是否更新目录,点"是"即可。</small></div>`;
  } catch (e) {
    console.error(e);
    $('tf-result').innerHTML = `<div class="error">处理失败:${e.message}</div>`;
  }
});

bindUpload();

})();

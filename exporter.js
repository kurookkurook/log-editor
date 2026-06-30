function exportHtml(viewer, baseFileName = "conversation") {
  const html = `
<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<title>${escapeXml(baseFileName)}</title>
<style>
${getCurrentCss()}
</style>
</head>
<body>
${viewer.outerHTML}
</body>
</html>
`;
  downloadFile(`${baseFileName}.html`, html, "text/html");
}

function exportPng(viewer, options, baseFileName = "conversation") {
  if (options.pngMode === "single") exportSinglePng(viewer, baseFileName);
  else exportPagedPng(viewer, options, baseFileName);
}

function exportSinglePng(viewer, baseFileName = "conversation") {
  html2canvas(viewer, { backgroundColor: null, scale: 2 }).then(canvas => {
    downloadCanvas(canvas, `${baseFileName}.png`);
  });
}

function exportPagedPng(viewer, options, baseFileName = "conversation") {
  let pages = [...viewer.querySelectorAll(".export-page")];

  if (pages.length === 0) {
    const temp = document.createElement("div");
    temp.style.position = "absolute";
    temp.style.left = "-99999px";
    temp.className = "viewer-paged";

    renderPagedMessages(collectMessagesFromViewer(viewer), temp, options);
    document.body.appendChild(temp);
    pages = [...temp.querySelectorAll(".export-page")];
    capturePagesAsPng(pages, () => temp.remove(), baseFileName);
  } else {
    capturePagesAsPng(pages, undefined, baseFileName);
  }
}

function capturePagesAsPng(pages, afterDone, baseFileName = "conversation") {
  let completed = 0;

  pages.forEach((page, index) => {
    html2canvas(page, { backgroundColor: null, scale: 2 }).then(canvas => {
      downloadCanvas(canvas, `${baseFileName}-${index + 1}.png`);
      completed += 1;
      if (completed === pages.length && afterDone) afterDone();
    });
  });
}

function exportPdf(viewer, options, baseFileName = "conversation") {
  let htmlContent = "";

  if (viewer.classList.contains("viewer-paged")) {
    htmlContent = viewer.outerHTML;
  } else {
    const temp = document.createElement("div");
    temp.className = "viewer-paged";
    renderPagedMessages(collectMessagesFromViewer(viewer), temp, options);
    htmlContent = temp.outerHTML;
  }

  const pageSize = getPageSize(options);
  const printWindow = window.open("", "_blank");

  printWindow.document.write(`
<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<title>${escapeXml(baseFileName)}</title>
<style>
${getCurrentCss()}
body { margin: 0; background: white; }
#viewer, .viewer-paged { margin: 0; display: block; }
.export-page {
  width: ${pageSize.width}px !important;
  height: ${pageSize.height}px !important;
  box-shadow: none !important;
  page-break-after: always;
  break-after: page;
}
@page {
  size: ${pageSize.width}px ${pageSize.height}px;
  margin: 0;
}
</style>
</head>
<body>
${htmlContent}
</body>
</html>
`);

  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

async function exportEpub(viewer, options, baseFileName = "conversation") {
  if (typeof JSZip === "undefined") {
    alert("EPUB 생성을 위한 JSZip 라이브러리를 불러오지 못했습니다.");
    return;
  }

  const messages = collectMessagesFromViewer(viewer);
  if (messages.length === 0) {
    alert("EPUB으로 저장할 대화가 없습니다.");
    return;
  }

  const zip = new JSZip();
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });

  zip.folder("META-INF").file("container.xml", `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`);

  const oebps = zip.folder("OEBPS");
  const title = baseFileName;
  const uid = `log-${Date.now()}`;

  oebps.file("content.opf", createEpubOpf(title, uid));
  oebps.file("nav.xhtml", createEpubNav(title));
  oebps.file("style.css", createEpubCss(options));
  oebps.file("chapter1.xhtml", createEpubChapter(messages, title, options));

  const blob = await zip.generateAsync({
    type: "blob",
    mimeType: "application/epub+zip",
    compression: "DEFLATE"
  });

  downloadBlob(blob, `${baseFileName}.epub`);
}

function createEpubOpf(title, uid) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">${escapeXml(uid)}</dc:identifier>
    <dc:title>${escapeXml(title)}</dc:title>
    <dc:language>ko</dc:language>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="css" href="style.css" media-type="text/css"/>
    <item id="chapter1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter1"/>
  </spine>
</package>`;
}

function createEpubNav(title) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="ko">
<head><title>${escapeXml(title)}</title></head>
<body>
  <nav epub:type="toc">
    <h1>${escapeXml(title)}</h1>
    <ol><li><a href="chapter1.xhtml">본문</a></li></ol>
  </nav>
</body>
</html>`;
}

function createEpubChapter(messages, title, options) {
  const bodyHtml = messages.map(message => {
    const color = options.characterColors[message.speaker] || "inherit";
    return `
<section class="message">
  <header class="message-header">
    <span class="speaker-name" style="color:${color};">${escapeXml(message.speaker)}</span>
    ${options.showTime && message.datetime ? `<span class="message-time"> · ${escapeXml(message.datetime)}</span>` : ""}
  </header>
  <div class="message-body">${formatEpubBody(message.body, options)}</div>
</section>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" lang="ko">
<head>
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body><main>${bodyHtml}</main></body>
</html>`;
}

function createEpubCss(options) {
  const bodyColor = options.textColor === "white" ? "#ffffff" : "#000000";
  const actionColor = options.textColor === "white" ? "#cccccc" : "#555555";
  const actualNameSize = getActualNameSize(options);

  return `
body {
  background: ${options.backgroundColor};
  color: ${bodyColor};
  font-family: ${options.font};
  font-size: ${options.fontSize}px;
  line-height: ${options.lineHeight};
  letter-spacing: ${options.letterSpacing}px;
  padding: ${options.paddingY}px ${options.paddingX}px;
}
.message {
  padding: ${options.messageGap}px 0;
  ${options.showDivider ? `border-bottom: ${options.dividerWidth}px solid ${options.dividerColor};` : ""}
}
.message-header { margin-bottom: ${options.nameBodyGap}px; }
.speaker-name { font-weight: 700; font-size: ${actualNameSize}px; }
.message-time { opacity: 0.6; font-size: ${options.timeSize}px; }
.message-body { white-space: pre-wrap; }
.mention-name { font-weight: 700; }
.action { color: ${actionColor}; }
`;
}

function formatEpubBody(body, options) {
  let raw = body;
  if (options.replaceEllipsis) {
    raw = raw.replace(/\.{3,}/g, match => "…".repeat(Math.ceil(match.length / 3)));
  }

  let text = escapeXml(raw);

  text = text.replace(/@\[([^:\]]+):[^\]]+\]/g, (_, name) => {
    if (options.showMention === false) return "";
    const cleanName = normalizeName(name);
    const color = options.characterColors[cleanName] || "inherit";
    return `<strong class="mention-name" style="color:${color};">@${escapeXml(cleanName)}</strong>`;
  });

  text = text.replace(/\((.*?)\)/g, `<span class="action">($1)</span>`);
  return text;
}

function collectMessagesFromViewer(viewer) {
  return [...viewer.querySelectorAll(".message")].map(article => ({
    speaker: article.dataset.speaker || "",
    datetime: article.dataset.datetime || "",
    body: article.dataset.body || "",
    mentions: []
  }));
}

function downloadCanvas(canvas, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function getCurrentCss() {
  return [...document.styleSheets]
    .map(sheet => {
      try { return [...sheet.cssRules].map(rule => rule.cssText).join("\n"); }
      catch { return ""; }
    })
    .join("\n");
}

function escapeXml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

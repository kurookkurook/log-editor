function renderCharacterSelector(characters, characterList, characterColors, onChange) {
  characterList.innerHTML = "";

  characters.forEach((name, index) => {
    if (!characterColors[name]) characterColors[name] = getDefaultColor(index);

    const item = document.createElement("label");
    item.className = "character-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = name;
    checkbox.addEventListener("change", onChange);

    const nameSpan = document.createElement("span");
    nameSpan.textContent = name;

    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.value = characterColors[name];
    colorInput.addEventListener("input", () => {
      characterColors[name] = colorInput.value;
      onChange();
    });

    item.appendChild(checkbox);
    item.appendChild(nameSpan);
    item.appendChild(colorInput);
    characterList.appendChild(item);
  });
}

function renderMessages(messages, viewer, options) {
  viewer.innerHTML = "";
  viewer.className = "";

  if (options.viewMode === "paged") renderPagedMessages(messages, viewer, options);
  else renderContinuousMessages(messages, viewer, options);
}

function renderContinuousMessages(messages, viewer, options) {
  viewer.classList.add("viewer-continuous");
  applyContainerStyle(viewer, options);
  viewer.style.maxWidth = `${options.continuousWidth}px`;

  if (messages.length === 0) {
    viewer.innerHTML = `<p class="empty">표시할 대화가 없습니다.</p>`;
    return;
  }

  messages.forEach(message => viewer.appendChild(createMessageElement(message, options)));
}

function renderPagedMessages(messages, viewer, options) {
  viewer.classList.add("viewer-paged");

  if (messages.length === 0) {
    const emptyPage = createPageElement(options);
    emptyPage.innerHTML = `<p class="empty">표시할 대화가 없습니다.</p>`;
    viewer.appendChild(emptyPage);
    applyPageNumbers(viewer, options);
    return;
  }

  const pageSize = getPageSize(options);
  let page = createPageElement(options);
  viewer.appendChild(page);

  messages.forEach(message => {
    const messageElement = createMessageElement(message, options);
    page.appendChild(messageElement);

    if (page.scrollHeight > pageSize.height) {
      page.removeChild(messageElement);
      page = createPageElement(options);
      viewer.appendChild(page);
      page.appendChild(messageElement);
    }
  });

  applyPageNumbers(viewer, options);
}

function createPageElement(options) {
  const pageSize = getPageSize(options);
  const page = document.createElement("section");
  page.className = "export-page";
  page.style.width = `${pageSize.width}px`;
  page.style.height = `${pageSize.height}px`;
  applyContainerStyle(page, options);
  return page;
}

function applyContainerStyle(element, options) {
  element.style.fontFamily = options.font;
  element.style.backgroundColor = options.backgroundColor;
  element.style.padding = `${options.paddingY}px ${options.paddingX}px`;
  element.style.letterSpacing = `${options.letterSpacing}px`;
  element.classList.toggle("text-white", options.textColor === "white");
  element.classList.toggle("text-black", options.textColor === "black");
}

function createMessageElement(message, options) {
  const article = document.createElement("article");
  article.className = "message";
  article.dataset.speaker = message.speaker;
  article.dataset.datetime = message.datetime;
  article.dataset.body = message.body;
  article.style.padding = `${options.messageGap}px 0`;

  article.style.borderBottom = options.showDivider
    ? `${options.dividerWidth}px solid ${options.dividerColor}`
    : "none";

  const header = document.createElement("div");
  header.className = "message-header";
  header.style.marginBottom = `${options.nameBodyGap}px`;

  const speaker = document.createElement("span");
  speaker.className = "speaker-name";
  speaker.textContent = message.speaker;
  speaker.style.color = options.characterColors[message.speaker] || "#000000";
  speaker.style.fontSize = `${getActualNameSize(options)}px`;
  header.appendChild(speaker);

  if (options.showTime) {
    const time = document.createElement("span");
    time.className = "message-time";
    time.textContent = ` · ${message.datetime}`;
    time.style.fontSize = `${options.timeSize}px`;
    header.appendChild(time);
  }

  const body = document.createElement("div");
  body.className = "message-body";
  body.style.fontSize = `${options.fontSize}px`;
  body.style.lineHeight = options.lineHeight;
  body.innerHTML = formatBody(message.body, options.characterColors, options);

  article.appendChild(header);
  article.appendChild(body);
  return article;
}

function formatBody(body, characterColors, options = {}) {
  let raw = body;

  if (options.replaceEllipsis) {
    raw = raw.replace(/\.{3,}/g, match => "…".repeat(Math.ceil(match.length / 3)));
  }

  let text = escapeHtml(raw);

  text = text.replace(/@\[([^:\]]+):[^\]]+\]/g, (_, name) => {
    if (options.showMention === false) return "";
    const cleanName = normalizeName(name);
    const color = characterColors[cleanName] || "inherit";
    return `<strong class="mention-name" style="color:${color}">@${escapeHtml(cleanName)}</strong>`;
  });

  text = text.replace(/\((.*?)\)/g, `<span class="action">($1)</span>`);
  return text;
}

function applyPageNumbers(viewer, options) {
  const pages = [...viewer.querySelectorAll(".export-page")];

  pages.forEach((page, index) => {
    const oldNumber = page.querySelector(".page-number");
    if (oldNumber) oldNumber.remove();
    if (!options.showPageNumber) return;

    const number = document.createElement("div");
    number.className = "page-number";
    number.textContent = `${index + 1}`;
    number.style.fontSize = `${options.pageNumberSize}px`;
    applyPageNumberPosition(number, options);
    page.appendChild(number);
  });
}

function applyPageNumberPosition(number, options) {
  const position = options.pageNumberPosition || "bottom-center";
  const offset = `${options.pageNumberOffset ?? 18}px`;

  number.style.top = "auto";
  number.style.bottom = "auto";
  number.style.left = "auto";
  number.style.right = "auto";
  number.style.width = "auto";
  number.style.textAlign = "center";

  if (position.startsWith("top")) number.style.top = offset;
  else number.style.bottom = offset;

  if (position.endsWith("left")) {
    number.style.left = offset;
    number.style.textAlign = "left";
  } else if (position.endsWith("right")) {
    number.style.right = offset;
    number.style.textAlign = "right";
  } else {
    number.style.left = "0";
    number.style.right = "0";
    number.style.textAlign = "center";
  }
}

function getPageSize(options) {
  const sizes = {
    a4: { width: 794, height: 1123 },
    a5: { width: 559, height: 794 },
    b5: { width: 693, height: 984 },
    web: { width: 900, height: 1400 },
    custom: {
      width: Number(options.customWidth) || 794,
      height: Number(options.customHeight) || 1123
    }
  };

  let size = sizes[options.pageSize] || sizes.a4;
  if (options.orientation === "landscape") size = { width: size.height, height: size.width };
  return size;
}

function getActualNameSize(options) {
  return options.sameNameSizeAsBody ? options.fontSize : options.nameSize;
}

function getDefaultColor(index) {
  const colors = ["#b42318", "#175cd3", "#067647", "#b54708", "#6941c6", "#c11574", "#0e9384", "#3538cd"];
  return colors[index % colors.length];
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

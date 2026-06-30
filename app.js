let messages = [];
let characters = [];
let currentFilteredMessages = [];
let characterColors = {};

const fileInput = document.querySelector("#fileInput");
const characterList = document.querySelector("#characterList");
const viewer = document.querySelector("#viewer");

const renderBtn = document.querySelector("#renderBtn");
const exportHtmlBtn = document.querySelector("#exportHtmlBtn");
const exportPngBtn = document.querySelector("#exportPngBtn");
const exportPdfBtn = document.querySelector("#exportPdfBtn");
const exportEpubBtn = document.querySelector("#exportEpubBtn");
const autoFileNameBtn = document.querySelector("#autoFileNameBtn");
const fileNameInput = document.querySelector("#fileNameInput");

const viewModeSelect = document.querySelector("#viewModeSelect");
const pageSizeSelect = document.querySelector("#pageSizeSelect");
const orientationSelect = document.querySelector("#orientationSelect");
const customWidthInput = document.querySelector("#customWidthInput");
const customHeightInput = document.querySelector("#customHeightInput");
const continuousWidthInput = document.querySelector("#continuousWidthInput");
const pngModeSelect = document.querySelector("#pngModeSelect");
const showPageNumberInput = document.querySelector("#showPageNumberInput");
const pageNumberSizeInput = document.querySelector("#pageNumberSizeInput");
const pageNumberPositionSelect = document.querySelector("#pageNumberPositionSelect");
const pageNumberOffsetInput = document.querySelector("#pageNumberOffsetInput");

const showTimeInput = document.querySelector("#showTimeInput");
const timeSizeInput = document.querySelector("#timeSizeInput");
const backgroundColorInput = document.querySelector("#backgroundColorInput");
const textColorSelect = document.querySelector("#textColorSelect");
const fontSelect = document.querySelector("#fontSelect");

const fontSizeInput = document.querySelector("#fontSizeInput");
const lineHeightInput = document.querySelector("#lineHeightInput");
const letterSpacingInput = document.querySelector("#letterSpacingInput");
const messageGapInput = document.querySelector("#messageGapInput");
const paddingXInput = document.querySelector("#paddingXInput");
const paddingYInput = document.querySelector("#paddingYInput");
const nameSizeInput = document.querySelector("#nameSizeInput");
const sameNameSizeAsBodyInput = document.querySelector("#sameNameSizeAsBodyInput");
const nameBodyGapInput = document.querySelector("#nameBodyGapInput");

const showDividerInput = document.querySelector("#showDividerInput");
const dividerColorInput = document.querySelector("#dividerColorInput");
const dividerWidthInput = document.querySelector("#dividerWidthInput");
const showMentionInput = document.querySelector("#showMentionInput");
const replaceEllipsisInput = document.querySelector("#replaceEllipsisInput");

fileInput.addEventListener("change", handleFileUpload);
renderBtn.addEventListener("click", updatePreview);
autoFileNameBtn.addEventListener("click", setFileNameFromSelectedCharacters);

exportHtmlBtn.addEventListener("click", () => exportHtml(viewer, getBaseFileName()));
exportPngBtn.addEventListener("click", () => exportPng(viewer, getDesignOptions(), getBaseFileName()));
exportPdfBtn.addEventListener("click", () => exportPdf(viewer, getDesignOptions(), getBaseFileName()));
exportEpubBtn.addEventListener("click", () => exportEpub(viewer, getDesignOptions(), getBaseFileName()));

[
  viewModeSelect,
  pageSizeSelect,
  orientationSelect,
  customWidthInput,
  customHeightInput,
  continuousWidthInput,
  pngModeSelect,
  showPageNumberInput,
  pageNumberSizeInput,
  pageNumberPositionSelect,
  pageNumberOffsetInput,
  showTimeInput,
  timeSizeInput,
  backgroundColorInput,
  textColorSelect,
  fontSelect,
  fontSizeInput,
  lineHeightInput,
  letterSpacingInput,
  messageGapInput,
  paddingXInput,
  paddingYInput,
  nameSizeInput,
  sameNameSizeAsBodyInput,
  nameBodyGapInput,
  showDividerInput,
  dividerColorInput,
  dividerWidthInput,
  showMentionInput,
  replaceEllipsisInput
].forEach(input => {
  input.addEventListener("input", updatePreview);
  input.addEventListener("change", updatePreview);
});

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    messages = parseLog(reader.result);
    characters = extractCharacters(messages);

    renderCharacterSelector(characters, characterList, characterColors, updatePreview);
    viewer.innerHTML = `<p class="empty">캐릭터를 선택한 뒤 대화 보기를 눌러주세요.</p>`;
  };
  reader.readAsText(file, "utf-8");
}

function getSelectedCharacters() {
  return [...characterList.querySelectorAll("input[type='checkbox']:checked")]
    .map(input => input.value);
}

function getBaseFileName() {
  const raw = fileNameInput.value.trim() || "conversation";
  return raw.replace(/[\\/:*?"<>|]/g, "_").replace(/\s+/g, " ").trim();
}

function setFileNameFromSelectedCharacters() {
  const selected = getSelectedCharacters();
  fileNameInput.value = selected.length === 0 ? "conversation" : selected.join("-");
}

function getDesignOptions() {
  return {
    viewMode: viewModeSelect.value,
    pageSize: pageSizeSelect.value,
    orientation: orientationSelect.value,
    customWidth: Number(customWidthInput.value),
    customHeight: Number(customHeightInput.value),
    continuousWidth: Number(continuousWidthInput.value),
    pngMode: pngModeSelect.value,

    showPageNumber: showPageNumberInput.checked,
    pageNumberSize: Number(pageNumberSizeInput.value),
    pageNumberPosition: pageNumberPositionSelect.value,
    pageNumberOffset: Number(pageNumberOffsetInput.value),

    showTime: showTimeInput.checked,
    timeSize: Number(timeSizeInput.value),

    backgroundColor: backgroundColorInput.value,
    textColor: textColorSelect.value,
    font: fontSelect.value,

    fontSize: Number(fontSizeInput.value),
    lineHeight: Number(lineHeightInput.value),
    letterSpacing: Number(letterSpacingInput.value),
    messageGap: Number(messageGapInput.value),
    paddingX: Number(paddingXInput.value),
    paddingY: Number(paddingYInput.value),
    nameSize: Number(nameSizeInput.value),
    sameNameSizeAsBody: sameNameSizeAsBodyInput.checked,
    nameBodyGap: Number(nameBodyGapInput.value),

    showDivider: showDividerInput.checked,
    dividerColor: dividerColorInput.value,
    dividerWidth: Number(dividerWidthInput.value),

    showMention: showMentionInput.checked,
    replaceEllipsis: replaceEllipsisInput.checked,

    characterColors
  };
}

function updatePreview() {
  const selected = getSelectedCharacters();
  currentFilteredMessages = filterConversation(messages, selected);
  renderMessages(currentFilteredMessages, viewer, getDesignOptions());
}

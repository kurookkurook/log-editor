function parseLog(text) {
  const blocks = text
    .split(/-{10,}/)
    .map(block => block.trim())
    .filter(Boolean);

  return blocks
    .map(block => {
      const headerMatch = block.match(/^\[([^\]]+?) \(([^)]+)\)\]/);
      if (!headerMatch) return null;

      const speaker = normalizeName(headerMatch[1]);
      const datetime = headerMatch[2].trim();
      const body = block.replace(headerMatch[0], "").trim();

      const mentions = [...body.matchAll(/@\[([^:\]]+):[^\]]+\]/g)]
        .map(match => normalizeName(match[1]));

      return { speaker, datetime, body, mentions };
    })
    .filter(Boolean);
}

function extractCharacters(messages) {
  const set = new Set();
  messages.forEach(message => {
    set.add(message.speaker);
    message.mentions.forEach(name => set.add(name));
  });
  return [...set].sort();
}

function normalizeName(name) {
  return String(name).trim().replace(/\s+/g, " ");
}

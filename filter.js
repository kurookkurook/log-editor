function filterConversation(messages, selectedCharacters) {
  const selected = selectedCharacters.map(normalizeName);

  if (messages.length === 0) return [];

  if (selected.length === 0) {
    return [messages[0]];
  }

  const result = [];
  let lastIncludedSpeaker = null;

  messages.forEach((message, index) => {
    if (index === 0) {
      result.push(message);
      lastIncludedSpeaker = normalizeName(message.speaker);
      return;
    }

    const speaker = normalizeName(message.speaker);
    const mentions = message.mentions.map(normalizeName);

    const isDirectMatch = isDirectConversationMessage(speaker, mentions, selected);

    const isSelfReplyContinuation =
      selected.includes(speaker) &&
      mentions.includes(speaker) &&
      speaker === lastIncludedSpeaker;

    if (isDirectMatch || isSelfReplyContinuation) {
      result.push(message);
      lastIncludedSpeaker = speaker;
    }
  });

  return result;
}

function isDirectConversationMessage(speaker, mentions, selected) {
  if (selected.length === 1) {
    return selected.includes(speaker) || mentions.some(name => selected.includes(name));
  }

  if (!selected.includes(speaker)) return false;

  const otherSelectedCharacters = selected.filter(name => name !== speaker);
  return mentions.some(name => otherSelectedCharacters.includes(name));
}

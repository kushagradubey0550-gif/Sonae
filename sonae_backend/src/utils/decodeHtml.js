// JioSaavn sends text with HTML codes, e.g. 'Sitaare (From &quot;Ikkis&quot;)'
// or 'Lofi &amp;amp; Chill' (encoded twice). Decode until nothing changes.
const decodeHtml = (value) => {
  let text = String(value ?? '');
  for (let i = 0; i < 3; i += 1) {
    const next = text
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
    if (next === text) break;
    text = next;
  }
  return text.trim();
};

module.exports = decodeHtml;

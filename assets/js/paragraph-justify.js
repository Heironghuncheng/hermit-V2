(() => {
  const content = document.querySelector("article > .content");
  const paragraphs = [...content.querySelectorAll(":scope > p")].filter(
    (p) => p.querySelector("code") && !p.querySelector("br") && getComputedStyle(p).textAlign === "justify"
  );
  if (!paragraphs.length) return;

  const shortCodes = [];
  for (const paragraph of paragraphs) {
    for (const code of paragraph.querySelectorAll("code")) {
      const text = code.textContent;
      // Offer breaks at identifier boundaries without changing the copied text.
      if (text.length >= 24 && !/^#!?\[/.test(text) && !code.childElementCount) {
        const parts = text.split(/(?<=::|_|\/)(?=[A-Za-z0-9])/);
        if (parts.length > 1) {
          const nodes = [parts[0]];
          for (const part of parts.slice(1)) {
            nodes.push(document.createElement("wbr"), part);
          }
          code.replaceChildren(...nodes);
          continue;
        }
      }
      if (text.length <= 28) shortCodes.push({ code, paragraph });
    }
  }
  const range = document.createRange();

  function needsStartAlignment(paragraph) {
    const style = getComputedStyle(paragraph);
    const lineTolerance = (parseFloat(style.lineHeight) || parseFloat(style.fontSize)) / 2;
    const minLineWidth = paragraph.clientWidth * 0.85;
    const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    let line;

    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      range.selectNodeContents(text);
      for (const rect of range.getClientRects()) {
        if (!rect.width) continue;
        const center = rect.top + rect.height / 2;
        // Prose and monospace glyphs on the same line can have different heights.
        if (!line || Math.abs(center - line.center) > lineTolerance) {
          if (line && line.right - line.left < minLineWidth) return true;
          line = { center, left: rect.left, right: rect.right };
        } else {
          line.left = Math.min(line.left, rect.left);
          line.right = Math.max(line.right, rect.right);
        }
      }
    }

    // The last line is not justified and can be short.
    return false;
  }

  let frame;
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      // Measure all paragraphs before changing their alignment again.
      paragraphs.forEach((p) => p.classList.add("unjustified"));
      shortCodes.forEach(({ code }) => code.classList.add("keep-code-together"));
      const fits = shortCodes.map(({ code, paragraph }) =>
        code.getBoundingClientRect().width <= paragraph.clientWidth * 0.75
      );
      shortCodes.forEach(({ code }, i) => code.classList.toggle("keep-code-together", fits[i]));

      const overflowingGaps = paragraphs.map(needsStartAlignment);
      paragraphs.forEach((p, i) => p.classList.toggle("unjustified", overflowingGaps[i]));
    });
  }

  let width;
  new ResizeObserver(([entry]) => {
    if (width === entry.contentRect.width) return;
    width = entry.contentRect.width;
    schedule();
  }).observe(content);
  document.fonts.ready.then(schedule);
})();

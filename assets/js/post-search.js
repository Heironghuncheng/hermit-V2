(() => {
  const box = document.querySelector(".post-search");
  const input = box.querySelector("input");
  const status = box.querySelector("output");
  const normalize = text => text.normalize("NFKC").toLowerCase().replace(/[-_]/g, " ");
  const posts = Array.from(document.querySelectorAll("[data-search]"), item => ({
    item, text: normalize(`${item.textContent} ${item.dataset.search}`)
  }));
  const groups = document.querySelectorAll(".posts-group");
  function filter() {
    const terms = normalize(input.value).trim().split(/\s+/);
    let count = 0;
    for (const { item, text } of posts) {
      item.hidden = !terms.every(term => text.includes(term));
      if (!item.hidden) count++;
    }
    for (const group of groups) {
      group.hidden = !group.querySelector(".post-item:not([hidden])");
    }
    status.textContent = terms[0] ? `${count} / ${posts.length}` : "";
  }
  input.addEventListener("input", filter);
  window.addEventListener("pageshow", filter);
  box.hidden = false;
})();

// Heading anchors: a 🔗 link next to every section heading, pointing at a stable #id.
(function () {
  function slug(s) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  var used = {};
  document.querySelectorAll("section h2.title, section h3.title, section h4.title").forEach(function (h) {
    var sec = h.closest("section");
    var id = h.id;
    if (!id && h.tagName === "H2" && sec && sec.id && !used[sec.id] && sec.querySelector("h2") === h) id = sec.id;
    if (!id) {
      id = slug(h.textContent.replace(/^\d+(\.\d+)*\.?\s+/, ""));
      var base = id, n = 2;
      while (used[id] || (document.getElementById(id) && document.getElementById(id) !== h)) id = base + "-" + n++;
      h.id = id;
    }
    used[id] = true;
    var a = document.createElement("a");
    a.className = "up-anchor";
    a.href = "#" + id;
    a.setAttribute("aria-label", "Link to this section");
    a.textContent = "🔗";
    h.appendChild(a);
  });
  if (location.hash) {
    var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t) setTimeout(function () { t.scrollIntoView(); }, 0);
  }
})();

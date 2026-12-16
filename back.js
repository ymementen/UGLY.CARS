// "All cars" goes BACK when you came from the overview, so the browser puts the overview back exactly as you left it
// (same scroll spot). Opened directly (no overview behind it), it is a normal link.
(function () {
  var a = document.querySelector("a.all");
  if (!a) return;
  function norm(p) { return p.replace(/index\.html$/, ""); }
  a.addEventListener("click", function (e) {
    try {
      var from = new URL(document.referrer), home = new URL(a.href);
      if (from.origin === home.origin && norm(from.pathname) === norm(home.pathname) && history.length > 1) { e.preventDefault(); history.back(); }
    } catch (x) {}
  });
})();

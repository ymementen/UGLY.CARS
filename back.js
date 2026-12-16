// "All cars" goes BACK when you came from the overview, so the browser puts the overview back exactly as you left it
// (same scroll spot). Opened directly (no overview behind it), it is a normal link.
(function () {
  var a = document.querySelector("a.all");
  if (!a) return;
  function norm(p) { return p.replace(/index\.html$/, ""); }
  a.addEventListener("click", function (e) {
    try {
      var flag = false, ok = false;
      try { flag = sessionStorage.getItem("ugly-from-home") === "1"; } catch (x) {}
      if (/ugly-home/.test(window.name || "")) flag = true;
      try { var from = new URL(document.referrer), home = new URL(a.href); ok = from.origin === home.origin && norm(from.pathname) === norm(home.pathname); } catch (x) {}
      if ((ok || flag) && history.length > 1) { try { sessionStorage.removeItem("ugly-from-home"); } catch (x) {} window.name = (window.name || "").replace(/;?ugly-home/, ""); e.preventDefault(); history.back(); }
    } catch (x) {}
  });
})();

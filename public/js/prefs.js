// Theme ও ভাষা। <head>-এ আগেই load হয়, যাতে ভুল theme এক ঝলক না দেখায়।
(function () {
  var root = document.documentElement;
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  root.dataset.theme = read("theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.lang = read("lang") || "bn";
  window.savePref = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
})();

/* Runs before the first paint. "js": reveal-on-scroll styles only hide content when the script that
   reveals it will actually run. "from-in": the browser says the page before this one was also ours, so
   the curtain that closed there opens here (core.css). Everybody else sees the words at once. */
(function (d) {
  d.classList.add("js");
  var a = window.navigation && navigation.activation;
  if (a && a.from && a.navigationType === "push") d.classList.add("from-in");
})(document.documentElement);

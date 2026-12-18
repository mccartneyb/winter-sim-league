// insights-dash.js - a small stand-in for the Claude artifact dashboard runtime, so the league scouting report
// (insights-body.html, the same page code as the artifact "League scouting report, 2026") runs as a plain static page
// on the league website (2026-12-17). It provides only what that page uses:
//   dash.data(id) -> {status, data}   from data/<id>.json, or a dash.calc() result built from other datasets
//   dash.draw(name, fn)               fn(el) for every [data-draw=name] element, redrawn on data, params and resize
//   dash.calc(id, {inputs, fn})       a derived dataset
//   dash.params() / dash.setParams()  the golfer pick, kept in the address (#golfer=Brian)
//   dash.colors                       the golfer colours
(function () {
  var files = {}, calcs = {}, draws = {}, base = (document.currentScript && document.currentScript.dataset.base) || "data/";
  function params() {
    var o = {}; (location.hash.replace(/^#/, "").split("&")).forEach(function (kv) { if (!kv) return; var i = kv.indexOf("="); if (i > 0) o[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); });
    return o;
  }
  function data(id) {
    if (calcs[id]) {
      var c = calcs[id], ins = c.inputs.map(data), bad = ins.filter(function (d) { return d.status !== "ok"; })[0];
      if (bad) return { status: bad.status };
      try { return { status: "ok", data: c.fn.apply(null, ins.map(function (d) { return d.data; })) }; } catch (e) { return { status: "error" }; }
    }
    var f = files[id];
    if (!f) { load(id); return { status: "loading" }; }
    return f;
  }
  function load(id) {
    if (files[id]) return; files[id] = { status: "loading" };
    fetch(base + id + ".json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { files[id] = { status: "ok", data: j }; render(); }, function () { files[id] = { status: "error" }; render(); });
  }
  var queued = false;
  function render() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () {
      queued = false;
      Object.keys(draws).forEach(function (n) {
        document.querySelectorAll('[data-draw="' + n + '"]').forEach(function (el) { try { draws[n](el); } catch (e) { console.error("draw " + n, e); } });
      });
    });
  }
  window.dash = {
    colors: ["#1d5fbf", "#c8102e", "#c9a227", "#2a9d8f", "#7b4fa0", "#5b6478"],
    data: data,
    calc: function (id, spec) { calcs[id] = { inputs: spec.inputs || [], fn: spec.fn }; },
    draw: function (name, fn) { draws[name] = fn; render(); },
    params: params,
    setParams: function (p) {
      var o = params(); Object.keys(p).forEach(function (k) { if (p[k] == null || p[k] === "") delete o[k]; else o[k] = p[k]; });
      var h = Object.keys(o).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(o[k]); }).join("&");
      history.replaceState(null, "", h ? "#" + h : location.pathname + location.search); render();
    }
  };
  addEventListener("hashchange", render);
  var w = 0; addEventListener("resize", function () { if (innerWidth !== w) { w = innerWidth; render(); } });
  document.addEventListener("DOMContentLoaded", render);
})();

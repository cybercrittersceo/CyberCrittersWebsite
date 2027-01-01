// CyberCritters bootstrap (extracted from index.html for strict CSP)
(function () {
  'use strict';
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
      window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };
  document.querySelectorAll('link[data-async-font]').forEach(function (el) { el.rel = 'stylesheet'; });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
        var hadController = !!navigator.serviceWorker.controller;
        var swRefreshing = false;
        navigator.serviceWorker.addEventListener("controllerchange", function () {
          if (!hadController || swRefreshing) return;
          swRefreshing = true;
          location.reload();
        });
        window.addEventListener("load", function () {
          navigator.serviceWorker.register("/sw.js").then(function (reg) {
            if (reg && reg.update) reg.update().catch(function () {});
          }).catch(function () {});
        });
      }
})();

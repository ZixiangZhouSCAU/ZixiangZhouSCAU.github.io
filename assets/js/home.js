/* Home 3-column dashboard scripts:
   1. Transparent-to-solid masthead transition on scroll.
   2. "此刻" live Beijing clock, date, weekday, and Guangzhou weather (Open-Meteo with graceful fallback). */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var pad = function (n) { return String(n).padStart(2, "0"); };

  /* ---------------- Transparent masthead ---------------- */
  (function masthead() {
    if (!document.body.classList.contains("home-dash")) return;
    var bar = $(".masthead");
    if (!bar) return;
    function onScroll() {
      if (window.scrollY > 40) bar.classList.add("is-solid");
      else bar.classList.remove("is-solid");
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  })();

  /* ---------------- "此刻" Live Clock & Date (UTC+8) ---------------- */
  (function nowWidget() {
    var box = $("[data-hx-now]");
    if (!box) return;

    var isZh = (document.documentElement.lang || "").indexOf("zh") === 0;
    var timeEl = $("[data-now-time]", box);
    var dateEl = $("[data-now-date]", box);
    var weekdaysZh = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
    var weekdaysEn = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    function tick() {
      var now = new Date();
      var bj = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
      if (timeEl) {
        timeEl.textContent = pad(bj.getHours()) + ":" + pad(bj.getMinutes());
      }
      if (dateEl) {
        var wd = isZh ? weekdaysZh[bj.getDay()] : weekdaysEn[bj.getDay()];
        dateEl.textContent = bj.getFullYear() + "." + pad(bj.getMonth() + 1) + "." + pad(bj.getDate()) + " · " + wd;
      }
    }
    tick();
    setInterval(tick, 15000);

    /* Live weather for Guangzhou via Open-Meteo (no API key) */
    var lat = box.getAttribute("data-lat") || "23.1291";
    var lon = box.getAttribute("data-lon") || "113.2644";
    var tempEl = $("[data-now-temp]", box);
    var descEl = $("[data-now-desc]", box);
    var extraEl = $("[data-now-extra]", box);

    var codes = {
      0: ["晴", "Clear"], 1: ["晴朗", "Mostly clear"], 2: ["多云", "Partly cloudy"],
      3: ["阴", "Overcast"], 45: ["雾", "Fog"], 48: ["雾凇", "Rime fog"],
      51: ["小毛雨", "Light drizzle"], 53: ["毛雨", "Drizzle"], 55: ["浓毛雨", "Dense drizzle"],
      61: ["小雨", "Light rain"], 63: ["中雨", "Rain"], 65: ["大雨", "Heavy rain"],
      80: ["阵雨", "Showers"], 81: ["中阵雨", "Showers"], 82: ["强阵雨", "Heavy showers"],
      95: ["雷阵雨", "Thunderstorm"]
    };

    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
      "&current=temperature_2m,relative_humidity_2m,weather_code&timezone=Asia%2FShanghai&forecast_days=1";

    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var c = j && j.current;
        if (!c) return;
        if (tempEl && c.temperature_2m != null) tempEl.textContent = Math.round(c.temperature_2m) + "°C";
        if (descEl && c.weather_code != null) {
          var t = codes[c.weather_code] || ["多云", "Cloudy"];
          descEl.textContent = isZh ? t[0] : t[1];
        }
        if (extraEl && c.relative_humidity_2m != null) {
          extraEl.textContent = (isZh ? "湿度 " : "RH ") + Math.round(c.relative_humidity_2m) + "%";
        }
      })
      .catch(function () {
        if (tempEl) tempEl.textContent = "";
        if (descEl) descEl.textContent = isZh ? "北京时间" : "UTC+8";
      });
  })();

  /* ---------------- Banner Mouse-Follow Volumetric Mist + Spatial Point-Cloud FX ---------------- */
  (function bannerMouseFx() {
    var banner = $("[data-hx-banner]");
    if (!banner) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var canvas = $(".hx-banner__fx", banner);
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");

    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var mouse = { x: -999, y: -999, tx: -999, ty: -999, active: false };
    var nodes = [];
    var NODE_COUNT = 34;

    function resize() {
      var r = banner.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (nodes.length === 0) {
        for (var i = 0; i < NODE_COUNT; i++) {
          nodes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.32,
            vy: (Math.random() - 0.5) * 0.24,
            r: 1.1 + Math.random() * 1.4,
            a: 0.22 + Math.random() * 0.35
          });
        }
      }
    }

    resize();
    window.addEventListener("resize", resize);

    banner.addEventListener("mousemove", function (e) {
      var r = banner.getBoundingClientRect();
      mouse.tx = e.clientX - r.left;
      mouse.ty = e.clientY - r.top;
      if (!mouse.active) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
        mouse.active = true;
        banner.classList.add("is-hover");
      }
    });

    banner.addEventListener("mouseleave", function () {
      mouse.active = false;
      banner.classList.remove("is-hover");
    });

    var rafId = null;
    var bannerVisible = true;

    function frame() {
      rafId = null;
      if (!bannerVisible || document.hidden) return;

      ctx.clearRect(0, 0, w, h);

      if (mouse.active) {
        mouse.x += (mouse.tx - mouse.x) * 0.14;
        mouse.y += (mouse.ty - mouse.y) * 0.14;
        banner.style.setProperty("--mx", mouse.x.toFixed(1) + "px");
        banner.style.setProperty("--my", mouse.y.toFixed(1) + "px");
      }

      for (var i = 0; i < nodes.length; i++) {
        var p = nodes[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        var alpha = p.a;
        var radius = p.r;

        if (mouse.active) {
          var dx = mouse.x - p.x;
          var dy = mouse.y - p.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            var k = 1 - dist / 150;
            p.x += dx * 0.006 * k;
            p.y += dy * 0.006 * k;
            alpha = Math.min(0.92, p.a + k * 0.55);
            radius = p.r + k * 1.1;

            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = "rgba(220, 244, 236, " + (k * 0.34).toFixed(3) + ")";
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(235, 250, 245, " + alpha.toFixed(3) + ")";
        ctx.fill();
      }

      /* Connect nearby drifting points when close to cursor */
      if (mouse.active) {
        for (var a = 0; a < nodes.length; a++) {
          var pa = nodes[a];
          var dma = Math.hypot(mouse.x - pa.x, mouse.y - pa.y);
          if (dma > 165) continue;
          for (var b = a + 1; b < nodes.length; b++) {
            var pb = nodes[b];
            var d = Math.hypot(pa.x - pb.x, pa.y - pb.y);
            if (d < 95) {
              var lineAlpha = (1 - d / 95) * (1 - dma / 165) * 0.26;
              ctx.beginPath();
              ctx.moveTo(pa.x, pa.y);
              ctx.lineTo(pb.x, pb.y);
              ctx.strokeStyle = "rgba(215, 240, 232, " + lineAlpha.toFixed(3) + ")";
              ctx.lineWidth = 0.7;
              ctx.stroke();
            }
          }
        }

        /* Crisp subtle cursor reticle dot */
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
        ctx.fill();
      }

      rafId = requestAnimationFrame(frame);
    }

    function startLoop() {
      if (!rafId && bannerVisible && !document.hidden) {
        rafId = requestAnimationFrame(frame);
      }
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        bannerVisible = !!(entries[0] && entries[0].isIntersecting);
        if (bannerVisible) startLoop();
      }, { threshold: 0 });
      io.observe(banner);
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) startLoop();
    });

    startLoop();
  })();
})();

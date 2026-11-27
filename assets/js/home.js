/* Home dashboard widgets: Beijing clock, weather, calendar.
   Each widget no-ops when its container is absent. */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var pad = function (n) { return String(n).padStart(2, "0"); };

  /* ---------------- Beijing clock ---------------- */
  (function clock() {
    var el = $("[data-hx-clock]");
    if (!el) return;
    var cells = $$("b", el);

    function tick() {
      var now = new Date();
      // UTC+8 regardless of the visitor's timezone
      var d = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
      var s = pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
      cells.forEach(function (c, i) {
        if (c.textContent !== s[i]) c.textContent = s[i];
      });
    }
    tick();
    setInterval(tick, 1000);
  })();

  /* ---------------- calendar ---------------- */
  (function calendar() {
    var box = $("[data-hx-cal]");
    if (!box) return;
    var zh = (document.documentElement.lang || "").indexOf("zh") === 0;
    var now = new Date();
    var y = now.getFullYear(), m = now.getMonth(), today = now.getDate();

    var title = $("[data-hx-cal-title]", box);
    var grid = $("[data-hx-cal-grid]", box);
    var sub = $("[data-hx-cal-sub]", box);
    if (title) title.textContent = zh ? (y + " 年 " + (m + 1) + " 月") : (y + "." + pad(m + 1));
    if (sub) {
      sub.textContent = zh
        ? ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"][now.getDay()]
        : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][now.getDay()];
    }
    if (!grid) return;

    var labels = zh ? ["日", "一", "二", "三", "四", "五", "六"] : ["S", "M", "T", "W", "T", "F", "S"];
    var html = "<tr>";
    labels.forEach(function (l) { html += "<th>" + l + "</th>"; });
    html += "</tr>";

    var firstDay = new Date(y, m, 1).getDay();
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var daysInPrev = new Date(y, m, 0).getDate();
    var cell = 0, row = "<tr>";

    for (var i = firstDay - 1; i >= 0; i--) {
      row += '<td class="out">' + (daysInPrev - i) + "</td>";
      cell++;
    }
    for (var d = 1; d <= daysInMonth; d++) {
      row += (d === today) ? '<td class="today"><span>' + d + "</span></td>" : "<td>" + d + "</td>";
      cell++;
      if (cell % 7 === 0) { html += row + "</tr>"; row = "<tr>"; }
    }
    var next = 1;
    while (cell % 7 !== 0) {
      row += '<td class="out">' + next++ + "</td>";
      cell++;
    }
    html += row + "</tr>";
    grid.innerHTML = html;
  })();

  /* ---------------- transparent masthead ---------------- */
  (function masthead() {
    if (!document.body.classList.contains("home-dash")) return;
    var bar = document.querySelector(".masthead");
    if (!bar) return;
    function onScroll() {
      if (window.scrollY > 60) bar.classList.add("is-solid");
      else bar.classList.remove("is-solid");
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  })();

  /* ---------------- weather (Open-Meteo, no API key) ---------------- */
  (function weather() {
    var box = $("[data-hx-weather]");
    if (!box) return;
    var zh = (document.documentElement.lang || "").indexOf("zh") === 0;
    var lat = box.getAttribute("data-lat") || "23.13";
    var lon = box.getAttribute("data-lon") || "113.26";
    var set = function (sel, val) { var n = $(sel, box); if (n && val != null) n.textContent = val; };

    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
      "&daily=temperature_2m_max,temperature_2m_min&hourly=temperature_2m" +
      "&timezone=Asia%2FShanghai&forecast_days=1";

    var codes = {
      0: ["晴", "Clear"], 1: ["大部晴朗", "Mostly clear"], 2: ["局部多云", "Partly cloudy"],
      3: ["阴", "Overcast"], 45: ["有雾", "Fog"], 48: ["雾凇", "Rime fog"],
      51: ["小毛雨", "Light drizzle"], 53: ["毛雨", "Drizzle"], 55: ["浓毛雨", "Dense drizzle"],
      61: ["小雨", "Light rain"], 63: ["中雨", "Rain"], 65: ["大雨", "Heavy rain"],
      71: ["小雪", "Light snow"], 73: ["中雪", "Snow"], 75: ["大雪", "Heavy snow"],
      80: ["阵雨", "Rain showers"], 81: ["中阵雨", "Showers"], 82: ["强阵雨", "Violent showers"],
      95: ["雷阵雨", "Thunderstorm"], 96: ["雷阵雨伴冰雹", "Thunderstorm with hail"],
      99: ["强雷暴伴冰雹", "Severe thunderstorm"]
    };

    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      var c = j.current || {};
      if (c.temperature_2m != null) set("[data-w-temp]", Math.round(c.temperature_2m));
      if (c.weather_code != null) {
        var t = codes[c.weather_code] || ["—", "—"];
        set("[data-w-desc]", zh ? t[0] : t[1]);
      }
      if (j.daily && j.daily.temperature_2m_max) {
        set("[data-w-range]", (zh ? "最高 " : "H ") + Math.round(j.daily.temperature_2m_max[0]) + "°" +
          (zh ? " · 最低 " : " · L ") + Math.round(j.daily.temperature_2m_min[0]) + "°");
      }
      if (c.apparent_temperature != null) set("[data-w-feels]", Math.round(c.apparent_temperature) + "°");
      if (c.relative_humidity_2m != null) set("[data-w-hum]", Math.round(c.relative_humidity_2m) + "%");
      if (c.wind_speed_10m != null) set("[data-w-wind]", Math.round(c.wind_speed_10m) + " km/h");

      var hoursBox = $("[data-w-hours]", box);
      if (hoursBox && j.hourly && j.hourly.time) {
        var idx = j.hourly.time.findIndex(function (t) {
          return new Date(t).getTime() >= hammer(nowHourStart());
        });
        function nowHourStart() { var n = new Date(); n.setMinutes(0, 0, 0); return n; }
        function hammer(x) { return x.getTime(); }
        if (idx < 0) idx = 0;
        var html = "";
        for (var k = 0; k < 4; k++) {
          var h = new Date(j.hourly.time[idx + k]);
          var label = k === 0 ? (zh ? "现在" : "Now") : (pad(h.getHours()) + (zh ? " 时" : "h"));
          var v = Math.round(j.hourly.temperature_2m[idx + k]);
          html += '<div><div class="h">' + label + '</div><div class="v">' + v + "°</div></div>";
        }
        hoursBox.innerHTML = html;
      }
    }).catch(function () {
      set("[data-w-desc]", zh ? "天气数据暂不可用" : "Weather unavailable");
    });
  })();
})();

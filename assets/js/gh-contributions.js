/* ============================================================
   GitHub contribution heatmap for the sidebar
   Data: github-contributions-api.jogruber.de
   Shows a configurable window (year + start/end date) via
   data-year / data-start / data-end attributes on the container.
   ============================================================ */
(function () {
  "use strict";

  var API = "https://github-contributions-api.jogruber.de/v4/";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function pad(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function parseDate(s) {
    var p = s.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function fmt(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function countText(n, isZh) {
    if (isZh) return n ? (n + " 次贡献") : "暂无贡献";
    if (!n) return "No contributions";
    return n + (n === 1 ? " contribution" : " contributions");
  }

  function showTip(tip, cell, box) {
    var date = cell.getAttribute("data-date");
    var count = parseInt(cell.getAttribute("data-count") || "0", 10);
    var d = parseDate(date);
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

    var isZh = document.documentElement.lang === "zh-CN";

    tip.innerHTML =
      '<strong>' + months[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + "</strong>" +
      '<span>' + countText(count, isZh) + "</span>";
    tip.classList.add("is-visible");

    var boxRect = box.getBoundingClientRect();
    var cellRect = cell.getBoundingClientRect();
    var tipRect = tip.getBoundingClientRect();

    var x = cellRect.left - boxRect.left + cellRect.width / 2 - tipRect.width / 2;
    var y = cellRect.top - boxRect.top - tipRect.height - 8;
    x = Math.max(4, Math.min(x, boxRect.width - tipRect.width - 4));
    if (y < 4) y = cellRect.bottom - boxRect.top + 8;

    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }

  function build(box, data) {
    var list = (data && data.contributions) || [];
    if (!list.length) return;

    var isZh = (document.documentElement.lang || "").indexOf("zh") === 0;
    var now = new Date();
    var defaultEnd = fmt(now);
    var sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    var defaultStart = fmt(sixMonthsAgo);

    var start = box.getAttribute("data-start") || defaultStart;
    var end = box.getAttribute("data-end") || defaultEnd;

    // Keep only the days inside the configured window and sum them.
    var byDate = {};
    var total = 0;
    list.forEach(function (d) {
      if (d.date >= start && d.date <= end) {
        byDate[d.date] = d.count || 0;
        total += d.count || 0;
      }
    });

    // Start the calendar on the Sunday on/before the window start.
    var cursor = parseDate(start);
    cursor.setDate(cursor.getDate() - cursor.getDay());
    var endDate = parseDate(end);

    var weeks = [];
    while (cursor <= endDate && weeks.length < 100) {
      var week = [];
      for (var wd = 0; wd < 7; wd++) {
        var key = fmt(cursor);
        week.push({
          key: key,
          count: byDate[key],
          present: key >= start && key <= end
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    }

    var wrap = box.querySelector(".contrib-heatmap__grid-wrap");
    var status = box.querySelector(".contrib-heatmap__status");
    var totalEl = box.querySelector(".contrib-heatmap__total");
    if (!wrap) return;

    // ---- month labels row (aligned to the column of each month's 1st day) ----
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    var monthPos = {};   // "YYYY-MM" -> column index (0-based) where that month starts
    weeks.forEach(function (week, wi) {
      week.forEach(function (day) {
        if (day.present && day.key >= start && day.key <= end) {
          var ym = day.key.slice(0, 7);
          if (monthPos[ym] === undefined) monthPos[ym] = wi;
        }
      });
    });

    var monthsRow = document.createElement("div");
    monthsRow.className = "contrib-heatmap__months";
    var cellStep = parseInt(getComputedStyle(box).getPropertyValue("--gh-cell"), 10) || 9;
    var gapStep = parseInt(getComputedStyle(box).getPropertyValue("--gh-gap"), 10) || 2;
    var colW = cellStep + gapStep;

    Object.keys(monthPos)
      .sort()
      .forEach(function (ym) {
        var lbl = document.createElement("span");
        lbl.className = "contrib-heatmap__month";
        lbl.textContent = months[parseInt(ym.slice(5), 10) - 1];
        lbl.style.left = (monthPos[ym] * colW) + "px";
        monthsRow.appendChild(lbl);
      });

    var grid = document.createElement("div");
    grid.className = "contrib-heatmap__grid";
    grid.setAttribute("role", "img");
    grid.setAttribute("aria-label", total + " GitHub contributions");

    weeks.forEach(function (week) {
      week.forEach(function (day) {
        var cell = document.createElement("span");
        cell.className = "contrib-heatmap__cell";
        if (day.present) {
          var level = day.count >= 1 ? (day.count >= 10 ? 4 : day.count >= 6 ? 3 : day.count >= 3 ? 2 : 1) : 0;
          cell.setAttribute("data-level", level);
          cell.setAttribute("data-date", day.key);
          cell.setAttribute("data-count", day.count);
        } else {
          cell.classList.add("is-empty");
        }
        grid.appendChild(cell);
      });
    });

    // Insert the months row above the grid.
    wrap.insertBefore(monthsRow, wrap.firstChild);

    // Tooltip (positioned relative to the wrapping card)
    var tip = document.createElement("div");
    tip.className = "contrib-tip";
    tip.setAttribute("aria-hidden", "true");
    box.appendChild(tip);

    grid.addEventListener("mouseover", function (e) {
      var cell = e.target.closest(".contrib-heatmap__cell:not(.is-empty)");
      if (cell) showTip(tip, cell, box);
    });
    grid.addEventListener("mouseout", function (e) {
      if (e.target.closest(".contrib-heatmap__cell")) {
        tip.classList.remove("is-visible");
      }
    });
    grid.addEventListener("mouseleave", function () {
      tip.classList.remove("is-visible");
    });

    wrap.replaceChild(grid, status);
    if (totalEl) totalEl.textContent = isZh ? ("共 " + total + " 次贡献") : (total + " contributions");
  }

  function init(box) {
    var user = box.getAttribute("data-github-user");
    if (!user) return;
    var year = box.getAttribute("data-year") || "last";

    fetch(API + encodeURIComponent(user) + "?y=" + encodeURIComponent(year), {
      headers: { "cache-control": "no-cache" }
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        build(box, data);
      })
      .catch(function () {
        var status = box.querySelector(".contrib-heatmap__status");
        var totalEl = box.querySelector(".contrib-heatmap__total");
        var zh = document.documentElement.lang === "zh-CN";
        if (status) status.textContent = zh ? "贡献数据加载失败" : "Couldn't load contributions";
        if (totalEl) totalEl.textContent = "";
      });
  }

  ready(function () {
    var boxes = document.querySelectorAll(".contrib-heatmap[data-github-user]");
    Array.prototype.forEach.call(boxes, init);
  });
})();

/* ============================================================
   《龙门下》读者提问 & +1 顶帖前端逻辑
   ============================================================ */
(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  ready(function () {
    var box = document.getElementById("lmx-qa-box");
    if (!box) return;

    var apiBase = (box.getAttribute("data-api-base") || "").replace(/\/+$/, "");
    var chapter = box.getAttribute("data-chapter") || "00-preface";
    var repo = box.getAttribute("data-repo") || "";

    var toggleBtn = document.getElementById("lmx-qa-toggle-form");
    var form = document.getElementById("lmx-qa-form");
    var titleInput = document.getElementById("lmx-qa-title");
    var detailInput = document.getElementById("lmx-qa-detail");
    var askerInput = document.getElementById("lmx-qa-asker");
    var submitBtn = document.getElementById("lmx-qa-submit");
    var feedback = document.getElementById("lmx-qa-feedback");
    var listEl = document.getElementById("lmx-qa-list");
    var countEl = document.getElementById("lmx-qa-count");
    var fallbackEl = document.getElementById("lmx-qa-fallback");

    function showFeedback(msg, isErr) {
      if (!feedback) return;
      feedback.textContent = msg;
      feedback.className = "lmx-qa-feedback " + (isErr ? "is-error" : "is-ok");
      feedback.hidden = false;
    }

    if (toggleBtn && form) {
      toggleBtn.addEventListener("click", function () {
        var opening = form.hidden;
        form.hidden = !opening;
        toggleBtn.setAttribute("aria-expanded", opening ? "true" : "false");
        if (opening && titleInput) titleInput.focus();
      });
    }

    if (!apiBase) {
      if (fallbackEl) fallbackEl.hidden = false;
      if (toggleBtn) toggleBtn.hidden = true;
      if (listEl) listEl.hidden = true;
      return;
    }

    function renderList(items) {
      if (!listEl) return;
      listEl.innerHTML = "";
      if (countEl) countEl.textContent = items.length ? (items.length + " 个提问") : "暂无提问";

      if (!items.length) {
        var empty = document.createElement("li");
        empty.className = "lmx-qa-empty";
        empty.textContent = "本章还没有人提问——点击右上角「提一个问题」，你的疑问将直接成为我们的创作选题。";
        listEl.appendChild(empty);
        return;
      }

      items.forEach(function (item) {
        var li = document.createElement("li");
        li.className = "lmx-qa-item" + (item.state === "closed" ? " is-resolved" : "");

        var main = document.createElement("div");
        main.className = "lmx-qa-item__main";

        var head = document.createElement("div");
        head.className = "lmx-qa-item__title";
        var statusBadge = document.createElement("span");
        statusBadge.className = "lmx-qa-state " + (item.state === "closed" ? "is-closed" : "is-open");
        statusBadge.textContent = item.state === "closed" ? "已解答" : "待创作";
        head.appendChild(statusBadge);
        head.appendChild(document.createTextNode(" " + item.title));
        main.appendChild(head);

        if (item.detail && item.detail !== item.title) {
          var p = document.createElement("p");
          p.className = "lmx-qa-item__detail";
          p.textContent = item.detail;
          main.appendChild(p);
        }

        var meta = document.createElement("div");
        meta.className = "lmx-qa-item__meta";
        meta.textContent = "提问者：" + item.asker + " · #" + item.number;
        main.appendChild(meta);

        var upvoteBtn = document.createElement("button");
        upvoteBtn.type = "button";
        upvoteBtn.className = "lmx-qa-upvote";
        upvoteBtn.innerHTML = '<i class="fas fa-thumbs-up" aria-hidden="true"></i> <span>' + item.votes + '</span><small>同问</small>';
        upvoteBtn.addEventListener("click", function () {
          upvoteBtn.disabled = true;
          fetch(apiBase + "/api/questions/" + item.number + "/upvote", { method: "POST" })
            .then(function (r) { return r.json(); })
            .then(function (data) {
              if (data && data.ok) {
                upvoteBtn.classList.add("is-voted");
                upvoteBtn.querySelector("span").textContent = String(data.votes);
              }
            })
            .catch(function () { upvoteBtn.disabled = false; });
        });

        li.appendChild(main);
        li.appendChild(upvoteBtn);
        listEl.appendChild(li);
      });
    }

    function loadQuestions() {
      fetch(apiBase + "/api/questions?chapter=" + encodeURIComponent(chapter) + "&state=all")
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.ok) renderList(data.items || []);
        })
        .catch(function () {
          if (listEl) {
            listEl.innerHTML = '<li class="lmx-qa-empty">暂时无法连接共创网关，你也可以直接前往 <a href="https://github.com/' + repo + '/issues/new?template=reader-question.yml" target="_blank" rel="noopener">GitHub 提交问题</a>。</li>';
          }
        });
    }

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var title = (titleInput.value || "").trim();
        var detail = (detailInput.value || "").trim();
        var asker = (askerInput.value || "").trim();
        if (title.length < 4) {
          showFeedback("请至少输入 4 个字，清晰描述你的问题。", true);
          return;
        }
        submitBtn.disabled = true;
        fetch(apiBase + "/api/questions", {
          method: "POST",
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({
            chapter: chapter,
            title: title,
            detail: detail,
            asker: asker
          })
        })
          .then(function (r) {
            return r.json().then(function (d) { return { ok: r.ok, data: d }; });
          })
          .then(function (res) {
            if (!res.ok || !res.data.ok) {
              throw new Error((res.data && res.data.error) || "提交失败，请稍后重试");
            }
            titleInput.value = "";
            detailInput.value = "";
            showFeedback("提问已收到（#" + res.data.item.number + "）！我们会尽快安排创作解答。", false);
            loadQuestions();
          })
          .catch(function (err) {
            showFeedback(err.message, true);
          })
          .finally(function () {
            submitBtn.disabled = false;
          });
      });
    }

    loadQuestions();
  });
})();

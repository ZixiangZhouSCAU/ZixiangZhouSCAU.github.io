/* ============================================================
   Bottom-left music player (BGM)
   Reads config from data-src / data-title on the .music-player
   element. Disabled (grayed out) until an audio file is set.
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

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" + s : "" + s);
  }

  function initPlayer(player) {
    var src = player.getAttribute("data-src") || "";

    var toggle = player.querySelector(".music-player__toggle");
    var muteBtn = player.querySelector(".music-player__mute");
    var progress = player.querySelector(".music-player__progress");
    var timeEl = player.querySelector(".music-player__time");
    var icon = toggle.querySelector("i");
    var muteIcon = muteBtn.querySelector("i");

    // No audio configured yet -> gray out and disable.
    if (!src) {
      player.classList.add("is-disabled");
      toggle.disabled = true;
      muteBtn.disabled = true;
      progress.disabled = true;
      return;
    }

    var audio = new Audio();
    audio.src = src;
    audio.preload = "metadata";
    var seeking = false;

    function play() {
      audio.play().then(function () {
        toggle.classList.add("is-playing");
        icon.className = "fas fa-pause";
      }).catch(function () {});
    }

    function pause() {
      audio.pause();
      toggle.classList.remove("is-playing");
      icon.className = "fas fa-play";
    }

    toggle.addEventListener("click", function () {
      if (audio.paused) { play(); } else { pause(); }
    });

    muteBtn.addEventListener("click", function () {
      audio.muted = !audio.muted;
      muteIcon.className = audio.muted ? "fas fa-volume-mute" : "fas fa-volume-up";
      muteBtn.classList.toggle("is-muted", audio.muted);
    });

    audio.addEventListener("loadedmetadata", function () {
      if (timeEl) timeEl.textContent = "0:00 / " + fmtTime(audio.duration);
    });

    audio.addEventListener("timeupdate", function () {
      if (seeking || !audio.duration) return;
      progress.value = (audio.currentTime / audio.duration) * 100;
      if (timeEl) timeEl.textContent = fmtTime(audio.currentTime) + " / " + fmtTime(audio.duration);
    });

    // While dragging, update the time label live; seek only on release.
    progress.addEventListener("input", function () {
      seeking = true;
      if (timeEl && audio.duration) {
        var pct = parseFloat(progress.value) / 100;
        timeEl.textContent = fmtTime(pct * audio.duration) + " / " + fmtTime(audio.duration);
      }
    });
    progress.addEventListener("change", function () {
      if (audio.duration) {
        audio.currentTime = (parseFloat(progress.value) / 100) * audio.duration;
      }
      seeking = false;
    });

    audio.addEventListener("ended", function () {
      toggle.classList.remove("is-playing");
      icon.className = "fas fa-play";
      progress.value = 0;
      if (timeEl) timeEl.textContent = "0:00 / " + fmtTime(audio.duration);
    });
  }

  ready(function () {
    var players = document.querySelectorAll(".music-player");
    Array.prototype.forEach.call(players, initPlayer);
  });
})();

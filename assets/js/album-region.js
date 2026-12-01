/* Dedicated Region Photo Gallery page (?province=四川省) */
(function () {
  "use strict";

  var root = document.getElementById("region-gallery-root");
  var dataNode = document.getElementById("region-albums-data");
  if (!root || !dataNode) return;

  var isZh = (document.documentElement.lang || "").indexOf("zh") === 0;
  var mapUrl = root.getAttribute("data-map-url") || (isZh ? "/zh/album/" : "/en/album/");

  var params = new URLSearchParams(window.location.search);
  var province = (params.get("province") || "").trim();

  var albums = [];
  try {
    albums = JSON.parse(dataNode.textContent || "[]");
  } catch (e) {
    albums = [];
  }

  var matched = province
    ? albums.filter(function (a) {
        return a.province === province || a.province_en === province;
      })
    : albums;

  var titleEl = document.getElementById("region-title");
  var leadEl = document.getElementById("region-lead");
  var statEl = document.getElementById("region-stat");

  var totalPhotos = matched.reduce(function (sum, a) {
    return sum + ((a.photos && a.photos.length) || 0);
  }, 0);

  var displayProvince = province;
  if (!isZh && matched.length > 0 && matched[0].province_en) {
    displayProvince = matched[0].province_en;
  }

  if (titleEl) {
    titleEl.textContent = displayProvince
      ? (isZh ? displayProvince : displayProvince)
      : (isZh ? "全部地区影像" : "All Regions");
  }
  if (leadEl) {
    leadEl.textContent = displayProvince
      ? (isZh ? ("记录在 " + displayProvince + " 留下的学术足迹与影像瞬间。") : ("Moments and photography captured in " + displayProvince + "."))
      : (isZh ? "浏览所有已记录地区的影像。" : "Browse all recorded moments.");
  }
  if (statEl) {
    statEl.textContent = isZh
      ? (matched.length + " 组相册 · " + totalPhotos + " 张照片")
      : (matched.length + (matched.length === 1 ? " album" : " albums") + " · " + totalPhotos + (totalPhotos === 1 ? " photo" : " photos"));
  }
  if (displayProvince) {
    document.title = displayProvince + " · " + (isZh ? "相册" : "Moments");
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  if (matched.length === 0) {
    root.innerHTML =
      '<div class="ed-empty ed-region-empty">' +
        '<p class="ed-region-empty__title">' +
          (isZh ? ((displayProvince ? "「" + esc(displayProvince) + "」" : "该地区") + "暂未收录照片") : ("No photos recorded in " + esc(displayProvince || "this region") + " yet")) +
        '</p>' +
        '<p class="ed-region-empty__sub">' +
          (isZh ? "期待下一次出发，点亮这片区域。" : "Looking forward to the next trip to light up this region.") +
        '</p>' +
        '<a class="ed-link-btn" target="_self" href="' + esc(mapUrl) + '">' +
          (isZh ? "← 返回全国地图" : "← Back to Map") +
        '</a>' +
      '</div>';
    return;
  }

  var html = matched.map(function (alb) {
    var albTitle = isZh ? alb.title : (alb.title_en || alb.title);
    var albDesc = isZh ? alb.description : (alb.description_en || alb.description);
    var photos = alb.photos || [];
    var gridMod = photos.length === 1 ? " ed-album-card__grid--single" : (photos.length === 2 ? " ed-album-card__grid--pair" : "");

    var photosHtml = photos.map(function (p) {
      var cap = p.caption || "";
      return '<a class="image-popup hx-photo" href="' + esc(p.image) + '" title="' + esc(albTitle + (cap ? " · " + cap : "")) + '">' +
        '<img src="' + esc(p.image) + '" alt="' + esc(cap || albTitle) + '" loading="lazy">' +
        (cap ? '<span class="hx-photo__cap">' + esc(cap) + '</span>' : "") +
      '</a>';
    }).join("");

    return '<section class="ed-album-card">' +
      '<div class="ed-album-card__head">' +
        '<div>' +
          '<h2>' + esc(albTitle) + '</h2>' +
          '<p class="ed-album-card__loc"><i class="fas fa-map-marker-alt" aria-hidden="true"></i> ' + esc(albDesc) + '</p>' +
        '</div>' +
        '<span class="ed-pill">' + esc(alb.date) + '</span>' +
      '</div>' +
      '<div class="ed-album-card__grid' + gridMod + '">' + photosHtml + '</div>' +
    '</section>';
  }).join("");

  root.innerHTML = '<div class="ed-album-list">' + html + '</div>';

  /* Initialize Magnific Popup lightbox on dynamically injected photos */
  if (window.jQuery && window.jQuery.fn && window.jQuery.fn.magnificPopup) {
    window.jQuery(".image-popup", root).magnificPopup({
      type: "image",
      tLoading: "Loading image #%curr%...",
      gallery: { enabled: true, navigateByImgClick: true, preload: [0, 1] },
      image: { tError: '<a href="%url%">Image #%curr%</a> could not be loaded.' }
    });
  }
})();

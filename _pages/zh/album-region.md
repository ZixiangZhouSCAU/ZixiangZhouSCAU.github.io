---
permalink: /zh/album/region/
title: "地区相册"
author_profile: false
lang: zh
---

<div class="ed-container">
  <div class="ed-region-nav">
    <a class="ed-back-btn" href="{{ '/zh/album/' | relative_url }}" target="_self">
      <i class="fas fa-arrow-left" aria-hidden="true"></i>
      <span>返回全国地图</span>
    </a>
  </div>

  <header class="ed-page-header">
    <div class="ed-page-header__main">
      <h1 id="region-title">地区相册</h1>
      <p class="ed-page-lead" id="region-lead">正在加载该地区影像…</p>
    </div>
    <div class="ed-page-stat" id="region-stat">—</div>
  </header>

  <div id="region-gallery-root" data-map-url="{{ '/zh/album/' | relative_url }}"></div>
</div>

<script type="application/json" id="region-albums-data">{{ site.data.albums | jsonify }}</script>
<script src="{{ '/assets/js/album-region.js' | relative_url }}" defer></script>

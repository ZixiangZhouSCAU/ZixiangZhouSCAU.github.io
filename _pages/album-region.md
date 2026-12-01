---
permalink: /en/album/region/
title: "Region Gallery"
author_profile: false
lang: en
---

<div class="ed-container">
  <div class="ed-region-nav">
    <a class="ed-back-btn" href="{{ '/en/album/' | relative_url }}" target="_self">
      <i class="fas fa-arrow-left" aria-hidden="true"></i>
      <span>Back to Map</span>
    </a>
  </div>

  <header class="ed-page-header">
    <div class="ed-page-header__main">
      <h1 id="region-title">Region Gallery</h1>
      <p class="ed-page-lead" id="region-lead">Loading photos…</p>
    </div>
    <div class="ed-page-stat" id="region-stat">—</div>
  </header>

  <div id="region-gallery-root" data-map-url="{{ '/en/album/' | relative_url }}"></div>
</div>

<script type="application/json" id="region-albums-data">{{ site.data.albums | jsonify }}</script>
<script src="{{ '/assets/js/album-region.js' | relative_url }}" defer></script>

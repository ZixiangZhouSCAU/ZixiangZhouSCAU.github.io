---
permalink: /en/album/
title: "Moments"
author_profile: false
lang: en
redirect_from:
  - /album/
---

<div class="ed-container ed-container--wide">
  <header class="ed-page-header">
    <div class="ed-page-header__main">
      <h1>Footprint Atlas</h1>
      <p class="ed-page-lead">White regions have no photos yet; deeper blue means more photos. Click any province to open its gallery.</p>
    </div>
    <div class="ed-page-stat" id="album-map-stat">Loading…</div>
  </header>

  <section class="ed-atlas-stage">
    <!-- Left: Cartographic Relief China Map -->
    <div class="ed-atlas-map-wrap">
      <div class="ed-atlas-badge" aria-hidden="true">
        <span>ATLAS · 73°E – 135°E</span>
      </div>
      <button type="button" class="ed-atlas-reset" id="album-map-reset" title="Reset View">
        <i class="fas fa-compress-arrows-alt" aria-hidden="true"></i>
        <span>Reset</span>
      </button>

      <div id="china-album-map"
           class="ed-atlas-canvas"
           data-geo-url="{{ '/assets/data/china.json' | relative_url }}"
           data-region-url="{{ '/en/album/region/' | relative_url }}">
      </div>
    </div>

    <!-- Right: Auto-scrolling Photo Reel -->
    <aside class="ed-photo-reel" aria-label="Photo Reel">
      <div class="ed-photo-reel__head">
        <span>Highlights</span>
        <em>Hover to pause</em>
      </div>
      <div class="ed-photo-reel__viewport">
        <div class="ed-photo-reel__track">
          {% for pass in (1..2) %}
          <div class="ed-photo-reel__group"{% if pass == 2 %} aria-hidden="true"{% endif %}>
            {% for alb in site.data.albums %}
              {% for photo in alb.photos %}
              <a class="ed-reel-item"
                 href="{{ '/en/album/region/' | relative_url }}?province={{ alb.province | uri_escape }}"
                 target="_self">
                <div class="ed-reel-item__img">
                  <img src="{{ photo.image | relative_url }}" alt="{{ alb.title_en | default: alb.title }}" loading="lazy">
                  <span class="ed-reel-item__loc">{{ alb.province_en | default: alb.province }}</span>
                </div>
                <div class="ed-reel-item__info">
                  <strong>{{ alb.title_en | default: alb.title }}</strong>
                  <span>{{ alb.date }}{% if photo.caption %} · {{ photo.caption }}{% endif %}</span>
                </div>
              </a>
              {% endfor %}
            {% endfor %}
          </div>
          {% endfor %}
        </div>
      </div>
    </aside>
  </section>
</div>

<script type="application/json" id="album-map-data">{{ site.data.albums | jsonify }}</script>
<script src="{{ '/assets/vendor/echarts.min.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/album-map.js' | relative_url }}" defer></script>

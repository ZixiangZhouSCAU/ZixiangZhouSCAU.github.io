---
permalink: /zh/album/
title: "相册"
author_profile: false
lang: zh
redirect_from:
  - /zh/albums/
---

<section class="flat-section">
  <h1>相册</h1>
  <p class="flat-lead">外业、会议，和一些从高处看见的东西。</p>

  {% for album in site.data.albums %}
  <div class="hx-album">
    <div class="hx-album__head">
      <h2>{{ album.title }}</h2>
      <span class="hx-album__date">{{ album.date }}</span>
      <p class="hx-album__desc">{{ album.description }}</p>
    </div>
    <div class="hx-album__grid">
      {% for photo in album.photos %}
      <a class="image-popup hx-photo" href="{{ photo.image | relative_url }}" title="{{ photo.caption }}">
        <img src="{{ photo.image | relative_url }}" alt="{{ photo.caption }}" loading="lazy">
        {% if photo.caption %}<span class="hx-photo__cap">{{ photo.caption }}</span>{% endif %}
      </a>
      {% endfor %}
    </div>
  </div>
  {% endfor %}

  {% if site.data.albums.size == 0 %}
  <p class="flat-lead">还没有相册。</p>
  {% endif %}
</section>

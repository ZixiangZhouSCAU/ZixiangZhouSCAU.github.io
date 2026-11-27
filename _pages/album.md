---
permalink: /en/album/
title: "Album"
author_profile: false
lang: en
redirect_from:
  - /album/
---

<section class="flat-section">
  <h1>Album</h1>
  <p class="flat-lead">Field work, conferences, and things seen from above.</p>

  {% for album in site.data.albums %}
  <div class="hx-album">
    <div class="hx-album__head">
      <h2>{{ album.title_en | default: album.title }}</h2>
      <span class="hx-album__date">{{ album.date }}</span>
      <p class="hx-album__desc">{{ album.description_en | default: album.description }}</p>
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
  <p class="flat-lead">No albums yet.</p>
  {% endif %}
</section>

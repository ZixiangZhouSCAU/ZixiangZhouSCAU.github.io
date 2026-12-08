---
permalink: /en/guestbook/
title: "Guestbook"
author_profile: false
lang: en
redirect_from:
  - /guestbook/
  - /guestbook.html
---

<div class="ed-extra-page">
  <div class="ed-extra-layout">
    <aside class="ed-extra-toc" aria-label="Page Contents">
      <div class="ed-rail-card">
        <div class="ed-extra-toc__title">Contents</div>
        <ul class="ed-extra-toc__list">
          <li><a href="#top"><i class="fas fa-comments" aria-hidden="true"></i><span>Guestbook</span></a></li>
          <li><a href="#comments"><i class="fas fa-pen" aria-hidden="true"></i><span>Comments</span></a></li>
          <li><a href="{{ '/en/friends/' | relative_url }}#exchange"><i class="fas fa-handshake" aria-hidden="true"></i><span>Exchange Links</span></a></li>
        </ul>
      </div>
    </aside>

    <div class="ed-extra-main">
      <header class="ed-extra-hero" id="top">
        <span class="ed-extra-kicker">/guestbook</span>
        <h1>Guestbook</h1>
        <p class="ed-extra-lead">
          Thanks for stopping by! Say hi, leave a footprint, swap blog links, or chat about GIS, 3D reconstruction, robotics, or photography.
        </p>
      </header>

      {% include giscus.html mode="guestbook" mapping="specific" term="Guestbook" %}
    </div>
  </div>
</div>

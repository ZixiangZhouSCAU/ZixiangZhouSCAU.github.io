---
permalink: /zh/guestbook/
title: "留言板"
author_profile: false
lang: zh
---

<div class="ed-extra-page">
  <div class="ed-extra-layout">
    <aside class="ed-extra-toc" aria-label="页面目录">
      <div class="ed-rail-card">
        <div class="ed-extra-toc__title">目录</div>
        <ul class="ed-extra-toc__list">
          <li><a href="#top"><i class="fas fa-comments" aria-hidden="true"></i><span>留言板</span></a></li>
          <li><a href="#comments"><i class="fas fa-pen" aria-hidden="true"></i><span>评论区</span></a></li>
          <li><a href="{{ '/zh/friends/' | relative_url }}#exchange"><i class="fas fa-handshake" aria-hidden="true"></i><span>交换友链</span></a></li>
        </ul>
      </div>
    </aside>

    <div class="ed-extra-main">
      <header class="ed-extra-hero" id="top">
        <span class="ed-extra-kicker">/guestbook</span>
        <h1>留言板</h1>
        <p class="ed-extra-lead">
          欢迎路过的朋友在这里打个招呼、留个脚印！无论是交流 GIS / 遥感 / 三维重建、保研经验、摄影，还是交换友链，都欢迎畅所欲言。
        </p>
      </header>

      {% include giscus.html mode="guestbook" mapping="specific" term="Guestbook" %}
    </div>
  </div>
</div>

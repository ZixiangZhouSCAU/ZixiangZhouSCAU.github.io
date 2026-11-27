---
permalink: /en/about/
title: "About"
author_profile: true
lang: en
redirect_from:
  - /about/
  - /about.html
---

{% if site.google_scholar_stats_use_cdn %}
{% assign gsDataBaseUrl = "https://cdn.jsdelivr.net/gh/" | append: site.repository | append: "@" %}
{% else %}
{% assign gsDataBaseUrl = "https://raw.githubusercontent.com/" | append: site.repository | append: "/" %}
{% endif %}
{% assign url = gsDataBaseUrl | append: "google-scholar-stats/gs_data_shieldsio.json" %}

<div class="home-hero">
  <h1 class="home-greeting">Hello, I'm <span class="accent">Zixiang Zhou</span>.</h1>

  <p class="home-lead">I work on the <strong>electronics and sensing side of intelligent systems</strong> — from sensors and embedded processing to edge inference, communication and host software.</p>

  <div class="home-about">
    <p>I am an undergraduate student at <a href="https://www.scau.edu.cn" target="_blank" rel="noopener">South China Agricultural University</a>, majoring in <strong>Geographic Information Science</strong>, under the supervision of <a href="https://zyhjxy.scau.edu.cn/2021/1013/c18803a400637/page.htm" target="_blank" rel="noopener">Prof. Yongkang Chen</a>, with a <strong>GPA of 4.32/5.00 (top 5%)</strong> and a <strong>CET-6 score of 517</strong>. I transferred to the School of Resources and Environment in March 2024. Currently, I have been admitted to the M.S. program in <strong>Electronic Information (085400)</strong> at the <strong>College of Automation, Chongqing University (Jialing River Laboratory)</strong>.</p>
    <p>My research focuses on <strong>LiDAR perception</strong>, <strong>3D scene reconstruction</strong>, <strong>UAV digital twins</strong>, and <strong>low-altitude embodied intelligence</strong>, dedicated to bridging remote sensing perception, geospatial modeling, and robot control. I published a first-author paper on forest 3D reconstruction in <em>Remote Sensing</em> (SCI Q1), with multiple real-scene 3D modeling project experiences. In academic competitions, I have won multiple awards including mathematical modeling contests, BRICS Skills Competition, and Esri Cup.</p>
    <p>Proficient in Python and C++, with hands-on experience in ArcGIS Pro, Cesium, SfM-MVS, and point cloud processing. Hobbies: badminton, aerial photography, and reading.</p>
  </div>
</div>

<!-- ============ Recent News ============ -->

<section class="flat-section">
  <h1>Recent News</h1>
  <ul class="news-list">
    <li><span class="news-date">2026-09</span> Admitted to the M.S. program in Electronic Information at the College of Automation, Chongqing University (Jialing River Laboratory) via postgraduate recommendation</li>
    <li><span class="news-date">2026-05</span> Paper <a href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins</a> accepted by <em>Remote Sensing</em> (JCR Q1, IF=4.3)</li>
    <li><span class="news-date">2025-12</span> Awarded the National Encouragement Scholarship</li>
    <li><span class="news-date">2025-12</span> Won <strong>National Second Prize (Rank 1)</strong> at Belt &amp; Road &amp; BRICS Skills Development Competition (Spatial-Temporal Intelligence Track)</li>
    <li><span class="news-date">2024-09</span> Won <strong>National First Prize (Rank 1)</strong> at Esri Cup China University GIS Software Development Competition (Map Story Track)</li>
  </ul>
</section>

<!-- ============ Selected Publications ============ -->

<section class="flat-section">
  <h1>Publications</h1>

  <div class="pub-card">
    <div class="pub-card-media">
      <img src="/images/RSFlow.webp" alt="LiDAR-Guided Semantic 3D Gaussian Splatting" loading="lazy">
    </div>
    <div class="pub-card-body">
      <h3 class="pub-card-title">
        <a href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins</a>
      </h3>
      <p class="pub-card-authors"><strong>Zixiang Zhou</strong>, Yongkang Chen*, et al.</p>
      <div class="pub-card-meta">
        <span class="pub-card-badge">JCR Q1 · IF=4.3</span>
        <span class="pub-card-venue"><em>Remote Sensing</em>, 2026, 18(11), 1696</span>
      </div>
      <p class="pub-card-abs">We propose a LiDAR-geometry-prior-guided 3DGS training framework to reconstruct forest scenes with accurate geometry. A voxel downsampling + statistical filtering pipeline extracts geometric anchors as initialization priors, combined with a semantics-aware adaptive optimization and a geometry regularization term that suppresses trunk volume artifacts.</p>
      <a class="pub-card-link" href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">Paper ↗</a>
    </div>
  </div>

</section>

<!-- ============ Selected Projects (compact) ============ -->

<section class="flat-section">
  <h1>Selected Projects</h1>

  <div class="proj-list">

    <a class="proj-mini" href="/en/research/" target="_self">
      <span class="proj-mini-thumb"><img src="/images/linktool.webp" alt="LinkTool" loading="lazy"></span>
      <span class="proj-mini-body">
        <span class="proj-mini-title">LinkTool: Multi-Agent GIS Spatial Analysis Plugin Driven by LLM and MCP Protocol</span>
        <span class="proj-mini-tag">LLM4GIS · National Innovation Training Project</span>
      </span>
    </a>

    <a class="proj-mini" href="/en/research/" target="_self">
      <span class="proj-mini-thumb"><img src="/images/cloud-gis.webp" alt="Cloud GIS Field Practice System" loading="lazy"></span>
      <span class="proj-mini-body">
        <span class="proj-mini-title">MountainVoyage: Cloud-GIS Field Practice Teaching System</span>
        <span class="proj-mini-tag">WebGIS · Vue3 + CesiumJS · In production</span>
      </span>
    </a>

  </div>
</section>

<!-- ============ Awards and Certifications ============ -->

<section class="flat-section">
  <h1>Awards and Certifications</h1>

  <h3 class="awards-group-title">Competitions</h3>
  <ul class="awards-list">
    <li>
      <span class="awards-name">Belt &amp; Road &amp; BRICS Skills Development Competition (Spatial-Temporal Intelligence Track)</span>
      <span class="awards-detail">National Second Prize (Rank 1) · 2025-12 · Center for Language Education and Cooperation, Ministry of Education</span>
    </li>
    <li>
      <span class="awards-name">American Mathematical Contest in Modeling</span>
      <span class="awards-detail">International Second Prize (Rank 1) · 2025-05 · COMAP</span>
    </li>
    <li>
      <span class="awards-name">Esri Cup China University GIS Software Development Competition (Map Story)</span>
      <span class="awards-detail">National First Prize (Rank 1) · 2024-09 · Chinese Society for Geodesy, Photogrammetry and Cartography</span>
    </li>
    <li>
      <span class="awards-name">Esri Cup China University GIS Software Development Competition</span>
      <span class="awards-detail">National Merit Award (Rank 2) · 2025-09 · Chinese Society for Geodesy, Photogrammetry and Cartography</span>
    </li>
    <li>
      <span class="awards-name">Guangdong Province Undergraduate Mathematical Contest in Modeling</span>
      <span class="awards-detail">Provincial Second Prize (Rank 1) · 2025-09 · Department of Education of Guangdong Province</span>
    </li>
    <li>
      <span class="awards-name">Guangdong Province College Student Computer Design Competition</span>
      <span class="awards-detail">Provincial Third Prize (Rank 6) · 2026-05 · Department of Education of Guangdong Province</span>
    </li>
  </ul>

  <h3 class="awards-group-title">Scholarships &amp; Honors</h3>
  <ul class="awards-list">
    <li>
      <span class="awards-name">National Inspirational Scholarship</span>
      <span class="awards-detail">Provincial Level · 2025-12 · Department of Education of Guangdong Province</span>
    </li>
    <li>
      <span class="awards-name">SCAU Second-Class Scholarship</span>
      <span class="awards-detail">University Level · 2025-12 · South China Agricultural University</span>
    </li>
    <li>
      <span class="awards-name">SCAU Third-Class Scholarship</span>
      <span class="awards-detail">University Level · 2024-12 · South China Agricultural University</span>
    </li>
    <li>
      <span class="awards-name">SCAU "Outstanding Student"</span>
      <span class="awards-detail">2025-12</span>
    </li>
    <li>
      <span class="awards-name">SCAU "Outstanding League Member"</span>
      <span class="awards-detail">2026-04</span>
    </li>
    <li>
      <span class="awards-name">SCAU School of Resources and Environment "Self-Reliance Star" Nomination Award</span>
      <span class="awards-detail">2025-12</span>
    </li>
  </ul>
</section>

---
permalink: /
title: ""
excerpt: ""
author_profile: true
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

  <div class="intro-quote">
    <p>I am an undergraduate student in <strong>Geographic Information Science</strong>, passionate about 3D information processing, intelligent point cloud analysis, and building geospatial intelligence with large language models.</p>
  </div>

  <div class="home-about">
    <p>I am currently pursuing my B.S. in <strong>Geographic Information Science</strong> at <a href="https://www.scau.edu.cn" target="_blank" rel="noopener">South China Agricultural University</a>, under the supervision of <a href="https://zyhjxy.scau.edu.cn/2021/1013/c18803a400637/page.htm" target="_blank" rel="noopener">Prof. Yongkang Chen</a>, with a <strong>GPA of 4.32/5.00 (top 5% of the program)</strong> and a <strong>CET-6 score of 486</strong>. My research interests focus on <strong>3D information processing and applications</strong>, <strong>intelligent point cloud processing</strong>, <strong>GIS development</strong>, and <strong>LLM4GIS</strong>. I transferred to the School of Resources and Environment in March 2024 and am expected to receive postgraduate recommendation admission.</p>

    <p>I have published a first-author SCI paper on LiDAR-guided 3D Gaussian Splatting for forest digital twins, developed an LLM-driven multi-agent GIS plugin built on the MCP protocol, and led a cloud-GIS field practice teaching system that now serves thousands of students. I am skilled in ArcGIS, ENVI, CloudCompare, WebGIS development, and PyTorch.</p>
  </div>
</div>

<!-- ============ Research Interests ============ -->

<section class="flat-section">
  <h1>Research Interests</h1>
  <p class="flat-lead research-interests">
    My research interests focus on advancing <strong>geospatial artificial intelligence</strong> by integrating <strong>3D computer vision</strong> and <strong>large language model</strong> methodologies into <strong>spatial computing</strong>, with a central focus on <strong>intelligent point cloud processing</strong> and <strong>3D remote sensing reconstruction</strong>. I aim to develop efficient, generalizable intelligent frameworks that can accurately characterize urban morphology, built environments, and spatial scenes from multi-source geospatial data including <strong>LiDAR point clouds</strong>, <strong>UAV imagery</strong>, and spatiotemporal datasets. My work emphasizes the synergy of geospatial cognition and data-driven intelligence, empowering practical GIS applications through <strong>LLM-orchestrated multi-agent systems</strong>, <strong>3D Gaussian Splatting</strong>, and human-centered geoinformation services. I am particularly interested in how <strong>multimodal foundation models</strong> and <strong>embodied intelligence</strong> can deepen 3D geospatial understanding and drive innovation in <strong>digital twins</strong> and <strong>low-altitude economy</strong> scenarios.
  </p>
</section>

<!-- ============ Selected Publications ============ -->

<section class="flat-section">
  <h1>Publications</h1>

  <div class="pub-card">
    <div class="pub-card-media">
      <img src="/images/RSFlow.png" alt="LiDAR-Guided Semantic 3D Gaussian Splatting" loading="lazy">
    </div>
    <div class="pub-card-body">
      <h3 class="pub-card-title">
        <a href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins</a>
      </h3>
      <p class="pub-card-authors"><strong>Zixiang Zhou</strong>, Yongkang Chen*, et al.</p>
      <div class="pub-card-meta">
        <span class="pub-card-badge">SCI · Q2</span>
        <span class="pub-card-venue">Remote Sens., 2026, 18(11), 1696</span>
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

    <a class="proj-mini" href="/research/" target="_self">
      <span class="proj-mini-thumb"><img src="/images/linktool.png" alt="LinkTool" loading="lazy"></span>
      <span class="proj-mini-body">
        <span class="proj-mini-title">LinkTool: Multi-Agent GIS Spatial Analysis Plugin Driven by LLM and MCP Protocol</span>
        <span class="proj-mini-tag">LLM4GIS · National Innovation Training Project</span>
      </span>
    </a>

    <a class="proj-mini" href="/research/" target="_self">
      <span class="proj-mini-thumb"><img src="/images/cloud-gis.jpg" alt="Cloud GIS Field Practice System" loading="lazy"></span>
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

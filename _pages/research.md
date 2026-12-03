---
permalink: /en/research/
title: "Research"
lang: en
author_profile: false
redirect_from:
  - /research/
---

<div class="ed-container">
  <header class="ed-page-header">
    <div class="ed-page-header__main">
      <h1>Research &amp; Projects</h1>
      <p class="ed-page-lead">Academic research and engineering systems spanning 3D reconstruction, LiDAR perception, WebGIS, and low-altitude embodied intelligence.</p>
    </div>
    <a class="ed-header-cta" href="https://github.com/ZixiangZhouSCAU" target="_blank" rel="noopener">
      <i class="fab fa-github" aria-hidden="true"></i>
      <span>GitHub Open Source ↗</span>
    </a>
  </header>

  <section class="ed-section">
    <div class="ed-sec-head">
      <h2>Publications</h2>
    </div>

    <article class="ed-pub-card ed-pub-card--featured">
      <a class="ed-pub-card__media ed-pub-card__media--contain" href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">
        <img src="{{ '/images/RSFlow.webp' | relative_url }}" alt="LiDAR-Guided Semantic 3D Gaussian Splatting" loading="lazy">
      </a>
      <div class="ed-pub-card__body">
        <div class="ed-meta-row">
          <span class="ed-pill">JCR Q1 · IF 4.3</span>
          <span class="ed-meta-text"><em>Remote Sensing</em>, 2026, 18(11), 1696</span>
        </div>
        <h3 class="ed-pub-card__title">
          <a href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">
            LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins
          </a>
        </h3>
        <p class="ed-pub-card__authors"><strong>Zixiang Zhou</strong> (First Author), Yongkang Chen*, et al.</p>
        <p class="ed-pub-card__abs">Proposes a LiDAR geometry-prior-guided 3DGS training framework. A geometric anchor extraction pipeline (voxel downsampling + statistical filtering) converts multi-modal registered LiDAR point clouds into initialization priors, paired with semantics-aware adaptive optimization and geometry regularization to suppress trunk volume artifacts.</p>
        <ul class="ed-points">
          <li>DBH measurement accuracy reaches <strong>R² = 0.848, RMSE = 2.705 cm</strong></li>
          <li>PSNR / SSIM / LPIPS metrics consistently outperform vanilla 3DGS &amp; NeRF baselines</li>
        </ul>
        <div class="ed-card-actions">
          <a class="ed-link-btn" href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">Read Paper ↗</a>
        </div>
      </div>
    </article>
  </section>

  <section class="ed-section">
    <div class="ed-sec-head">
      <h2>Selected Projects</h2>
    </div>

    <div class="ed-stack">
      <article class="ed-pub-card">
        <div class="ed-pub-card__media">
          <img src="{{ '/images/linktool.webp' | relative_url }}" alt="LinkTool" loading="lazy">
        </div>
        <div class="ed-pub-card__body">
          <div class="ed-meta-row">
            <span class="ed-pill">LLM4GIS · National Innovation</span>
            <span class="ed-meta-text">Core Member (#2) · 2025.04 – Present</span>
          </div>
          <h3 class="ed-pub-card__title">LinkTool: Multi-Agent GIS Spatial Analysis Plugin Driven by LLM and MCP Protocol</h3>
          <p class="ed-pub-card__abs">Lowers the technical barrier of GIS software through a multi-agent workflow powered by LLMs and the MCP protocol. Orchestrates collaborative agents via a Claude Code Plugin + ArcPy MCP to choreograph spatial analysis toolchains with automated verification.</p>
          <ul class="ed-points">
            <li>Integrates 5 specialized agents, 6 MCP servers, and 12 skill workflows (~3× batch efficiency)</li>
            <li>National First Prize, Esri Cup China University GIS Software Development Competition</li>
          </ul>
        </div>
      </article>

      <article class="ed-pub-card">
        <div class="ed-pub-card__media">
          <img src="{{ '/images/cloud-gis.webp' | relative_url }}" alt="MountainVoyage Cloud-GIS" loading="lazy">
        </div>
        <div class="ed-pub-card__body">
          <div class="ed-meta-row">
            <span class="ed-pill">WebGIS · Vue3 + CesiumJS</span>
            <span class="ed-meta-text">Project Lead · 2025.05 – Present</span>
          </div>
          <h3 class="ed-pub-card__title">MountainVoyage: Cloud-GIS Field Practice Teaching System</h3>
          <p class="ed-pub-card__abs">A cloud-GIS teaching platform digitizing the full university field-practice workflow. Led full-stack architecture, GitHub workflow standardization, and Vue3 + CesiumJS 3D geospatial scene visualization and interaction.</p>
          <ul class="ed-points">
            <li>Deployed in production teaching, serving over 1,000 university students and faculty</li>
            <li>1 software copyright (first right holder); Provincial 3rd Prize, 2026 Guangdong Computer Design Competition</li>
          </ul>
        </div>
      </article>
    </div>
  </section>

  <section class="ed-section">
    <div class="ed-sec-head">
      <h2>Internships</h2>
    </div>

    <div class="ed-stack">
      <article class="ed-pub-card ed-pub-card--text-only">
        <div class="ed-pub-card__body">
          <div class="ed-meta-row">
            <span class="ed-pill">Research Intern</span>
            <span class="ed-meta-text">Guangzhou, Guangdong · 2026.11 – Present</span>
          </div>
          <h3 class="ed-pub-card__title">Zhongdi Group · Research Intern</h3>
          <p class="ed-pub-card__abs">Assisting research projects on natural resources and territorial spatial planning, conducting GIS and remote sensing data processing, cartography, and literature reviews; contributing to research reports, project proposals, field surveys, data quality control, and technical deliverables.</p>
        </div>
      </article>

      <article class="ed-pub-card">
        <div class="ed-pub-card__media">
          <img src="{{ '/images/ldy.png' | relative_url }}" alt="Guangdong Forestry Survey and Planning Institute" loading="lazy">
        </div>
        <div class="ed-pub-card__body">
          <div class="ed-meta-row">
            <span class="ed-pill">GIS Engineering Intern</span>
            <span class="ed-meta-text">Guangzhou, Guangdong · 2025.06 – 2025.08</span>
          </div>
          <h3 class="ed-pub-card__title">Guangdong Forestry Survey and Planning Institute · GIS Engineer (Intern)</h3>
          <p class="ed-pub-card__abs">As a core developer on a provincial natural-resource asset inventory project, supported forest, grassland, wetland, and wasteland asset accounting across 124 counties based on the Third National Land Survey. Built UI modules, GIS spatial analysis tools, and valuation modules in C#, reducing per-county processing from 3–5 days to under 24 hours.</p>
        </div>
      </article>
    </div>
  </section>
</div>

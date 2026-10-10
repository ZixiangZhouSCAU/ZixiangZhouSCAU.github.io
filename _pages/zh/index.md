---
permalink: /zh/
title: ""
excerpt: ""
lang: zh
author_profile: true
redirect_from:
  - /zh/about/
  - /zh/about.html
---

{% if site.google_scholar_stats_use_cdn %}
{% assign gsDataBaseUrl = "https://cdn.jsdelivr.net/gh/" | append: site.repository | append: "@" %}
{% else %}
{% assign gsDataBaseUrl = "https://raw.githubusercontent.com/" | append: site.repository | append: "/" %}
{% endif %}
{% assign url = gsDataBaseUrl | append: "google-scholar-stats/gs_data_shieldsio.json" %}

<div class="home-hero">
  <h1 class="home-greeting">你好，我是<span class="accent">周子翔</span>。</h1>

  <div class="home-about">
    <p>我就读于<a href="https://www.scau.edu.cn" target="_blank" rel="noopener">华南农业大学</a><strong>地理信息科学</strong>专业，导师为<a href="https://zyhjxy.scau.edu.cn/2021/1013/c18803a400637/page.htm" target="_blank" rel="noopener">陈永康教授</a>，<strong>GPA 4.32/5.00（专业前 5%）</strong>，<strong>六级 517 分</strong>。我已保研至<strong>重庆大学自动化学院电子信息专业</strong>（2027.09 – 2030.06）。我的研究兴趣包括<strong>三维信息处理与应用</strong>、<strong>智能点云处理</strong>、<strong>GIS 开发</strong>与 <strong>LLM4GIS</strong>。我于 2024 年 3 月转入资源环境学院，并已获得研究生推免资格。</p>
  </div>
</div>

<!-- ============ Research Interests ============ -->

<section class="flat-section">
  <h1>研究兴趣</h1>
  <p class="flat-lead research-interests">
    我的研究兴趣聚焦于<strong>地理空间人工智能</strong>，将<strong>三维计算机视觉</strong>与<strong>大语言模型</strong>方法融入<strong>空间计算</strong>，核心方向是<strong>智能点云处理</strong>与<strong>三维遥感重建</strong>。我希望构建高效、可泛化的智能框架，从<strong>激光雷达点云</strong>、<strong>无人机影像</strong>与时空数据等多源地理空间数据中精确刻画城市形态、建成环境与空间场景。我的工作强调地理空间认知与数据驱动智能的协同，通过<strong>LLM 编排的多智能体系统</strong>、<strong>三维高斯泼溅（3D Gaussian Splatting）</strong>与以人为本的地理信息服务，赋能实际 GIS 应用。我对<strong>多模态基础模型</strong>与<strong>具身智能</strong>如何深化三维地理空间理解尤为关注，希望推动<strong>数字孪生</strong>与<strong>低空经济</strong>场景的创新。
  </p>
</section>

<!-- ============ Selected Publications ============ -->

<section class="flat-section">
  <h1>论文发表</h1>

  <div class="pub-card">
    <div class="pub-card-media">
      <img src="/images/RSFlow.webp" alt="LiDAR-Guided Semantic 3D Gaussian Splatting" loading="lazy">
    </div>
    <div class="pub-card-body">
      <h3 class="pub-card-title">
        <a href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins</a>
      </h3>
      <p class="pub-card-authors"><strong>周子翔</strong>, Yongkang Chen*, et al.</p>
      <div class="pub-card-meta">
        <span class="pub-card-badge">JCR Q1 · IF=4.3</span>
        <span class="pub-card-venue"><em>Remote Sensing</em>, 2026, 18(11), 1696</span>
      </div>
      <p class="pub-card-abs">我们提出一种 LiDAR 几何先验引导的 3DGS 训练框架，实现森林场景的精确几何重建。通过体素下采样 + 统计滤波管线提取几何锚点作为初始化先验，结合语义感知自适应优化与抑制树干体积伪影的几何正则化项。</p>
      <a class="pub-card-link" href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">论文 ↗</a>
    </div>
  </div>

</section>

<!-- ============ Selected Projects (compact) ============ -->

<section class="flat-section">
  <h1>代表项目</h1>

  <div class="proj-list">

    <a class="proj-mini" href="/zh/research/" target="_self">
      <span class="proj-mini-thumb"><img src="/images/linktool.webp" alt="LinkTool" loading="lazy"></span>
      <span class="proj-mini-body">
        <span class="proj-mini-title">LinkTool：基于大语言模型与 MCP 协议驱动的多智能体 GIS 空间分析插件</span>
        <span class="proj-mini-tag">LLM4GIS · 国家级大学生创新训练项目</span>
      </span>
    </a>

    <a class="proj-mini" href="/zh/research/" target="_self">
      <span class="proj-mini-thumb"><img src="/images/cloud-gis.webp" alt="Cloud GIS Field Practice System" loading="lazy"></span>
      <span class="proj-mini-body">
        <span class="proj-mini-title">山川云途：基于 Vue3 与 CesiumJS 的云 GIS 野外实习教学系统</span>
        <span class="proj-mini-tag">WebGIS · Vue3 + CesiumJS · 已上线投产</span>
      </span>
    </a>

  </div>
</section>

<!-- ============ Awards and Certifications ============ -->

<section class="flat-section">
  <h1>荣誉与证书</h1>

  <h3 class="awards-group-title">学科竞赛</h3>
  <ul class="awards-list">
    <li>
      <span class="awards-name">一带一路暨金砖国家技能发展与技术创新大赛（时空智能应用创新赛项）</span>
      <span class="awards-detail">国家级二等奖（排名 1）· 2025-12 · 教育部中外语言交流合作中心</span>
    </li>
    <li>
      <span class="awards-name">美国大学生数学建模竞赛</span>
      <span class="awards-detail">国际二等奖（排名 1）· 2025-05 · COMAP</span>
    </li>
    <li>
      <span class="awards-name">易智瑞杯中国大学生 GIS 软件开发竞赛（地图故事组）</span>
      <span class="awards-detail">国家级一等奖（排名 1）· 2024-09 · 中国地理信息产业协会</span>
    </li>
    <li>
      <span class="awards-name">易智瑞杯中国大学生 GIS 软件开发竞赛</span>
      <span class="awards-detail">国家级优胜奖（排名 2）· 2025-09 · 中国地理信息产业协会</span>
    </li>
    <li>
      <span class="awards-name">广东省大学生数学建模竞赛</span>
      <span class="awards-detail">省级二等奖（排名 1）· 2025-09 · 广东省教育厅</span>
    </li>
    <li>
      <span class="awards-name">广东省大学生计算机设计大赛</span>
      <span class="awards-detail">省级三等奖（排名 6）· 2026-05 · 广东省教育厅</span>
    </li>
  </ul>

  <h3 class="awards-group-title">奖学金与荣誉</h3>
  <ul class="awards-list">
    <li>
      <span class="awards-name">国家励志奖学金</span>
      <span class="awards-detail">省级 · 2025-12 · 广东省教育厅</span>
    </li>
    <li>
      <span class="awards-name">华南农业大学校级二等奖学金</span>
      <span class="awards-detail">校级 · 2025-12 · 华南农业大学</span>
    </li>
    <li>
      <span class="awards-name">华南农业大学校级三等奖学金</span>
      <span class="awards-detail">校级 · 2024-12 · 华南农业大学</span>
    </li>
    <li>
      <span class="awards-name">华南农业大学"优秀学生"</span>
      <span class="awards-detail">2025-12</span>
    </li>
    <li>
      <span class="awards-name">华南农业大学"优秀共青团员"</span>
      <span class="awards-detail">2026-04</span>
    </li>
    <li>
      <span class="awards-name">华南农业大学资源环境学院"自强之星"提名奖</span>
      <span class="awards-detail">2025-12</span>
    </li>
  </ul>
</section>

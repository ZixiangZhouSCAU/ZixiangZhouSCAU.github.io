---
permalink: /
title: ""
excerpt: ""
lang: zh
author_profile: true
redirect_from:
  - /zh/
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
    <p>我本科就读于<a href="https://www.scau.edu.cn" target="_blank" rel="noopener">华南农业大学</a><strong>地理信息科学（070504）</strong>专业，师从<a href="https://zyhjxy.scau.edu.cn/2021/1013/c18803a400637/page.htm" target="_blank" rel="noopener">陈永康副教授</a>，<strong>GPA 4.32/5.00（专业前 5%）</strong>，大学英语六级 <strong>517</strong> 分；2024 年 3 月由工程学院（农业机械化及其自动化，082302）转入资源环境学院，现已成功保研至<a href="https://www.cqu.edu.cn" target="_blank" rel="noopener">重庆大学</a><strong>自动化学院 085400 电子信息专硕（嘉陵江实验室）</strong>。</p>
    <p>目前，我比较感兴趣的研究方向有：<strong>激光雷达环境感知</strong>、<strong>点云处理</strong>、<strong>三维场景重建</strong>、<strong>无人机数字孪生</strong>与<strong>低空具身智能</strong>。以第一作者在 <em>Remote Sensing</em>（SCI Q1）发表森林三维重建相关论文，拥有实景三维建模、无人机航测外业采集、传感器数据数字化重建项目经历。学科竞赛方面，曾获数学建模竞赛、金砖国家技能大赛、易智瑞杯等多项国家级赛事奖项。</p>
    <p>熟练使用 Python、Java、C++ 编程语言；掌握 SfM-MVS、3DGS、NeRF 等三维重建算法；熟悉 PCL、Open3D、OpenCV、NumPy、PyTorch 等计算机视觉与点云处理开源库；掌握 LiDAR 原始数据解析、点云配准、去噪、分割、特征提取；具备 SLAM 基础理论与工程实践经验，能够完成无人机航线规划、位姿解算；熟悉 ArcGIS Pro、Cesium 引擎，掌握 WebGIS 前端开发，可完成三维场景渲染、数字孪生可视化搭建；了解点云深度学习基础、目标检测、场景语义分割，能够独立完成从传感器原始数据预处理、几何重建、特征分析到三维场景可视化展示的完整工程链路开发。</p>
    <p>业余爱好羽毛球、硬笔书法与阅读。</p>
  </div>
</div>

<!-- ============ Recent News ============ -->

<section class="flat-section">
  <h1>近期新闻</h1>
  <ul class="news-list">
    <li><span class="news-date">2026-09</span> 成功保研至重庆大学自动化学院电子信息专业（嘉陵江实验室），祝贺！🎉</li>
    <li><span class="news-date">2026-05</span> 论文 <a href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins</a> 被 <em>Remote Sensing</em> 接收（JCR Q1，IF=4.3）</li>
    <li><span class="news-date">2025-12</span> 获国家励志奖学金</li>
    <li><span class="news-date">2025-12</span> 获一带一路暨金砖国家技能发展与技术创新大赛（时空智能应用创新赛项）<strong>国家级二等奖（排名 1）</strong></li>
    <li><span class="news-date">2024-09</span> 获易智瑞杯中国大学生 GIS 软件开发竞赛（地图故事组）<strong>国家级一等奖（排名 1）</strong></li>
  </ul>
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

---
permalink: /zh/research/
title: "科研"
lang: zh
author_profile: false
---

<div class="ed-container">
  <header class="ed-page-header">
    <div class="ed-page-header__main">
      <h1>科研与项目</h1>
      <p class="ed-page-lead">围绕三维重建、激光雷达感知、WebGIS 与低空具身智能展开的学术研究与工程实践。</p>
    </div>
    <a class="ed-header-cta" href="https://github.com/ZixiangZhouSCAU" target="_blank" rel="noopener">
      <i class="fab fa-github" aria-hidden="true"></i>
      <span>GitHub 开源仓库 ↗</span>
    </a>
  </header>

  <section class="ed-section">
    <div class="ed-sec-head">
      <h2>论文发表</h2>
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
        <p class="ed-pub-card__authors"><strong>周子翔</strong>（第一作者）, Yongkang Chen*, et al.</p>
        <p class="ed-pub-card__abs">提出一种 LiDAR 几何先验引导的 3DGS 训练框架。通过从粗到精的多模态点云配准对齐手持 LiDAR 与无人机影像点云，以体素下采样 + 统计滤波提取几何锚点作为 3DGS 初始化先验，结合语义感知自适应优化与几何正则化项，有效抑制树干体积伪影。</p>
        <ul class="ed-points">
          <li>胸径（DBH）测量精度达 <strong>R² = 0.848，RMSE = 2.705 cm</strong></li>
          <li>PSNR / SSIM / LPIPS 指标全面优于 Baseline（vanilla 3DGS &amp; NeRF）</li>
        </ul>
        <div class="ed-card-actions">
          <a class="ed-link-btn" href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">阅读论文 ↗</a>
        </div>
      </div>
    </article>
  </section>

  <section class="ed-section">
    <div class="ed-sec-head">
      <h2>工程与科研项目</h2>
    </div>

    <div class="ed-stack">
      <article class="ed-pub-card">
        <div class="ed-pub-card__media">
          <img src="{{ '/images/linktool.webp' | relative_url }}" alt="LinkTool" loading="lazy">
        </div>
        <div class="ed-pub-card__body">
          <div class="ed-meta-row">
            <span class="ed-pill">LLM4GIS · 国家级大创</span>
            <span class="ed-meta-text">核心成员（#2）· 2025.04 – 至今</span>
          </div>
          <h3 class="ed-pub-card__title">LinkTool：基于大语言模型与 MCP 协议驱动的多智能体 GIS 空间分析插件</h3>
          <p class="ed-pub-card__abs">针对 GIS 软件学习成本高的问题，构建基于大语言模型与 MCP 协议的多智能体工作流系统。通过 Claude Code Plugin + ArcPy MCP 调度多智能体协同作业，结合动态工作流机制细粒度编排 GIS 工具链，实现复杂空间分析的自动执行与验证。</p>
          <ul class="ed-points">
            <li>自然语言 GIS 操作：集成 5 个专用 Agent、6 个 MCP 服务器、12 项 Skill 工作流，批量任务处理效率提升约 3 倍</li>
            <li>获易智瑞杯中国大学生 GIS 软件开发竞赛国家级一等奖</li>
          </ul>
        </div>
      </article>

      <article class="ed-pub-card">
        <div class="ed-pub-card__media">
          <img src="{{ '/images/cloud-gis.webp' | relative_url }}" alt="山川云途云 GIS 系统" loading="lazy">
        </div>
        <div class="ed-pub-card__body">
          <div class="ed-meta-row">
            <span class="ed-pill">WebGIS · Vue3 + CesiumJS</span>
            <span class="ed-meta-text">第一负责人 · 2025.05 – 至今</span>
          </div>
          <h3 class="ed-pub-card__title">山川云途：基于 Vue3 与 CesiumJS 的云 GIS 野外实习教学系统</h3>
          <p class="ed-pub-card__abs">一套将高校野外实习全流程数字化的云 GIS 教学管理系统。主导全栈架构设计与技术选型，基于 GitHub 建立标准化版本协作流程，并使用 Vue3 + CesiumJS 完成三维地理场景加载、空间交互与可视化展示。</p>
          <ul class="ed-points">
            <li>已正式上线投入教学使用，累计服务高校师生上千名</li>
            <li>获软件著作权 1 项（第一权利人）；2026 年广东省大学生计算机设计大赛省级三等奖</li>
          </ul>
        </div>
      </article>
    </div>
  </section>

  <section class="ed-section">
    <div class="ed-sec-head">
      <h2>实习经历</h2>
    </div>

    <div class="ed-stack">
      <article class="ed-pub-card ed-pub-card--text-only">
        <div class="ed-pub-card__body">
          <div class="ed-meta-row">
            <span class="ed-pill">科研实习</span>
            <span class="ed-meta-text">广东广州 · 2026.11 – 至今</span>
          </div>
          <h3 class="ed-pub-card__title">中地集团 · 科研实习生</h3>
          <p class="ed-pub-card__abs">协助自然资源、国土空间相关课题研究，开展 GIS 与遥感空间数据处理、图件制作、文献调研；参与科研报告、项目申报及成果材料撰写整理，配合开展项目调研、数据质控与成果汇报，做好科研资料归档，支撑课题落地与技术成果转化。</p>
        </div>
      </article>

      <article class="ed-pub-card">
        <div class="ed-pub-card__media">
          <img src="{{ '/images/ldy.png' | relative_url }}" alt="广东省林业调查规划院" loading="lazy">
        </div>
        <div class="ed-pub-card__body">
          <div class="ed-meta-row">
            <span class="ed-pill">GIS 工程实习</span>
            <span class="ed-meta-text">广东广州 · 2025.06 – 2025.08</span>
          </div>
          <h3 class="ed-pub-card__title">广东省林业调查规划院 · GIS 工程师（实习）</h3>
          <p class="ed-pub-card__abs">作为核心开发成员参与省级林草湿荒资产清查重点项目，以第三次全国国土调查数据为本底，支撑全省 124 个县域的自然资源资产清查业务落地。使用 C# 完成业务管理系统前端交互模块、GIS 空间分析工具与资产价值核算模块的设计与开发，将单县域数据处理周期从 3–5 天压缩至 24 小时以内。</p>
        </div>
      </article>
    </div>
  </section>
</div>

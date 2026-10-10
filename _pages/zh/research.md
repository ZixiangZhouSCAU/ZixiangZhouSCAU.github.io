---
permalink: /zh/research/
title: "科研"
lang: zh
author_profile: false
---

<section class="flat-section">
  <h1>科研项目</h1>

  <div class="pub-card">
    <div class="pub-card-media">
      <img src="/images/linktool.webp" alt="LinkTool" loading="lazy">
    </div>
    <div class="pub-card-body">
      <h3 class="pub-card-title">LinkTool：基于大语言模型与 MCP 协议驱动的多智能体 GIS 空间分析插件</h3>
      <p class="pub-card-authors">核心成员（#2）· 国家级大学生创新训练项目（2025.04 – 至今）</p>
      <p class="pub-card-abs">针对 GIS 软件学习成本高的问题，构建基于大语言模型与 MCP 协议的多智能体工作流系统。通过 Claude Code Plugin + ArcPy MCP 调度多智能体协同作业，结合 Claude Dynamic Workflow 机制细粒度编排 GIS 工具链，实现复杂空间分析的自动执行与验证。</p>
      <ul class="pub-card-points">
        <li>自然语言 GIS 操作：集成 5 个专用 Agent、6 个 MCP 服务器、12 项 Skill 工作流，批量任务处理效率提升约 3 倍</li>
        <li>获易智瑞杯中国大学生 GIS 软件开发竞赛一等奖</li>
      </ul>
    </div>
  </div>

  <div class="pub-card">
    <div class="pub-card-media">
      <img src="/images/cloud-gis.webp" alt="Cloud GIS Field Practice System" loading="lazy">
    </div>
    <div class="pub-card-body">
      <h3 class="pub-card-title">山川云途：基于 Vue3 与 CesiumJS 的云 GIS 野外实习教学系统</h3>
      <p class="pub-card-authors">第一负责人 · 2025.05 – 至今</p>
      <p class="pub-card-abs">一套云 GIS 教学管理系统，将野外实习全流程数字化。我主导全栈技术架构设计与技术选型，基于 GitHub 建立标准化版本管理体系，并使用 Vue3 + CesiumJS 完成 WebGIS 前端开发，实现三维地理场景加载、空间交互与可视化展示。</p>
      <ul class="pub-card-points">
        <li>已正式上线投入教学使用，累计服务高校师生上千名</li>
        <li>软件著作权 1 项（第一权利人）；2026 年广东省大学生计算机设计大赛三等奖</li>
      </ul>
    </div>
  </div>

  <div class="pub-card">
    <div class="pub-card-media">
      <img src="/images/RSFlow.webp" alt="LiDAR-Guided 3DGS" loading="lazy">
    </div>
    <div class="pub-card-body">
      <h3 class="pub-card-title"><a href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">LiDAR 引导的语义三维高斯泼溅森林数字孪生重建</a></h3>
      <p class="pub-card-authors">第一作者 · <em>Remote Sensing</em>, 2026, 18(11), 1696（JCR Q1, IF=4.3）</p>
      <p class="pub-card-abs">提出一种 LiDAR 几何先验引导的 3DGS 训练框架。通过从粗到精的多模态点云配准对齐手持 LiDAR 与无人机影像点云，以体素下采样 + 统计滤波提取几何锚点作为 3DGS 初始化先验，结合语义感知自适应优化与几何正则化项，减少树干体积伪影。</p>
      <ul class="pub-card-points">
        <li>DBH 测量精度达 R² = 0.848，RMSE = 2.705 cm</li>
        <li>PSNR / SSIM / LPIPS 指标全面优于 Baseline（vanilla 3DGS &amp; NeRF）</li>
      </ul>
      <a class="pub-card-link" href="https://doi.org/10.3390/rs18111696" target="_blank" rel="noopener">论文 ↗</a>
    </div>
  </div>
</section>

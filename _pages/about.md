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

<span class='anchor' id='biography'></span>

# 个人简介

我是周子翔，华南农业大学地理信息科学专业在读本科生，研究方向为**三维信息处理与应用、点云智能处理、GIS 开发、LLM4GIS**。2024 年 3 月转入资源环境学院地理信息科学专业，预计获得推免资格。

<div class="profile-highlight-block">
  <div class="profile-highlight-item"><span class="profile-highlight-label">学业成绩</span><span class="profile-highlight-value">GPA 4.31/5.00（专业前 5%，5/100）</span></div>
  <div class="profile-highlight-item"><span class="profile-highlight-label">英语水平</span><span class="profile-highlight-value">CET-6 486</span></div>
</div>

科研素养方面，具备中英文文献检索、阅读与写作能力，拥有国内外期刊投稿经验；熟练运用 Zotero 管理文献；熟悉 GIS 三维重建领域前沿方法；掌握 Git，可熟练运用 GitHub 进行分支管理、代码审查与项目管理。专业技能方面，熟练掌握 ArcGIS、ENVI 等 GIS 软件；熟悉 CloudCompare 点云处理工具；可独立操作无人机、激光扫描仪完成数据外业采集；熟悉前后端 WebGIS 开发技术；了解 PyTorch 深度学习框架；具备 Vibe Coding 实操能力。

<span class='anchor' id='-jyjl'></span>

# 教育背景

- **2024.03 - 至今**：华南农业大学（双一流） 资源环境学院 地理信息科学
- **2023.09 - 2024.03**：华南农业大学 工程学院 农业机械化及其自动化

<span class='anchor' id='-rysh'></span>

# 个人荣誉

- 国家励志奖学金（2025）
- 华南农业大学二等奖学金（2025）
- 华南农业大学"优秀学生"（2025）
- 华南农业大学"优秀共青团员"（2026）

<span class='anchor' id='-kkyj'></span>

# 科研经历

兴趣方向：三维信息处理与应用；点云智能处理；GIS 开发；LLM4GIS

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">RS 2026 · Q2</div><img src='images/RSFlow.png' alt="LiDAR 引导的 3DGS" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins**（第一作者，2025.11 - 2026.04）

  **Zixiang Zhou**, Yongkang Chen*, Yuzhen Deng, et al. *Remote Sens.*, 2026, 18(11), 1696. (SCI, Q2)

  [[Paper]](https://doi.org/10.3390/rs18111696) [[BibTeX]](https://github.com/ZixiangZhouSCAU/ZixiangZhouSCAU.github.io/blob/main/pdf/zhou2026lidar.bib)

  **研究简介：**现有 3DGS 方法依赖影像进行林分场景重建，但其高斯基元缺乏几何约束，难以精确重建几何结构，进而制约林业参数的提取精度。针对上述问题，本研究提出了一种 LiDAR 几何先验引导的 3DGS 训练框架。

  - 设计了体素降采样 + 统计滤波的几何锚点提取算法，采用多模态点云配准方法将 LiDAR 点云转为 3DGS 初始化先验。
  - 以 LiDAR 点云引导高斯基元优化，提出语义感知自适应优化策略，设计几何正则化项 L_geo，减少了树干体积伪影现象。

  **研究成果：**DBH 测量精度达 R² = 0.848，RMSE = 2.705 cm，PSNR/SSIM/LPIPS 等指标全面优于 baseline。

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.04 - 至今</div><img src='images/ESRI.jpg' alt="LinkTool" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **LinkTool: Multi-Agent GIS Spatial Analysis Plugin Driven by LLM and MCP Protocol**（核心成员，国家级大学生创新训练项目，2025.04 - 至今）

  本项目针对 GIS 软件学习成本高的问题，设计了一个基于大语言模型与 MCP 协议的多 Agent 智能工作流系统。

  - 通过 Claude Code Plugin + ArcPy MCP 的方式，调度多 Agent 协同作业。
  - 结合 Claude Dynamic Workflow 机制，细粒度编排 GIS 工具链，实现复杂空间分析的自动执行与验证。

  **研究成果：**完成 Claude Code 插件开发，支持自然语言 GIS 操作，集成 5 个专用 Agent、6 个 MCP 服务器、12 项技能工作流。项目获得易智瑞杯中国大学生 GIS 软件开发竞赛一等奖。

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.05 - 至今</div><img src='images/tx.png' alt="虚拟丹霞项目" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **基于云 GIS 的自然地理野外实习教学管理系统**（负责人，2025.05 - 至今）

  本项目是一个基于云 GIS 构建的自然地理野外实习教学管理系统，实现了实习全流程数字化，提升教学质量。

  - 本人主导项目全栈技术架构设计与技术选型，并基于 GitHub 搭建代码仓库，建立了标准化版本管理体系。
  - 基于 Vue3 + CesiumJS 技术栈完成 WebGIS 前端开发，实现三维地理场景加载、空间交互与可视化展示等核心功能。

  **项目成果：**(1) 项目已正式上线并投入教学使用，累计服务高校师生上千名；(2) 本项目获计算机软件著作权 1 项（本人为第一权利人），项目成果获 2026 年广东省大学生计算机设计大赛三等奖。

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.07 - 2026.03</div><img src='images/sensors2022.svg' alt="TREES-LLM" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **TREES-LLM: Tree Reasoning and Enhanced Extraction System based on LLM**（负责人，2025.07 - 2026.03）

  **研究简介：**激光点云树木参数提取依赖人工交互，效率较低。本项目融合 LLM 与点云模型，开发了一种端到端分析平台。

  - 采用 PointNet++ 实现地面/树木语义分割，Taubin 圆拟合提取 DBH，SimplePointNet 回归树高与冠幅。
  - 构建林业专业知识库。采用意图分类器路由用户查询，结合编码器的结构化参数与 RAG 结果，调用 LLM 生成回答。

</div>
</div>

<span class='anchor' id='-xkjingsai'></span>

# 学科竞赛

<div class="awards-grid">

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.12 · 国家级</div><img src='images/BRICS.jpg' alt="金砖竞赛" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">二等奖</span> <b>队长</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 年一带一路暨金砖国家技能发展与技术创新大赛·时空智能应用创新赛项</b>（A 类竞赛，国家级二等奖）</p>
<p>本赛项由教育部主办，采用 4 人组队线下参赛形式，要求队伍使用 GIS 软件限时完成一系列空间分析任务。作为团队技术核心，主导完成空间分析任务。带领团队在 2.5 小时的限定时间内，完成了遥感影像配准、无人机航线规划、网络分析等多项 GIS 分析任务，最终以全国前 30% 的成绩获得二等奖。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.09 · 省部级</div><img src='images/MCM.png' alt="中国大学生数模" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">二等奖</span> <b>队长</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 年广东省大学生数学建模竞赛</b>（B 类竞赛，省部级二等奖）</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2026.05 · 省部级</div><img src='images/tx.png' alt="计算机设计大赛" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">三等奖</span> <b>核心成员</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2026 年广东省大学生计算机设计大赛</b>（B 类竞赛，省部级三等奖）</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2024.09 · 国家级</div><img src='images/ESRI.jpg' alt="Esri Cup" width="50%"></div>
<div class="award-image-meta">
  <span class="award-level">一等奖</span> <b>队长</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2024 年易智瑞杯中国大学生 GIS 软件开发竞赛·地图故事组</b>（中国测绘学会，国家级一等奖）</p>

</div>
</div>

</div>

<span class='anchor' id='-sjjl'></span>

# 实践经历

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.06 - 2025.08</div><img src='images/ldy.png' alt="实习" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- *2025.06 - 2025.08*，广东省林业调查规划院（广东广州），**技术工程师（实习）**

  作为开发骨干，参与省级国土部门项目，依托第三次全国国土调查成果，进行全省 124 个县的林草湿荒资产清查。使用 C# 完成页面设计、空间分析及地价计算等模块的开发，将单县域数据处理时长从 3-5 天压缩至 24 小时以内。

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2024.09 - 2025.09</div><img src='images/SCAU_logo.png' alt="计算机维护队" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- *2024.09 - 2025.09*，华南农业大学计算机维护队，**部门负责人**

  校级社团，无偿为全校师生提供电脑维修服务。

</div>
</div>

<span class='anchor' id='-jnjn'></span>

# 基础技能

<div class="skills-grid">
  <div class="skill-card">
    <div class="skill-card-title">📚 科研素养</div>
    <ul>
      <li>中英文文献检索、阅读与写作能力</li>
      <li>国内外期刊投稿经验</li>
      <li>Zotero 文献管理</li>
      <li>熟悉 GIS 三维重建领域前沿方法</li>
      <li>Git / GitHub 分支管理、代码审查与项目管理</li>
    </ul>
  </div>
  <div class="skill-card">
    <div class="skill-card-title">🗺️ 专业技能</div>
    <ul>
      <li>ArcGIS、ENVI 等 GIS 软件</li>
      <li>CloudCompare 点云处理工具</li>
      <li>无人机、激光扫描仪外业数据采集</li>
      <li>前后端 WebGIS 开发技术</li>
      <li>PyTorch 深度学习框架</li>
      <li>Vibe Coding 实操能力</li>
    </ul>
  </div>
</div>

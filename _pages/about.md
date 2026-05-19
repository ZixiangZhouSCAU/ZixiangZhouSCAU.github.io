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

我是周子翔（Jayce Zhou），现为华南农业大学地理信息科学专业在读本科生。研究兴趣方向三维空间信息处理、激光雷达点云智能处理、GIS 应用开发及大语言模型驱动的三维场景生成。2024 年 3 月以综合成绩第一名转入测绘与地理信息系，师从陈永康副教授。已在中科院2区期刊 <i>Remote Sensing</i> 发表 SCI 期刊论文 1 篇，作为第一完成人，累计获批计算机软件著作权 3 项。

<div class="profile-highlight-block" style="font-size: 1.05em; line-height: 1.9; border: 1px solid #dcdcdc; background: #fafafa; padding: 10px 14px; margin: 8px 0 14px 0;">
  <div><b>学业成绩：</b>GPA 4.30/5.00（5/98）</div>
  <div><b>英语水平：</b>CET-6 486；CET-4 479</div>
  <div><b>代表课程：</b>高等数学 AI（98）；WebGIS 开发（95）；数字制图（100）；GIS 应用（91）；空间分析（90.8）</div>
</div>

我具备良好的中英文文献检索、学术阅读与技术写作能力，并有国内外期刊写作投稿经验。熟悉 Zotero 参考文献管理与文档排版流程。在技术层面，我掌握 GIS 方向的现代三维重建方法，熟悉Git与Github操作，可运用 ArcGIS、CloudCompare、Cesium 与 GeoServer 进行科研与工程开发。熟悉Vibe Coding方法。

## 教育经历

- 2023.09 - 2024.03：华南农业大学 工程学院 农业机械化及其自动化
- 2024.03 - 至今：华南农业大学 资源与环境学院 地理信息科学

## 荣誉与奖项

- 国家励志奖学金（2025）
- 华南农业大学二等奖学金（2025）
- 华南农业大学三等奖学金（2024）
- 华南农业大学“自强之星”提名（2025）
- 华南农业大学优秀学生（2025）
- 华南农业大学优秀共青团员（2026）

<span class='anchor' id='-lwzl'></span>

# 科研经历

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">RS 2026</div><img src='images/RSFlow.png' alt="LiDAR 引导的 3DGS 流程" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **Zixiang Zhou**, Yongkang Chen*, Yuzhen Deng et al.  
  **LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins**.  
  *Remote Sensing*, 2026, 22(9): 3587. (SCI, Q2)

[[网页]](https://dx.doi.org/10.3390/s22093587) [[预览]](https://github.com/tangjyan/tangjyan.github.io/blob/main/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf) [[PDF]](/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf)

<p><strong>摘要：</strong>森林数字孪生在现代精准林业中具有重要价值，可支撑生物量估算与碳循环监测。现有三维重建方法在复杂林下环境中常难以兼顾结构精度与真实感渲染质量。本文提出语义约束的 3D Gaussian Splatting 框架，融合手持 LiDAR 点云与无人机影像，提升初始化稳定性、几何一致性与渲染质量。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">测绘通报 2026</div><img src='images/sensors2022.svg' alt="倾斜摄影与 3DGS 融合" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- Lang Zhong, **Zixiang Zhou**, Zhenghan Xiong, Yongkang Chen*, Yuzhen Deng, Feiying Cai, Peixi Li, Zhefan Li.  
  **A Real-Scene 3D Reconstruction Method via Oblique Photography and 3D Gaussian Splatting Fusion**.  
  *Bulletin of Surveying and Mapping*, 2026, 22(9): 3587. (核心期刊)

[[网页]](https://dx.doi.org/10.3390/s22093587) [[预览]](https://github.com/tangjyan/tangjyan.github.io/blob/main/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf) [[PDF]](/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf)

</div>
</div>

<span class='anchor' id='-ryjx'></span>

# 项目经历

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">项目 01</div><img src='images/tx.png' alt="虚拟丹霞项目" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **虚拟丹霞：丹霞山三维地理实践平台**

  构建集地理数据浏览、三维场景交互与地质特征展示于一体的虚拟实践平台，用于教学场景。项目重点在地形可视化、野外路线复现与混合式教学的交互支撑。

  **技术要点：**三维场景构建、GIS 空间数据组织与 Web 端交互可视化。

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">项目 02</div><img src='images/ESRI.jpg' alt="GIS 分析平台" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **粤林通——基于 ArcObjects 的 GIS 分析平台**

  开发面向典型空间分析流程的桌面 GIS 平台，包含数据管理、制图功能与专题分析模块。采用组件化架构以提升复用性与规范化。

  **技术要点：**ArcObjects 二次开发、空间分析流程封装与桌面 GIS 集成。

</div>
</div>

# 竞赛经历

<div class="awards-grid">

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.11</div><img src='images/BRICS.jpg' alt="金砖竞赛" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">二等奖</span> <b>队长</b>
  <p><a href="https://zyhjxy.scau.edu.cn/2025/1209/c19378a424200/page.htm">[学校公告]</a></p>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 一带一路暨金砖国家技能发展与技术创新大赛</b></p>
<p>负责项目方案设计与答辩，完成以数字技能应用为核心的一体化实践方案。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.1</div><img src='images/MCM2.png' alt="MCM 2025" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">H 奖</span> <b>队长</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 美国大学生数学建模竞赛（MCM/ICM）</b></p>
<p>负责建模方案设计、技术写作与结果可视化，形成完整可复现的解题流程。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.10</div><img src='images/MCM.png' alt="中国大学生数模" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">二等奖</span> <b>核心成员</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 中国大学生数学建模竞赛（广东赛区）</b></p>
<p>参与关键算法实现、实验验证与模型优化，支撑团队成果。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2024.9</div><img src='images/ESRI.jpg' alt="Esri Cup" width="50%"></div>
<div class="award-image-meta">
  <span class="award-level">一等奖</span> <b>队长</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2024 Esri Cup 中国 GIS 开发大赛</b></p>
<p>组织完成从方案设计到系统实现与最终展示的全流程，获得全国一等奖。</p>

</div>
</div>

</div>

<span class='anchor' id='-xshy'></span>

# 学术会议

<div class="conference-grid">
  <figure class="conference-card">
    <img src="images/ESRI2025.jpg" alt="2025 地理空间技术创新大会">
    <figcaption>2025 地理空间技术创新大会 · 北京（最右）</figcaption>
  </figure>
  <figure class="conference-card">
    <img src="images/CCIG2025.jpg" alt="第二届全国信息地理学大会">
    <figcaption>第二届全国信息地理学大会 · 四川成都</figcaption>
  </figure>
</div>

<span class='anchor' id='-gzsx'></span>

# 实习经历

<div class='paper-box'><div class='paper-box-image'><div><img src='images/ldy.png' alt="实习" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- *2025.6 - 2025.8*，广东省林业调查规划院，技术工程师，中国广州

</div>
</div>

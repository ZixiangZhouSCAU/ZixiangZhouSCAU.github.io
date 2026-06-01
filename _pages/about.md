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

我是周子翔，现为华南农业大学地理信息科学专业在读本科生，研究方向为**三维信息处理与应用、LiDAR 点云智能处理、GIS 开发、LLM4GIS 及具身智能**。2024 年 3 月以综合成绩第一名转入测绘与地理信息系，师从陈永康副教授。已在中科院 2 区期刊 *Remote Sensing* 发表 SCI 论文 1 篇，作为第一完成人获批计算机软件著作权 1 项，已确定获得保研资格。

<div class="profile-highlight-block">
  <div class="profile-highlight-item"><span class="profile-highlight-label">学业成绩</span><span class="profile-highlight-value">GPA 4.30/5.00（专业 5/98，综合 3/98）</span></div>
  <div class="profile-highlight-item"><span class="profile-highlight-label">英语水平</span><span class="profile-highlight-value">CET-6 486</span></div>
  <div class="profile-highlight-item"><span class="profile-highlight-label">代表课程</span><span class="profile-highlight-value">高等数学 AI（98）；WebGIS 开发（95）；数字地图制图（100）；GIS 应用（91）；空间分析（90.8）</span></div>
</div>

具备良好的中英文文献检索、学术阅读与技术写作能力，熟练使用 Zotero 进行文献管理。编程技能涵盖 Python 数据处理、大语言模型（LLM）应用、Office 办公套件及 LaTeX 排版；GIS 方面熟练操作 ArcGIS、ENVI 等专业软件；熟悉 Cesium、GeoServer 等 WebGIS 技术栈；自机器学习与深度学习基础；熟练运用 Git 与 AI 编程工具。

研究兴趣涵盖三维信息处理与应用（三维重建、3D Gaussian Splatting）、LiDAR 点云智能处理（林业参数提取、林分场景理解）、GIS 开发（WebGIS 前后端、桌面 GIS 二次开发）、LLM4GIS（大语言模型与地理信息科学结合）以及具身智能。

<span class='anchor' id='-jyjl'></span>

# 教育经历

- **2024.03 - 至今**：华南农业大学 资源与环境学院 地理信息科学（综合测评第一转入）
- **2023.09 - 2024.03**：华南农业大学 工程学院 农业机械化及其自动化

<span class='anchor' id='-ryjx'></span>

# 科研经历

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">RS 2026 · Q2</div><img src='images/RSFlow.png' alt="LiDAR 引导的 3DGS 流程" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **Zixiang Zhou**, Yongkang Chen*, Yuzhen Deng, et al.
  **LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins**.
  *Remote Sensing*, 2026, 22(9): 3587. (SCI, Q2)

[[DOI]](https://doi.org/10.3390/rs18093587) [[BibTeX]](https://github.com/ZixiangZhouSCAU/ZixiangZhouSCAU.github.io/blob/main/pdf/zhou2026lidar.bib)

<p><strong>Abstract:</strong> Forest digital twins play a crucial role in modern precision forestry by supporting biomass estimation and carbon cycle monitoring. However, existing 3D reconstruction methods struggle to simultaneously achieve metric-level structural accuracy and visual realism in complex understory environments. This study proposes a semantically constrained 3D Gaussian Splatting framework that fuses handheld LiDAR point clouds with unmanned aerial vehicle imagery. First, a multi-modal fusion mechanism is constructed to extract geometric anchors from registered LiDAR data for precise 3DGS spatial initialization, which mitigates rendering artifacts and geometric drift caused by poor initialization in purely visual methods. Second, a semantic regularization optimization strategy is proposed to realize differentiated modeling of tree trunks and canopies, effectively balancing the structural accuracy of rigid trunks and the photorealistic rendering of non-rigid canopies. Experiments conducted on three study plots demonstrate that the proposed approach achieves an average PSNR of 24.94 dB, SSIM of 0.773, and LPIPS of 0.231 across all plots, outperforming standard NeRF and baseline 3DGS, while enabling DBH estimation with R² = 0.848 and RMSE = 2.705 cm. This method provides a solution for high-fidelity forest digital twin construction in open-canopy forest environments such as urban and campus forests.</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">In Preparation</div><img src='images/sensors2022.svg' alt="TREES-LLM" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **Zixiang Zhou**, Yongkang Chen*, Ziwei Chen, et al.
  **TREES-LLM: Tree Reasoning and Enhanced Extraction System based on LLM for Point Cloud Analysis**.
  (In Preparation)

  <p><strong>摘要：</strong>针对点云树木参数提取依赖人工交互的问题，提出基于 LLM 的端到端树木分析框架。技术路线为：点云编码器提取语义特征 → 特征离散化为 token 序列 → 接入大语言模型实现场景理解与智能问答。系统支持单木级分割与林分级分析，提取 DBH 等林业关键参数，并集成林业知识库实现智能问答与报告自动生成。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">核心期刊 · 在投</div><img src='images/sensors2022.svg' alt="倾斜摄影与 3DGS 融合" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- Lang Zhong, **Zixiang Zhou**, Zhenghan Xiong, Yongkang Chen*, Yuzhen Deng, Feiying Cai, Peixi Li, Zhefan Li.
  **A Real-Scene 3D Reconstruction Method via Oblique Photography and 3D Gaussian Splatting Fusion**.
  *地理与地理信息科学*, 2026. (核心期刊, 在投)

</div>
</div>

<span class='anchor' id='-xmxj'></span>

# 项目经历

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">大创项目</div><img src='images/tx.png' alt="虚拟丹霞项目" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **虚拟丹霞：基于云 GIS 的自然地理野外实习教学管理系统**（大创项目，核心成员）

  基于云 GIS 构建自然地理野外实习教学管理系统，实现实习全流程数字化，提升教学管理效率。负责参与项目整体技术架构规划与方案设计，基于 GitHub 搭建代码仓库并建立标准化版本管理体系，规范分支开发、代码审查与合并流程；基于 Vue3 框架结合 CesiumJS 引擎完成 WebGIS 前端开发，实现三维地理场景加载、空间交互与可视化展示；参与项目后端 PostgreSQL 数据库的重构与维护。

  项目已部署落地（累计服务高校学生上千名），获计算机软件著作权 1 项（本人为第一权利人），并于 2026 年获广东省大学生计算机设计大赛三等奖。

  **技术要点：**Vue3 + CesiumJS 前端开发、PostgreSQL 数据库管理、Git 版本控制。

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">实习产出</div><img src='images/ESRI.jpg' alt="GIS 分析平台" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **粤林通——基于 ArcObjects 的 GIS 分析平台**

  开发面向典型空间分析流程的桌面 GIS 平台，用于林草清查等业务场景。采用组件化架构以提升复用性与规范化。

  负责使用 C# 语言进行 ArcGIS 插件二次开发，完成页面设计、空间分析及地价计算模块的编写，并结合 Claude Code 等 AI 工具辅助开发。交付林草清查专用分析插件，实现林草湿地资产清查全流程自动化处理，支撑全省 124 个县域清查工作落地；相较于传统人工方式，数据处理效率提升 80% 以上，核算准确率达 99%，插件纳入院林业 GIS 工具库。

  **技术要点：**ArcObjects 二次开发（C#）、空间分析流程封装、桌面 GIS 集成。

</div>
</div>

<span class='anchor' id='-jssx'></span>

# 竞赛经历

<div class="awards-grid">

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.11 · 国家级</div><img src='images/BRICS.jpg' alt="金砖竞赛" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">二等奖</span> <b>第一负责人</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 年一带一路暨金砖国家技能发展与技术创新大赛·时空智能应用创新赛项</b>（A 类竞赛，国家级二等奖）</p>
<p>本赛项由易智瑞公司承办，采用 4 人组队线下参赛形式，要求使用 GIS 软件限时完成一系列空间分析任务。带领团队在 2.5 小时内完成遥感影像配准、数据拓扑修复、无人机航线规划、网络分析、三维空间分析等多项任务，以全国前 30% 的成绩获得二等奖。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025 · 国家级</div><img src='images/ESRI.jpg' alt="GIS 技能竞赛" width="50%"></div>
<div class="award-image-meta">
  <span class="award-level">一等奖</span> <b>队员</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 年第十一届全国大学生 GIS 技能竞赛·GIS 应用赛道</b>（A 类竞赛，国家级一等奖）</p>
<p>本赛项由中国地理信息产业协会主办，要求在限定时间内使用 GIS 软件完成完整业务流。承担方案设计、关键操作与成果呈现，最终获全国一等奖。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2024.09 · 国家级</div><img src='images/ESRI.jpg' alt="Esri Cup" width="50%"></div>
<div class="award-image-meta">
  <span class="award-level">一等奖</span> <b>第一负责人</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2024 年易智瑞杯中国大学生 GIS 软件开发竞赛·地图故事组</b>（国家级一等奖）</p>
<p>组织完成从方案设计到系统实现与最终展示的全流程，获得全国一等奖。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.09</div><img src='images/MCM.png' alt="中国大学生数模" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">二等奖</span> <b>共同第一负责人</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 年广东省大学生数学建模竞赛</b>（B 类竞赛，省部级二等奖）</p>
<p>参与关键算法实现、实验验证与模型优化，支撑团队成果。</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.01</div><img src='images/MCM2.png' alt="MCM 2025" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">成功参赛</span> <b>队长</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 美国大学生数学建模竞赛（MCM/ICM）</b></p>
<p>负责建模方案设计、技术写作与结果可视化，形成完整可复现的解题流程。</p>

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

<span class='anchor' id='-sxjl'></span>

# 实习经历

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.06 - 2025.09</div><img src='images/ldy.png' alt="实习" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- *2025.06 - 2025.09*，广东省林业调查规划院，**GIS 算法工程师（实习）**，中国广州

  作为开发骨干参与省政府国土部门项目，基于全国第三次国土调查成果，使用 C# 语言进行 ArcGIS 插件二次开发。交付"粤林通"林草清查专用分析插件，实现林草湿地资产清查全流程自动化处理，支撑全省 124 个县域清查工作落地；相较于传统人工方式，数据处理效率提升 80% 以上，核算准确率达 99%。

</div>
</div>

<span class='anchor' id='-jnys'></span>

# 技能清单

<div class="skills-grid">
  <div class="skill-card">
    <div class="skill-card-title">💻 编程与工具</div>
    <ul>
      <li>Python 数据处理与脚本开发</li>
      <li>大语言模型（LLM）应用与 AI 编程</li>
      <li>Office 办公套件 · LaTeX 排版</li>
      <li>Zotero 文献管理</li>
    </ul>
  </div>
  <div class="skill-card">
    <div class="skill-card-title">🗺️ GIS 与遥感</div>
    <ul>
      <li>ArcGIS（ArcObjects 二次开发）</li>
      <li>ENVI 遥感影像处理</li>
      <li>WebGIS：Cesium、GeoServer</li>
    </ul>
  </div>
  <div class="skill-card">
    <div class="skill-card-title">📚 学术能力</div>
    <ul>
      <li>中英文文献检索与精读</li>
      <li>学术写作与 SCI 期刊投稿经验</li>
      <li>科研项目全流程推进</li>
    </ul>
  </div>
  <div class="skill-card">
    <div class="skill-card-title">🤖 自学拓展</div>
    <ul>
      <li>机器学习与深度学习基础</li>
      <li>PyTorch 框架了解</li>
      <li>CloudCompare 点云处理</li>
    </ul>
  </div>
</div>

<span class='anchor' id='-rysh'></span>

# 荣誉与奖项

- 国家励志奖学金（2025）
- 华南农业大学二等奖学金（2025）
- 华南农业大学三等奖学金（2024）
- 华南农业大学"自强之星"提名（2025）
- 华南农业大学优秀学生（2025）
- 华南农业大学优秀共青团员（2026）

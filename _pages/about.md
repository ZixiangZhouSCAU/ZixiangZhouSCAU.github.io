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

<h1 style="font-family: 'Times New Roman', 'KaiTi', 'STKaiti', '楷体', 'Kaiti SC', serif; font-weight: 700; font-size: 1.5em;">个人简介</h1>
<div style="font-family: 'Times New Roman', 'KaiTi', 'STKaiti', '楷体', 'Kaiti SC', serif;">
<p style="text-indent: 2em; font-size: 1.125em;">我是周子翔，华南农业大学 2023 级地理信息科学专业本科生，广东深圳人。我的研究兴趣是<strong>三维地理信息重建</strong>、<strong>数字城市与智慧城市构建</strong>、<strong>点云数据处理及应用</strong>等方向。2024 年 3 月，我以<strong>综合成绩第一名</strong>的成绩转入测绘与地理信息系，目前师从陈永康教授（博士毕业于中国科学院遥感应用研究所）。</p>

<div style="font-size: 1.05em; line-height: 1.9; border: 1px solid #dcdcdc; background: #fafafa; padding: 10px 14px; margin: 8px 0 14px 0;">
  <div><b>学习成绩：</b>GPA 4.34/5.00（专业排名 5/98）</div>
  <div><b>英语水平：</b><strong>CET-6 486；</strong>CET-4 479</div>
  <div><b>主修课程：</b>高等数学 AI（98）；WebGIS 开发（95）；数字地图制图（100）；GIS 应用（91）；空间分析（90.8）</div>
</div>

<p style="text-indent: 2em; font-size: 1.125em;">我具备<strong>良好的中英文文献检索、研读与写作能力</strong>，拥有<strong>国内外期刊投稿经验</strong>；具备<strong>优秀的信息搜集与整合能力</strong>，能熟练运用 Zotero 开展文献管理工作，且擅长文档排版与 MathType 公式编辑。<br>&emsp;&emsp;在专业技能层面，我熟悉 GIS 三维重建领域的<strong>前沿技术方法</strong>，掌握 Git 版本管理工具操作；能<strong>熟练使用 ArcGIS、ENVI 等 GIS 专业软件</strong>及<strong>CloudCompare 等点云处理软件</strong>，可<strong>独立操作无人机、手持激光扫描仪</strong>完成外业数据采集；同时熟悉<strong>Cesium、GeoServer 等 WebGIS 技术</strong>，具备<strong>AI 技术编程应用能力</strong>。</p>
<p style="font-size: 1.5em;"><i class="fa fa-graduation-cap" aria-hidden="true"></i> <b>教育经历</b></p>
<ul>
  <li>2023.09 - 2024.03  <a href="https://www.scau.edu.cn/"><img class="png" src="/images/SCAU_logo.png" width="20pt"></a> 华南农业大学 工程学院 农业机械化及其自动化</li>
  <li>2024.03 - 至今  <a href="https://www.scau.edu.cn/"><img class="png" src="/images/SCAU_logo.png" width="20pt"></a> 华南农业大学 资源环境学院 地理信息科学</li>
</ul>
</div>

<p style="font-family: 'Times New Roman', 'KaiTi', 'STKaiti', '楷体', serif; font-size: 1.5em;"><i class="fa fa-trophy" aria-hidden="true"></i> <b>个人荣誉</b></p>
<ul style="font-family: 'Times New Roman', 'KaiTi', 'STKaiti', '楷体', serif;">
  <li>国家励志奖学金（2025）</li>
  <li>华南农业大学二等奖学金（2025）</li>
  <li>华南农业大学三等奖学金（2024）</li>
  <li>华南农业大学“自强之星”提名奖（2025）</li>
  <li>华南农业大学“优秀学生”（2025）</li>
  <li>华南农业大学“优秀共青团员”（2026）</li>
</ul>

<span class='anchor' id='-lwzl'></span>

<h1 style="font-family: '楷体', sans-serif; font-weight: 700; font-size: 1.5em;">科研经历</h1>
<div class='paper-box'><div class='paper-box-image'><div><div class="badge">RS 2026</div><img src='images/RSFlow.png' alt="sym" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- <span style="font-family: 'Times New Roman', Times, serif;">
  <b>Zixiang Zhou</b>, Yongkang Chen*, Yuzhen Deng et al.<br>
  <b>LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins</b>.<br> 
  <i>Remote Sensing</i>, 2026, 22(9): 3587. (SCI, Q2)
</span>
[[网页]](https://dx.doi.org/10.3390/s22093587) [[预览]](https://github.com/tangjyan/tangjyan.github.io/blob/main/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf) [[下载]](/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf)
<p><strong>Abstract:</strong>Forest digital twins play a crucial role in modern precision forestry by supporting biomass estimation and carbon cycle monitoring. However, existing 3D reconstruction methods struggle to simultaneously achieve metric-level structural accuracy and visual realism in complex understory environments. This study proposes a semantically constrained 3D Gaussian Splatting framework that fuses handheld LiDAR point clouds with unmanned aerial vehicle imagery. First, a multi-modal fusion mechanism is constructed to extract geometric anchors from registered LiDAR data for precise 3DGS spatial initialization, which mitigates rendering artifacts and geometric drift caused by poor initialization in purely visual methods. Second, a semantic regularization optimization strategy is proposed to realize differentiated modeling of tree trunks and canopies, effectively balancing the structural accuracy of rigid trunks and the photorealistic rendering of non-rigid canopies. Experiments demonstrate that the proposed approach outperforms standard Neural Radiance Fields and baseline 3D Gaussian Splatting across peak signal-to-noise ratio, structural similarity index and learned perceptual image patch similarity metrics, while enabling centimeter-level diameter at breast height estimation with comparable training efficiency to the baseline. This method resolves the conflict between structural accuracy and visual realism, providing a practical solution for high-fidelity forest digital twin construction.</p>
</div>
</div>
<div class='paper-box'><div class='paper-box-image'><div><div class="badge">测绘通报 2026</div><img src='images/sensors2022.svg' alt="sym" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

-	<span style="font-family: 'Times New Roman', Times, serif;">钟琅, <b><u>周子翔</u></b>, 熊政涵, 陈永康*, 邓钰臻，蔡斐滢, 李佩禧, 李哲凡 .倾斜摄影与三维高斯泼溅融合的实景三维重建方法研究 <b><i><u>测绘通报</u></i></b>, 2026, 22(9): 3587. （北大核心）</span>  
[[网页]](https://dx.doi.org/10.3390/s22093587) [[预览]](https://github.com/tangjyan/tangjyan.github.io/blob/main/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf) [[下载]](/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf)

</div>
</div>

<h1 style="font-family: '楷体', sans-serif; font-weight: 700; font-size: 1.5em;">实践项目</h1>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">Project 01</div><img src='images/tx.png' alt="虚拟丹霞项目示意图" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- <span style="font-family: 'Times New Roman', Times, serif;"><b>虚拟丹霞: 丹霞山 3D 地理实习平台</b></span>

  面向地理实习教学场景，构建集数据浏览、三维场景交互与地学要素展示于一体的虚拟实践平台。项目重点围绕地形地貌可视化、教学路线复现与交互式认知提升，支撑线上线下融合教学。

  <b>技术要点:</b> 三维场景构建、GIS 空间数据组织、Web 端交互可视化。

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">Project 02</div><img src='images/ESRI.jpg' alt="GIS分析平台界面示意图" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- <span style="font-family: 'Times New Roman', Times, serif;"><b>基于 ArcObjects 的 GIS 分析平台软件开发</b></span>

  围绕典型 GIS 空间分析业务流程进行桌面端平台开发，完成数据管理、基础制图与专题分析模块设计。通过组件化方式整合常用地理处理能力，提升分析任务的标准化与可复用性。

  <b>技术要点:</b> ArcObjects 二次开发、空间分析流程封装、桌面 GIS 功能集成。

</div>
</div>

<span class='anchor' id='-ryjx'></span>

# 学科竞赛

<div class="awards-grid">

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.11</div><img src='images/BRICS.jpg' alt="sym" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">二等奖</span> <b>第一负责人</b>
  <p><a href="https://zyhjxy.scau.edu.cn/2025/1209/c19378a424200/page.htm">[学院表彰]</a></p>
</div>
</div>
<div class='paper-box-text' markdown="1">

<div>
  <p style="font-size: 1.125em;"><b>2025一带一路暨金砖国家技能发展与技术创新大赛</b></p>
  <p>作为第一负责人完成项目设计与答辩，围绕数字化技能应用开展综合实践并获得赛事二等奖。</p>
</div>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.1</div><img src='images/MCM2.png' alt="sym" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">Honorable Mention</span> <b>第一负责人</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<div>
  <p style="font-size: 1.125em;"><b>2025年美国大学生数学建模竞赛</b></p>
  <p>主导建模框架搭建、论文撰写与结果可视化，形成完整的问题求解流程并获国际奖项认可。</p>
</div>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.10</div><img src='images/MCM.png' alt="sym" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">二等奖</span> <b>核心成员</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<div>
  <p style="font-size: 1.125em;"><b>2025全国大学生数学建模竞赛（广东省赛区）</b></p>
  <p>负责关键算法实现与实验验证，参与模型优化和技术文档整理，支撑团队取得省赛二等奖。</p>
</div>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2024.9</div><img src='images/ESRI.jpg' alt="sym" width="50%"></div>
<div class="award-image-meta">
  <span class="award-level">一等奖</span> <b>第一负责人</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<div>
  <p style="font-size: 1.125em;"><b>2024易智瑞杯中国大学生GIS开发竞赛</b></p>
  <p>围绕 GIS 应用开发组织方案设计与系统实现，统筹任务分工并完成成果展示，获得全国一等奖。</p>
</div>

</div>
</div>  

</div>

<span class='anchor' id='-xshy'></span>

# 学术会议

<div class="conference-grid">
  <figure class="conference-card">
    <img src="images/ESRI2025.jpg" alt="2025地理信息技术创新大会">
    <figcaption>2025地理信息技术创新大会 · 北京（右一）</figcaption>
  </figure>
  <figure class="conference-card">
    <img src="images/CCIG2025.jpg" alt="第二届全国信息地理学大会">
    <figcaption>第二届全国信息地理学大会 · 四川成都</figcaption>
  </figure>
</div>

<span class='anchor' id='-gzsx'></span>

# 工作实习
<div class='paper-box'><div class='paper-box-image'><div><img src='images/ldy.png' alt="sym" width="100%"></div></div>
<div class='paper-box-text' markdown="1">
- *2025.6 - 2025.8*, 广东省林业调查规划院 技术工程师 广东广州


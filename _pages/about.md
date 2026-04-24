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

# Biography

I am **Zixiang Zhou**, an undergraduate student majoring in Geographic Information Science at South China Agricultural University. My research interests include **3D geospatial reconstruction**, **digital and smart city construction**, and **point-cloud processing and applications**. I transferred to the Department of Surveying and Geographic Information in March 2024 with top comprehensive performance and am currently supervised by Prof. Yongkang Chen.

<div class="profile-highlight-block" style="font-size: 1.05em; line-height: 1.9; border: 1px solid #dcdcdc; background: #fafafa; padding: 10px 14px; margin: 8px 0 14px 0;">
  <div><b>Academic Performance:</b> GPA 4.34/5.00 (Rank 5/98)</div>
  <div><b>English Proficiency:</b> CET-6 486; CET-4 479</div>
  <div><b>Representative Courses:</b> Advanced Mathematics AI (98); WebGIS Development (95); Digital Cartography (100); GIS Applications (91); Spatial Analysis (90.8)</div>
</div>

I have solid experience in Chinese and English literature retrieval, academic reading, and technical writing, with prior manuscript submission experience in domestic and international venues. I am proficient in Zotero-based reference management and document preparation workflows. On the technical side, I am familiar with modern methods in GIS-oriented 3D reconstruction, and I can effectively use ArcGIS, ENVI, CloudCompare, Cesium, and GeoServer for practical research and development tasks.

## Education

- 2023.09 - 2024.03: South China Agricultural University, College of Engineering, Agricultural Mechanization and Automation
- 2024.03 - Present: South China Agricultural University, College of Natural Resources and Environment, Geographic Information Science

## Honors and Awards

- National Encouragement Scholarship (2025)
- Second-Class Scholarship, South China Agricultural University (2025)
- Third-Class Scholarship, South China Agricultural University (2024)
- Nominee, "Self-Improvement Star", South China Agricultural University (2025)
- Outstanding Student, South China Agricultural University (2025)
- Outstanding Youth League Member, South China Agricultural University (2026)

<span class='anchor' id='-lwzl'></span>

# Research Experience

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">RS 2026</div><img src='images/RSFlow.png' alt="LiDAR-guided 3DGS workflow" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **Zixiang Zhou**, Yongkang Chen*, Yuzhen Deng et al.  
  **LiDAR-Guided Semantic 3D Gaussian Splatting for Forest Digital Twins**.  
  *Remote Sensing*, 2026, 22(9): 3587. (SCI, Q2)

[[Web]](https://dx.doi.org/10.3390/s22093587) [[Preview]](https://github.com/tangjyan/tangjyan.github.io/blob/main/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf) [[PDF]](/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf)

<p><strong>Abstract:</strong> Forest digital twins play a crucial role in modern precision forestry by supporting biomass estimation and carbon cycle monitoring. Existing 3D reconstruction methods often struggle to maintain both metric structural accuracy and photorealistic quality in complex understory environments. This work proposes a semantically constrained 3D Gaussian Splatting framework that fuses handheld LiDAR point clouds with UAV imagery, improving initialization stability, geometric consistency, and rendering quality.</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">Bulletin of Surveying and Mapping 2026</div><img src='images/sensors2022.svg' alt="oblique-photography and 3DGS fusion" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- Lang Zhong, **Zixiang Zhou**, Zhenghan Xiong, Yongkang Chen*, Yuzhen Deng, Feiying Cai, Peixi Li, Zhefan Li.  
  **A Real-Scene 3D Reconstruction Method via Oblique Photography and 3D Gaussian Splatting Fusion**.  
  *Bulletin of Surveying and Mapping*, 2026, 22(9): 3587. (Core Journal)

[[Web]](https://dx.doi.org/10.3390/s22093587) [[Preview]](https://github.com/tangjyan/tangjyan.github.io/blob/main/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf) [[PDF]](/pdf/TangJ-2022-Mechanism%20of%20Magnetic%20Flux%20Leakage%20Detection%20Method%20Based%20on%20the%20Slotted.pdf)

</div>
</div>

<span class='anchor' id='-ryjx'></span>

# Projects

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">Project 01</div><img src='images/tx.png' alt="Virtual Danxia project" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **Virtual Danxia: A 3D Geography Practice Platform for Danxia Mountain**

  Built a virtual practice platform integrating geospatial data browsing, 3D scene interaction, and geological feature presentation for teaching use. The project emphasizes terrain visualization, field-route reproduction, and interactive learning support for blended education.

  **Technical Highlights:** 3D scene construction, GIS spatial data organization, and web-based interactive visualization.

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">Project 02</div><img src='images/ESRI.jpg' alt="GIS analysis platform" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- **GIS Analysis Platform Development Based on ArcObjects**

  Developed a desktop GIS platform for typical spatial-analysis workflows, including data management, cartographic functions, and thematic analysis modules. A component-based architecture was adopted to improve reusability and standardization.

  **Technical Highlights:** ArcObjects secondary development, encapsulated spatial-analysis pipelines, and desktop GIS integration.

</div>
</div>

# Competitions

<div class="awards-grid">

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.11</div><img src='images/BRICS.jpg' alt="BRICS competition" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">Second Prize</span> <b>Team Lead</b>
  <p><a href="https://zyhjxy.scau.edu.cn/2025/1209/c19378a424200/page.htm">[School Announcement]</a></p>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 Belt and Road & BRICS Skills Development and Technology Innovation Competition</b></p>
<p>Led project design and final defense, and completed an integrated practical solution centered on digital-skill applications.</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.1</div><img src='images/MCM2.png' alt="MCM 2025" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">Honorable Mention</span> <b>Team Lead</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 Mathematical Contest in Modeling (MCM/ICM)</b></p>
<p>Led modeling design, technical writing, and result visualization, delivering a complete and reproducible problem-solving pipeline.</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2025.10</div><img src='images/MCM.png' alt="China Undergraduate MCM" width="100%"></div>
<div class="award-image-meta">
  <span class="award-level">Second Prize</span> <b>Core Member</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2025 China Undergraduate Mathematical Contest in Modeling (Guangdong Division)</b></p>
<p>Contributed to key algorithm implementation, experiment validation, and model optimization to support the team result.</p>

</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">2024.9</div><img src='images/ESRI.jpg' alt="Esri Cup" width="50%"></div>
<div class="award-image-meta">
  <span class="award-level">First Prize</span> <b>Team Lead</b>
</div>
</div>
<div class='paper-box-text' markdown="1">

<p style="font-size: 1.125em;"><b>2024 Esri Cup China GIS Development Competition</b></p>
<p>Organized the full workflow from solution planning to system implementation and final demonstration, and won national first prize.</p>

</div>
</div>

</div>

<span class='anchor' id='-xshy'></span>

# Academic Conferences

<div class="conference-grid">
  <figure class="conference-card">
    <img src="images/ESRI2025.jpg" alt="2025 Geospatial Technology Innovation Conference">
    <figcaption>2025 Geospatial Technology Innovation Conference · Beijing (far right)</figcaption>
  </figure>
  <figure class="conference-card">
    <img src="images/CCIG2025.jpg" alt="2nd National Information Geography Conference">
    <figcaption>2nd National Information Geography Conference · Chengdu, Sichuan</figcaption>
  </figure>
</div>

<span class='anchor' id='-gzsx'></span>

# Internship

<div class='paper-box'><div class='paper-box-image'><div><img src='images/ldy.png' alt="internship" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

- *2025.6 - 2025.8*, Guangdong Forestry Survey and Planning Institute, Technical Engineer, Guangzhou, China

</div>
</div>

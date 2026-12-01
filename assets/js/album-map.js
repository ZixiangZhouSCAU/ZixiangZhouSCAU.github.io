/* Cartographic China Footprint Atlas (ECharts + self-hosted standard China GeoJSON)
   - Legend hidden; 0 photos = pure white (#FFFFFF), more photos = deeper blue.
   - Subtle raised relief shadow, editorial tooltip with cover preview, click -> region gallery. */
(function () {
  "use strict";

  var container = document.getElementById("china-album-map");
  var dataNode = document.getElementById("album-map-data");
  if (!container || !dataNode || typeof echarts === "undefined") return;

  var isZh = (document.documentElement.lang || "").indexOf("zh") === 0;
  var regionBaseUrl = container.getAttribute("data-region-url") || (isZh ? "/zh/album/region/" : "/en/album/region/");
  var geoUrl = container.getAttribute("data-geo-url") || "/assets/data/china.json";

  var albums = [];
  try {
    albums = JSON.parse(dataNode.textContent || "[]");
  } catch (e) {
    albums = [];
  }

  /* Aggregate photo counts & albums per province */
  var provinceMap = {};
  var cityPoints = [];

  albums.forEach(function (alb) {
    var prov = alb.province;
    if (!prov) return;
    var count = (alb.photos && alb.photos.length) || 0;
    if (!provinceMap[prov]) {
      provinceMap[prov] = {
        name: prov,
        nameEn: alb.province_en || prov,
        value: 0,
        cover: alb.cover || "",
        albums: []
      };
    }
    provinceMap[prov].value += count;
    if (!provinceMap[prov].cover && alb.cover) provinceMap[prov].cover = alb.cover;
    provinceMap[prov].albums.push(alb);

    if (alb.coords && alb.coords.length === 2 && count > 0) {
      cityPoints.push({
        name: isZh ? (alb.city || prov) : (alb.province_en || prov),
        province: prov,
        value: [alb.coords[0], alb.coords[1], count],
        cover: alb.cover || "",
        title: isZh ? alb.title : (alb.title_en || alb.title)
      });
    }
  });

  function goToProvince(provinceName) {
    if (!provinceName) return;
    window.location.href = regionBaseUrl + "?province=" + encodeURIComponent(provinceName);
  }

  /* Populate header stats */
  var provNames = Object.keys(provinceMap).filter(function (k) { return provinceMap[k].value > 0; });
  var totalPhotos = provNames.reduce(function (sum, k) { return sum + provinceMap[k].value; }, 0);
  var statEl = document.getElementById("album-map-stat");
  if (statEl) {
    statEl.textContent = isZh
      ? ("已点亮 " + provNames.length + " 个省市 · " + totalPhotos + " 张影像")
      : (provNames.length + " regions · " + totalPhotos + " photos");
  }

  var chart = echarts.init(container);
  chart.showLoading({
    text: isZh ? "正在绘制中国地图…" : "Rendering China atlas…",
    color: "#2b6cb0",
    textColor: "#636e7b",
    maskColor: "rgba(244, 248, 252, 0.86)"
  });

  fetch(geoUrl)
    .then(function (res) { return res.json(); })
    .then(function (geoJson) {
      chart.hideLoading();
      echarts.registerMap("china", geoJson);

      var seriesData = [];
      (geoJson.features || []).forEach(function (feat) {
        var name = feat.properties && feat.properties.name;
        if (!name) return;
        var info = provinceMap[name];
        seriesData.push({
          name: name,
          value: info ? info.value : 0,
          nameEn: info ? info.nameEn : name,
          cover: info ? info.cover : "",
          albums: info ? info.albums : []
        });
      });

      var isMobile = window.innerWidth <= 640;

      var option = {
        backgroundColor: "transparent",
        tooltip: {
          trigger: "item",
          backgroundColor: "rgba(18, 25, 36, 0.94)",
          borderColor: "rgba(148, 163, 184, 0.25)",
          borderWidth: 1,
          borderRadius: 10,
          padding: 0,
          extraCssText: "box-shadow: 0 12px 32px rgba(15, 23, 42, 0.26); overflow: hidden; max-width: 240px;",
          textStyle: {
            color: "#ffffff",
            fontSize: 13
          },
          formatter: function (params) {
            var d = params.data || {};
            var val = params.seriesType === "effectScatter"
              ? (d.value ? d.value[2] : 0)
              : (params.value || 0);
            var titleName = params.seriesType === "effectScatter"
              ? d.name
              : (isZh ? params.name : (d.nameEn || params.name));

            if (!val) {
              return '<div style="padding:10px 14px;">' +
                '<div style="font-weight:700;font-size:13px;">' + titleName + '</div>' +
                '<div style="font-size:12px;color:#94a3b8;margin-top:2px;">' + (isZh ? "暂无影像记录" : "No photos yet") + '</div>' +
              '</div>';
            }

            var thumb = d.cover
              ? '<div style="width:220px;height:112px;overflow:hidden;background:#0f172a;"><img src="' + d.cover + '" style="width:100%;height:100%;object-fit:cover;display:block;"></div>'
              : "";
            var subtitle = params.seriesType === "effectScatter"
              ? ('<div style="font-size:12px;color:#cbd5e1;white-space:normal;">' + (d.title || "") + '</div>')
              : (d.albums || []).slice(0, 2).map(function (a) {
                  return '<div style="font-size:12px;color:#cbd5e1;white-space:normal;">· ' + (isZh ? a.title : (a.title_en || a.title)) + '</div>';
                }).join("");

            return thumb +
              '<div style="padding:10px 13px 11px;">' +
                '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:4px;">' +
                  '<span style="font-weight:700;font-size:13px;">' + titleName + '</span>' +
                  '<span style="font-size:11px;color:#93c5fd;font-weight:600;">' + (isZh ? (val + " 张") : (val + (val === 1 ? " photo" : " photos"))) + '</span>' +
                '</div>' +
                subtitle +
                '<div style="font-size:11px;color:#60a5fa;margin-top:6px;">' + (isZh ? "点击进入地区相册 →" : "Click to open gallery →") + '</div>' +
              '</div>';
          }
        },
        visualMap: {
          show: false,
          type: "piecewise",
          pieces: [
            { min: 7, color: "#154684" },
            { min: 4, max: 6, color: "#2e74c0" },
            { min: 2, max: 3, color: "#6aa9e9" },
            { min: 1, max: 1, color: "#cbe2fa" },
            { value: 0, color: "#ffffff" }
          ]
        },
        geo: {
          map: "china",
          roam: true,
          zoom: isMobile ? 1.2 : 1.24,
          center: [104.5, 35.8],
          scaleLimit: { min: 1, max: 6 },
          itemStyle: {
            areaColor: "#ffffff",
            borderColor: "#c5d3e3",
            borderWidth: 1,
            shadowColor: "rgba(30, 64, 115, 0.14)",
            shadowBlur: 18,
            shadowOffsetX: 0,
            shadowOffsetY: 8
          },
          emphasis: {
            label: {
              show: true,
              color: "#ffffff",
              fontSize: 12,
              fontWeight: 600,
              textShadowColor: "rgba(15, 23, 42, 0.45)",
              textShadowBlur: 4
            },
            itemStyle: {
              areaColor: "#1e56a0",
              borderColor: "#ffffff",
              borderWidth: 1.4,
              shadowColor: "rgba(30, 86, 160, 0.35)",
              shadowBlur: 16
            }
          }
        },
        series: [
          {
            name: isZh ? "照片数量" : "Photos",
            type: "map",
            geoIndex: 0,
            data: seriesData
          },
          {
            name: isZh ? "足迹坐标" : "Locations",
            type: "effectScatter",
            coordinateSystem: "geo",
            data: cityPoints,
            symbolSize: function (val) {
              var c = (val && val[2]) || 1;
              return Math.min(16, 8 + c * 2);
            },
            showEffectOn: "render",
            rippleEffect: {
              brushType: "stroke",
              scale: 3.2,
              period: 4
            },
            itemStyle: {
              color: "#1d4ed8",
              borderColor: "#ffffff",
              borderWidth: 1.5,
              shadowBlur: 10,
              shadowColor: "rgba(29, 78, 216, 0.5)"
            },
            zlevel: 2
          }
        ]
      };

      chart.setOption(option);

      chart.on("click", function (params) {
        if (params.seriesType === "effectScatter" && params.data && params.data.province) {
          goToProvince(params.data.province);
        } else if (params.name) {
          goToProvince(params.name);
        }
      });

      var resetBtn = document.getElementById("album-map-reset");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          chart.setOption({
            geo: {
              zoom: window.innerWidth <= 640 ? 1.2 : 1.24,
              center: [104.5, 35.8]
            }
          });
        });
      }

      window.addEventListener("resize", function () {
        chart.resize();
      });
    })
    .catch(function () {
      chart.hideLoading();
      container.innerHTML = '<div class="ed-empty">' + (isZh ? "地图数据加载失败，请刷新重试。" : "Failed to load map data.") + '</div>';
    });
})();

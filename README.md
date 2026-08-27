<div align="center">

# 🚴 骑迹 · AI 骑行

**面向「骑行友好城市」的 AI 骑行场景原型**

个性化路线探索 · 文化故事讲解 · 卡通合影 · 骑行助手

[Vue 3](https://vuejs.org) · [Mapbox GL JS](https://www.mapbox.com) · [高德地图](https://lbs.amap.com) · [DeepSeek](https://www.deepseek.com)

</div>

## ✨ 功能特性

| 模块 | 说明 |
| --- | --- |
| 🗺️ 探索路线 | 骑行时长筛选 + 主题路线推荐，一键生成真实沿路骑行路线 |
| 🧭 路线规划 | 起终点输入（高德模糊联想）+ 最优骑行路线 + 距离/用时/沿途亮点 |
| 🎬 3D 场景预览 | 3D 高斯泼溅（占位）+ 白天/夜晚切换 |
| 📖 时空故事 | LBS 触发式文化讲解（文字 + 浏览器语音 TTS） |
| 📸 卡通合影 | 2D 贴纸叠加合成、保存/分享 |
| 🤖 骑行助手 | 全局悬浮聊天窗，DeepSeek 实时问答 |
| 🗺️ 双地图引擎 | Mapbox ↔ 高德 一键切换 + 昼夜（深色）模式 |

## 🗺️ 主题路线

| 主题 | 途经点位 | 预估时长 |
| --- | --- | --- |
| 🎨 文艺博览线 | 武康大楼 · 上海图书馆 · 巴金故居 · 话剧艺术中心 · 徐家汇天主教堂 | 约 30 分钟 |
| 🛍️ 宝藏小店线 | 武康路咖啡 · 安福路买手店 · 五原路杂货铺 · 建国西路甜品 | 约 15 分钟 |
| 🔴 红色记忆线 | 一大会址 · 二大会址 · 团中央旧址 · 孙中山故居 · 周公馆 | 约 35 分钟 |
| 👨‍👩‍👧 亲子时光线 | 中山公园 · 长风公园 · 静安雕塑公园 · 大宁灵石公园 | 约 70 分钟 |

## 📸 界面预览

<div align="center">
  <img src="sources/58b3fb027cbd37bf5eed7b4e49c9ab01.png" width="48%" alt="界面预览 1" />
  <img src="sources/ada017cdeba58e17db7e2bfc3fbd607b.png" width="48%" alt="界面预览 2" />
  <img src="sources/af37d6502ae4c16e06a04f063590b13a.png" width="48%" alt="界面预览 3" />
  <img src="sources/c463f4d726f1e7be029638be6570bf21.png" width="48%" alt="界面预览 4" />
  <img src="sources/f671a63a0cac985f3287c2dce99e9114.png" width="48%" alt="界面预览 5" />
</div>

## 🛠️ 技术栈

- **前端**：Vue 3 + Vite + Vue Router
- **地图**：Mapbox GL JS（国际底图）+ 高德 JS API（国内底图 / 地理编码 / 路线规划）
- **3D**：`@mkkellogg/gaussian-splats-3d`（3D 高斯泼溅渲染）
- **语音**：Web Speech API（浏览器 TTS）
- **AI**：DeepSeek API（骑行助手问答）

## 🚀 快速开始

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:5173`。

## 🔑 密钥配置

复制 `.env.example` 为 `.env`，填入：

```bash
# Mapbox 访问令牌
VITE_MAPBOX_TOKEN=
# 高德 Web端(JS API) Key
VITE_AMAP_KEY=
# DeepSeek API Key（可选，留空用本地演示回复）
VITE_DEEPSEEK_API_KEY=
```

> 也可以在网页右上角 ⚙️ 或「我的 → 设置」里粘贴，会存到浏览器 localStorage。

## 📁 项目结构

```
src/
├── components/        # MapView(双引擎)、ThreeDPreview(3D)、PlaceInput(联想)、AssistantWidget(悬浮助手)
├── views/             # ExploreView / PlanView / StoriesView / PhotoView / ProfileView
├── data/              # routes(主题路线) / stories(文化故事) / places(地名词典) / assistant(mock)
├── utils/             # amap(高德) / mapbox / coord(坐标系转换) / speech(语音) / llm(DeepSeek)
├── composables/       # useSettings(全局设置)
└── router/            # 路由
```

## 📝 说明

- **纯前端 MVP**：无后端，数据与设置存于本地（静态数据 + localStorage）。
- **坐标系**：内部统一使用 GCJ-02，切到 Mapbox 底图时自动转为 WGS-84。
- **限流**：高德免费接口有 QPS/日配额限制，代码已做限流重试。
- **3D 预览**：默认展示占位场景，可在预览页粘贴真实 `.splat` 模型地址体验 3DGS 渲染。

## 📌 待办（Roadmap）

- [ ] 接真实 3D 高斯泼溅模型
- [ ] 后端服务 + 数据持久化
- [ ] 个性化路线推荐算法
- [ ] 真实 AR 合影（WebAR / 原生）


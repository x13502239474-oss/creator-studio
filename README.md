# 自媒体视觉工坊（Creator Studio）

一款纯前端、本地离线运行、可部署到 GitHub Pages 的 **自媒体封面排版与批量修图 PWA 生产力工作台**。

- **100% 本地处理**：所有图片读取、渲染、调色、压缩与导出均在浏览器本地完成，绝不上传任何服务器。
- **零后端、零付费 API、免登录**：打开即用，支持安装到 Windows / macOS / iPhone / iPad / Android 桌面离线使用。

---

## 核心功能一览

1. **50 套真正可编辑的原创爆款封面模板**（大字报 / 对比图 / 清单干货 / 产品营销 / 资讯与个人 IP 各 10 套），全部由独立文字、图片、形状图层驱动，缩略图实时渲染生成，支持一键换字/换图/换配色/应用品牌。
2. **专业自由排版编辑器**：独立逻辑分辨率、画布缩放/平移/网格/安全区/智能吸附、中文字体自动换行与竖排、局部重点词高亮与荧光底色、本地字体导入、23 种原创矢量装饰、完整图层面板、多选编组、撤销重做与快捷键。
3. **平台尺寸中心 & 一键多平台智能适配**：覆盖小红书、抖音、微信公众号、快手、视频号、B站、YouTube、微博、朋友圈、淘宝、京东、拼多多及自定义尺寸，等比智能重排不拉伸变形。
4. **批量图片处理工具箱**：批量品牌水印（文字 / Logo / 组合 / 全图错位平铺 / 自由拖动 / 预设保存）、批量重命名（自动避重名冲突）、批量修改尺寸（默认防拉伸）、批量调色（7 套预设 + 前后对比滑块）、批量格式转换（JPG / PNG / WebP），支持并发队列与取消。
5. **指定体积精准压缩**：100KB~5MB 及自定义目标大小，二分画质搜索 + 自适应缩图，不达标如实提示并支持一键缩小尺寸重压。
6. **智能长图拼接 & 电商产品详情长图**：纵向/横向/网格/自定义排列，以及专为**门窗、家具、全屋定制、建材、工厂产品、机械设备**设计的模块化详情长图（品牌介绍 / 产品主图 / 核心卖点 / 参数表 / 材质 / 工艺 / 细节 / 场景 / 联系方式），超长自动分段导出防止 Canvas 空白。
7. **九宫格切图**：3×3 / 2×2 / 4×4 / 3×2 / 2×3 / 自定义行列，拖动缩放裁剪区，朋友圈发布顺序提示，支持单张下载、有序编号 ZIP 与整体预览图。
8. **品牌素材库 & 本地项目管理**：多套品牌方案、完整可编辑项目 IndexedDB 自动保存、工程包 `.zip` 导入导出与全量数据备份恢复。

---

## Windows 本地开发指南（PowerShell）

### 1. 安装 Node.js

前往 [Node.js 官网](https://nodejs.org/) 下载并安装 **LTS 长期支持版（建议 Node 20 及以上）**。  
安装完成后打开 Windows PowerShell 验证：

```powershell
node -v
npm -v
```

### 2. 安装项目依赖

进入项目目录并安装依赖：

```powershell
cd "C:\Users\1\.gemini\antigravity\scratch\creator-studio"
npm install
```

### 3. 启动本地开发服务器

```powershell
npm run dev
```

启动后在电脑浏览器访问终端显示的本地地址（默认 `http://localhost:5173/`）。

### 4. 在手机上通过局域网测试

本项目的 `npm run dev` 已默认开启 `--host` 监听局域网：

1. 确保手机与 Windows 电脑连接在**同一个 Wi-Fi**。
2. 运行 `npm run dev`，终端会输出类似 `Network: http://192.168.x.x:5173/` 的局域网地址。
3. 用手机浏览器直接打开该 `http://192.168.x.x:5173/` 地址即可实机测试移动端交互。
4. 若手机无法访问，请在 Windows 防火墙中放行 Node.js 的专用网络访问权限（端口 `5173`）。

> 注：浏览器安全策略要求 Service Worker 与 PWA 安装在 `https://` 或 `localhost` 环境下激活；局域网 HTTP 仅用于 UI/交互预览，正式测试 PWA 离线与安装请部署到 GitHub Pages（自带 HTTPS）。

### 5. 构建生产版本与本地预览

```powershell
npm run build
npm run preview
```

也可以一键运行完整确定性快检（类型检查 + 单元测试 + 生产构建 + 验收测试）：

```powershell
npm run check
```

### 6. 部署到 GitHub Pages

本项目已内置相对路径适配（`vite.config.ts` 默认 `base: './'`）、Hash 路由（刷新不 404）以及自动部署工作流 `.github/workflows/deploy-pages.yml`：

1. 在 GitHub 上新建一个仓库（例如 `creator-studio`）。
2. 在项目根目录执行以下 PowerShell 命令推送代码到 `main` 分支：

```powershell
git init
git add .
git commit -m "feat: initial release of Creator Studio PWA"
git branch -M main
git remote add origin https://github.com/<你的用户名>/creator-studio.git
git push -u origin main
```

3. 打开 GitHub 仓库页面 → **Settings** → **Pages** → **Build and deployment** → Source 选择 **GitHub Actions**。
4. 约 1~2 分钟工作流构建完成后，访问 `https://<你的用户名>.github.io/creator-studio/` 即可在电脑与手机端正常使用并支持刷新不 404。

### 7. 安装 PWA 到手机与电脑桌面

- **iPhone / iPad（Safari）**：打开线上 HTTPS 链接 → 点击底部 **「分享」** 按钮 → 选择 **「添加到主屏幕」** → 点击 **「添加」**。
- **Android（Chrome / Edge）**：点击页面内「安装桌面版」提示，或点击浏览器菜单 → **「添加到主屏幕 / 安装应用」**。
- **Windows / macOS（Chrome / Edge）**：点击地址栏右侧的 **「安装」图标** 即可作为独立桌面应用运行。

### 8. 如何备份与恢复本地项目

由于所有项目与品牌资产都保存在本地浏览器 IndexedDB 中，清理浏览器缓存可能导致数据丢失：

1. 进入左侧/底部 **「本地项目」** 页面。
2. 单个项目可点击工程包图标导出 `.zip`（含 `project.json` 与 `assets/` 素材，导入后可继续自由编辑）。
3. 点击右上角 **「备份全部本地数据」** 可一键导出包含所有项目、品牌方案、自定义模板与水印预设的全量 JSON 备份；换设备时点击 **「从备份恢复」** 即可完整还原。

### 9. 如何扩展添加新的封面模板

模板数据结构高度解耦，新增 100 套模板也无需改动编辑器代码：

1. 打开 `src/templates/` 下对应分类文件（`cover/index.ts`、`comparison/index.ts`、`checklist/index.ts`、`product/index.ts`、`personal-ip/index.ts`）。
2. 使用 `src/templates/factory.ts` 中的 `makeText`、`makeShape`、`makeImage` 组合新模板对象，赋予唯一 `id`、`name`、`width`、`height`、`background` 与 `layers`（为关键文字和图片标注 `role`，如 `mainTitle`、`subtitle`、`productImage`，即可自动支持「一键生成封面」与「品牌一键套用」）。
3. 将新模板加入该分类导出的数组，即可自动出现在模板中心并实时渲染真实画布缩略图。

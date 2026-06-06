# GeoRL Project Page

面向论文成果展示的纯静态项目页，可直接部署到 GitHub Pages、Vercel、Netlify 或任意静态文件服务器。

## 内容配置

所有公开内容集中在 [`data/project.json`](./data/project.json)：

- `project`: 论文标题、年份、联系邮箱与页脚信息
- `authors`: 作者与主页地址
- `links`: 论文、GitHub、视频、数据集与补充材料地址
- `abstract` / `contributions`: 摘要与贡献点
- `method`: 方法流程
- `metrics` / `results`: 指标卡与对比表
- `gallery`: 图片、替代文本和图注
- `bibtex`: BibTeX 引用

页面通过以下标签读取数据：

```html
<meta name="project-data-url" content="./data/project.json" />
```

需要接入远程 CMS 或 API 时，将 `content` 改为公开 JSON 地址即可。也可在页面加载前设置：

```html
<script>
  window.PROJECT_DATA_URL = "https://example.com/api/project.json";
</script>
```

远程接口应允许当前站点域名跨域访问，并保持与 `data/project.json` 相同的数据结构。

## 视频与文件

- 直接视频：把 MP4/WebM 放入 `assets/media/`，并将 `links.video` 设为 `./assets/media/demo.mp4`
- 在线视频：`links.video` 可填写 YouTube 或 Vimeo 分享地址
- 论文 PDF：建议放入 `assets/paper.pdf`，并将 `links.paper` 设为 `./assets/paper.pdf`
- 图片：放入 `assets/images/` 后追加到 `gallery`

当前结果表使用工程改进文档中的预期指标，正式公开前应替换为论文评测得到的可复现结果。

## 本地预览

```bash
python3 -m http.server 4173
```

访问 `http://localhost:4173`。不要直接双击 `index.html`，浏览器会限制本地 JSON 请求。

## 公网部署

### GitHub Pages

1. 将目录提交到 GitHub 仓库。
2. 仓库设置中打开 `Settings > Pages`，Source 选择 `GitHub Actions`。
3. 推送到 `main` 或 `master`，工作流会自动发布。

配置文件：`.github/workflows/deploy-pages.yml`

### Vercel

导入 GitHub 仓库，Framework Preset 选择 `Other`，无需 Build Command，Output Directory 填写 `.`。

### Netlify

导入仓库，无需构建命令，Publish directory 填写 `.`。

自定义域名可在对应平台的 Domain 设置中绑定。


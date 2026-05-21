# 图文工具箱

纯前端的图片与 PDF 在线处理工具站。所有文件处理都在浏览器本地完成,不上传服务器。

## 本地预览

直接双击 `index.html` 用浏览器打开即可。或使用任意静态服务器:

```bash
# 任选一种
npx serve .
python -m http.server 8000
```

## 部署到 GitHub Pages

1. 在 GitHub 上新建一个仓库,例如 `tools-site`。
2. 在本地项目目录初始化并推送:
   ```bash
   git init
   git add .
   git commit -m "init"
   git branch -M main
   git remote add origin https://github.com/你的用户名/tools-site.git
   git push -u origin main
   ```
3. 进入仓库 → Settings → Pages → Source 选 `main` 分支根目录 → Save。
4. 等几十秒后访问 `https://你的用户名.github.io/tools-site/`。

## 部署到 Vercel / Netlify

- 把仓库导入 Vercel 或 Netlify,Framework 选 "Other / Static",直接 Deploy 即可,无需任何构建命令。

## 部署前需做的小修改

- 在 `index.html` 里把 `<link rel="canonical" href="https://example.com/">` 改成你的真实域名。
- 在标有 `【广告位N:...】` 注释的 div 中粘贴你申请到的广告联盟代码(百度联盟、穿山甲、Google AdSense 等)。
- 如需更换 Logo 文字、站名、底部联系方式,直接编辑 `index.html` 对应文本即可。

## SEO 后续工作建议

- 申请百度站长平台,提交首页和 sitemap。
- 申请 ICP 备案(国内域名访问通常必需)。
- 在 GitHub Pages / Vercel 之上接入 CDN(国内访问 GitHub Pages 较慢)。

## 文件结构

```
.
├── index.html   # 页面结构 + SEO
├── style.css    # 样式
├── script.js    # 全部 8 个工具的逻辑
└── README.md    # 本说明
```

## 第三方库(全部 CDN)

- pdf-lib —— PDF 创建/合并/拆分
- pdf.js —— PDF 渲染
- JSZip —— 多图打包 zip
- qrcode.js —— 二维码生成

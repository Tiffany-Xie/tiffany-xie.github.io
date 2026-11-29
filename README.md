# Ningrui Xie 的个人网站

这个仓库保存网站的正式源码。网站保持静态 HTML、CSS 和 JavaScript，构建脚本仅使用 Node.js 自带功能，没有第三方运行依赖。

## 地址和费用

- 长期使用免费地址：<https://ningrui-xie.pages.dev>。
- 已有域名：<https://ningruixie.dev> 和 <https://www.ningruixie.dev>，绑定到同一个网站。
- 网站源码保存在私有仓库：<https://github.com/Tiffany-Xie/ningrui-xie-website>。
- 使用 Cloudflare Pages 免费计划，不开通付费服务。
- `.dev` 是已有的付费域名；域名续费与免费托管分开。即使以后不再续费，`pages.dev` 网站仍可使用。首次部署不会更改域名的自动续费设置。
- `pages.dev` 不重定向到付费域名，网站资源使用相对路径，不依赖付费域名才能显示。

## 修改位置

```text
public/
  index.html             个人介绍、研究、经历和论文
  assets/css/style.css   网页样式和响应式布局
  assets/js/main.js      页面导航
  assets/js/strings.js   蛋白质、琴弦、声音和拖动交互
  assets/images/me.jpg   个人照片
  favicon.svg            网站图标
  404.html               不存在页面的提示
  _headers               发布时的 HTTP 响应头
site.config.json         搜索引擎使用的正式地址
scripts/build.mjs        生成 dist/ 和搜索引擎文件
scripts/check.mjs        检查资源、锚点、脚本和发布目录
AGENTS.md                后续协作约定
dist/                    自动生成，只用于预览和发布，不提交
```

文字内容保留在 HTML 中，修改时可以直接看到最终段落。样式、动画和内容各自独立。

## 本地预览

需要 Node.js 和 Python 3；不需要安装 npm 包。在这个项目目录运行：

```sh
node scripts/build.mjs
node scripts/check.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

打开 <http://127.0.0.1:8000>，停止预览按 `Ctrl+C`。编辑 `public/` 后重新执行构建命令，再刷新网页。

构建脚本将 `public/` 复制到 `dist/`，填入 `site.config.json` 中的 URL，生成 `robots.txt` 和 `sitemap.xml`。`public/index.html` 中的 `{{SITE_URL}}` 是构建占位符，请保留。

## 日常更新流程

本地仓库使用已有的 GitHub SSH 认证，远程地址为 `git@github.com:Tiffany-Xie/ningrui-xie-website.git`，无需另外安装上传工具。换电脑时先配置 GitHub SSH 登录，再克隆这个仓库。

1. 从 GitHub 的最新 `main` 开始，在一个修改分支上工作。
2. 修改对应源文件，执行构建和检查。
3. 推送分支并创建 Pull Request。Cloudflare 为同仓库的分支生成预览链接。
4. 在桌面和手机宽度检查文字、照片、导航、Pluck 和 Sound。
5. 内容确认后合并到 `main`，Cloudflare 自动更新正式网站。

向 Codex 描述希望更新的内容即可；提供这个仓库或打开本地项目目录，便于从已有版本继续。GitHub 中的 `main` 是正式版本依据。

预览地址默认可公开访问。私有仓库隐藏的是源码仓库和历史，已发布的网页及其前端资源仍公开可见。

## Cloudflare Pages 设置

| 设置 | 值 |
| --- | --- |
| Pages project | `ningrui-xie` |
| Repository | `Tiffany-Xie/ningrui-xie-website` |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `node scripts/build.mjs && node scripts/check.mjs` |
| Build output directory | `dist` |
| Root directory | 仓库根目录 |
| Preview branches | 修改分支启用预览 |

Cloudflare 的 GitHub App 仅授权这个网站仓库。DNS 绑定必须在 Pages 项目的 Custom domains 中完成，不要只手工添加 CNAME。

这里只维护 Cloudflare 原生 Git 集成这一条发布流程。构建命令已包含文件检查，不另外增加 GitHub Actions 部署、上传脚本或定时任务。

保留现有的 `bridge.ningruixie.dev` DNS 记录，它属于独立的隧道服务。将根域名和 `www` 用于网站，不修改 `bridge`。

## 回退和迁移

优先通过 GitHub revert 撤销有问题的提交，再让 Cloudflare 自动部署。Cloudflare 的 Deployments 页面也可将仍保留的成功版本回退为生产版本；这会改变线上部署，源码仍需随后同步。

更换公开地址时，只需更新 `site.config.json` 中的 `url`，重新构建并发布。所有图片和交互资源使用相对路径，换域名不需要逐个修改。

若以后不续费 `.dev`，继续使用免费 `pages.dev` 地址。停止续费前确认自己发布到简历等位置的链接，并另行决定域名自动续费设置。不要删除 Cloudflare Pages 项目或 GitHub 仓库。

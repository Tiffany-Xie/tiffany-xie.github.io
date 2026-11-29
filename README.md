# Ningrui Xie 的个人网站

- 网站：<https://tiffany-xie.github.io/>
- 源码：<https://github.com/Tiffany-Xie/tiffany-xie.github.io>，公开仓库。
- 托管：GitHub Pages 免费服务。

网站保持静态 HTML、CSS 和 JavaScript。构建和检查只使用 Node.js 自带功能，没有 npm 包或框架需要安装。只维护 GitHub Actions 这一条发布流程。

## 文件结构

```text
public/
  index.html             个人介绍、研究、经历和论文
  assets/css/style.css   样式和响应式布局
  assets/js/main.js      页面导航
  assets/js/strings.js   蛋白质、琴弦、声音和拖动交互
  assets/images/me.jpg   个人照片
  favicon.svg            网站图标
  404.html               不存在页面的提示
site.config.json         搜索引擎使用的正式地址
scripts/build.mjs        生成 dist/、robots.txt 和 sitemap.xml
scripts/check.mjs        检查资源、锚点、JavaScript 和发布目录
.github/workflows/pages.yml  唯一的检查和发布流程
AGENTS.md                后续协作约定
dist/                    自动生成，不提交
```

修改源文件，不直接编辑 `dist/`。只发布 `dist/` 中的网页；仓库说明和脚本不作为网站文件发布。

## 本地预览

需要 Node.js 和 Python 3。在项目目录运行：

```sh
node scripts/build.mjs && node scripts/check.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

打开 <http://127.0.0.1:8000>。编辑 `public/` 后重新执行构建命令，再刷新网页。停止预览按 `Ctrl+C`。

`public/index.html` 中的 `{{SITE_URL}}` 是构建占位符，由 `site.config.json` 中的 `url` 填入。

## 更新和发布

本地远程地址：`git@github.com:Tiffany-Xie/tiffany-xie.github.io.git`。使用已有的 GitHub SSH 认证。

1. 从最新 `main` 创建修改分支。
2. 修改源文件，执行构建和检查，在本地预览桌面和手机布局。
3. 推送分支并创建 Pull Request。GitHub Actions 自动检查，PR 不发布正式网站。
4. 确认后合并到 `main`；同一个工作流自动构建和发布网站。
5. 发布失败时查看仓库 Actions 中的 `Publish website`，修复后重新推送。

GitHub 仓库的 `main` 是正式版本依据。需要回退时，用 GitHub revert 撤销有问题的提交，再让同一流程自动发布。

仓库 Settings → Pages → Build and deployment → Source 设置为 **GitHub Actions**。发布目录由工作流指定为 `dist`。网站直接使用 `github.io` 地址，无需域名续费。

## 以后更改 GitHub 用户名

例如将账号改成 `new-name` 后，需要同步完成：

1. 把网站仓库改名为 `new-name.github.io`。
2. 将 `site.config.json` 中的 `url` 改为 `https://new-name.github.io`。
3. 更新网页的 GitHub 个人资料链接、本说明和 AGENTS.md 中的仓库信息。
4. 更新本地远程地址：`git remote set-url origin git@github.com:new-name/new-name.github.io.git`。
5. 推送并确认 Actions 成功，访问新网址验证。

网页资源使用相对路径，迁移时不需要逐个改图片和脚本路径。工作流没有写死账号或仓库名，可以继续使用。旧网址不能依赖永久自动跳转；简历等外部链接也要更新。

## 独立的 Cloudflare 资源

网站发布不依赖 Cloudflare Pages。已有 `.dev` 域名的注册与续费设置单独管理。`bridge.ningruixie.dev` 是独立隧道服务，后续网站更新不要修改它。

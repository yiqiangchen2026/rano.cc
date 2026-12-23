# rano.cc

像素风格、简单治愈的个人主页。

## 互动玩法

- **像素 AI 娘漫步**：Gemini 娘、Claude 娘、GPT 娘在晴空草地上自由巡游与待机。
- **英伟达显卡投喂**：每过几秒会在鼠标所在位置自动掉落一张闪闪发光的像素风英伟达显卡；左键点击草地也可主动投放（显卡之间自动保持间距）。
- **宝石槽孔与传送**：AI 娘吃下显卡会点亮头顶的 **3 颗宝石槽孔**；集满 3 颗后触发像素光柱与星芒特效，倒计时结束后跳转至对应 AI 官网（期间也可选择留在草地继续玩）。
- **木质挂牌链接**：页面右上角以像素木牌形式悬挂 X、Telegram 群与 GitHub 入口。

## 本地预览

纯静态零构建项目，直接用任意静态服务器启动即可：

```bash
python3 -m http.server 8787 --directory public
# 打开 http://127.0.0.1:8787
```

## 部署到 Cloudflare Workers（rano.cc）

```bash
env -u HTTPS_PROXY -u HTTP_PROXY -u https_proxy -u http_proxy npx -y wrangler deploy
```

## 资产署名与许可

- AI 娘像素精灵图来自 [yiqiangchen2026/pixel-ai-chan](https://github.com/yiqiangchen2026/pixel-ai-chan)（**CC BY-NC-SA 4.0**）。
- 原始 AI 娘角色设定版权归 **ZipZipPipe（胖次狐）** 等原作者所有，上游图集参考 [lmy414/ai-chan-sheets](https://github.com/lmy414/ai-chan-sheets)，像素提取管线基于 [cayden970207/nb3-pixel-character-craft](https://github.com/cayden970207/nb3-pixel-character-craft)。

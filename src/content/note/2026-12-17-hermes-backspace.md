---
title: 退格键怎么还会打字？
description: 在 Hermes 里按了三下退格，又按了一次 Ctrl+C，输入框里多了 35 个字符。就这么给 Hermes 提了个 issue。
previewImage:
  src: ../../assets/notes/hermes-issue-88221-preview.png
  alt: "GitHub 的 NousResearch / hermes-agent 仓库，yowakkojay 在 8 月 17 日提交的 issue #88221 已关闭。"
  caption: 我给 Hermes 提的 issue，三天后修好了
publishDate: 2026-08-17T14:54:53+08:00
kind: short
draft: false
---

:::addendum[2026 年 12 月补写]
补截图时又翻到[一条回复](https://github.com/NousResearch/hermes-agent/issues/88221#issuecomment-5337064080)。对方的笔记本上连 Num Lock 键都没有，按方向键也能打出一串字符。
:::

8 月 17 日，我在笔记本上用 Hermes，按了三下退格，又按了一次 `Ctrl+C`，输入框里反倒多了 35 个字符。

<samp class="block rounded-md border border-[var(--paper-line)] p-3 font-mono text-sm text-balance">[127;129u<wbr>[127;129u<wbr>[127;129u<wbr>[99;133u</samp>

跟 Claude Code 一起查了一圈，发现把小键盘上的 Num Lock 关掉就好了。

最后那个 `133`，其实是 5 加 128。我用的终端 kitty 在告诉 Hermes，Ctrl 按着呢，Num Lock 也开着。Hermes 认得 5，没认出 133，就把这串编码当成字打了出来。

我把本地试过的改法写进了 [issue](https://github.com/NousResearch/hermes-agent/issues/88221)。

![NousResearch / hermes-agent 的 issue #88221，截图里能看到退格和 Ctrl+C 打出来的两串字符，以及关联的修复 #90561。](../../assets/notes/hermes-issue-88221.png)

很快就有人提了个 PR。我拿来一试，Num Lock 是好了，换成 Caps Lock，退格键又能打字了。

我把[测试结果](https://github.com/NousResearch/hermes-agent/pull/88673#issuecomment-5332329262)贴在了那个 PR 下面。8 月 20 日，Hermes [合并了修复](https://github.com/NousResearch/hermes-agent/pull/90561)，两种情况都解决了。

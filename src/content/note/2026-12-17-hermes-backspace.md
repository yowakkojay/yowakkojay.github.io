---
title: 退格键怎么还会打字？
description: 在 Hermes 里按了三下退格，又按了一次 Ctrl+C，输入框里多了 35 个字符。就这么给 Hermes 提了个 issue。
publishDate: 2026-12-17T21:55:00+08:00
kind: short
draft: false
---

8 月 17 日，我在笔记本上用 Hermes，按了三下退格，又按了一次 `Ctrl+C`，输入框里反倒多了 35 个字符。

<samp class="block rounded-md border border-[var(--paper-line)] p-3 font-mono text-sm text-balance">[127;129u<wbr>[127;129u<wbr>[127;129u<wbr>[99;133u</samp>

跟 Claude Code 一起查了一圈，发现把小键盘上的 Num Lock 关掉就好了。

最后那个 `133`，其实是 5 加 128。我用的终端 kitty 在告诉 Hermes，Ctrl 按着呢，Num Lock 也开着。Hermes 认得 5，没认出 133，就把这串编码当成字打了出来。

我把本地试过的改法写进了 [issue](https://github.com/NousResearch/hermes-agent/issues/88221)。很快就有人提了个 PR。我拿来一试，Num Lock 是好了，换成 Caps Lock，退格键又能打字了。

我把[测试结果](https://github.com/NousResearch/hermes-agent/pull/88673#issuecomment-5332329262)贴在了那个 PR 下面。8 月 20 日，Hermes [合并了修复](https://github.com/NousResearch/hermes-agent/pull/90561)，两种情况都解决了。

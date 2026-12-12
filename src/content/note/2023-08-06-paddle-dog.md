---
title: 打完榜，我们去遛机器狗了
description: 第一次打深度学习比赛，线上教模型认仪表，线下还得教机器狗拐弯。
previewImage:
  src: ../../assets/notes/paddle-dog-turn.png
  alt: 机器狗下巴上的摄像头拍到一个直角弯，地面的引导线被标成了青色。
  caption: 从机器狗的下巴看，前面该左转了
publishDate: 2023-08-06T17:47:00+08:00
draft: false
---

:::addendum[2026 年 12 月补写]
那会儿总觉得，花了多少工夫，就该拿到多好的成绩。现在回头看，确实有点学生思维。转念一想，我那时候可不就是个学生嘛。当时挺在意的那些事，这几年也慢慢释怀了。
:::

大二第一次打深度学习比赛，选了「中国软件杯」的飞桨小汪赛道。我主要负责整理训练数据，教模型认仪表、火点和安全帽。线上打榜，我们在 428 支队伍里排第 26，武科大校赛第 2。

到了区域赛，机器狗得靠下巴上的摄像头，沿着地上的黑线走。那怎么知道该抬腿还是绕路？场上的台阶是黑的，障碍物是绿的。我就给两种颜色各设了个阈值，画面里的黑色占到一定比例就跨台阶，绿色占到一定比例就绕开。

最后上场的机器狗还是跟学校另一支队借的。那一趟跑了 97 分，拿了全国三等奖。

![机器狗巡线时的画面，青色标出了拐向左边的引导线。](../../assets/notes/paddle-dog-turn.png)

[比赛主页](https://aistudio.baidu.com/competition/detail/771/0/introduction) · [线上打榜复盘](https://github.com/sixteeeenTang/Self-reflection/blob/main/summary/2023百度飞桨打榜赛——飞桨小汪赛道总结.md) · [区域赛复盘](https://github.com/sixteeeenTang/Self-reflection/blob/main/summary/2023百度飞桨区域赛——飞桨小汪赛道总结.md) · [三年后再读](/notes/2026-12-12-rereading-competition-notes/)

---
title: 打完榜，我们去遛机器狗了
description: 第一次打深度学习比赛，线上教模型认仪表，线下还得教机器狗拐弯。
previewImage:
  src: ../../assets/notes/paddle-dog-lab.jpg
  alt: 灰色机器狗站在训练赛道旁，后面的墙上写着「武汉科技大学」。
  caption: 5 月 28 日，在学校调试机器狗
publishDate: 2023-08-06T17:47:00+08:00
draft: false
---

:::addendum[2026 年 12 月补写]
那会儿总觉得，花了多少工夫，就该拿到多好的成绩。现在回头看，确实有点学生思维。转念一想，我那时候可不就是个学生嘛。当时挺在意的那些事，这几年也慢慢释怀了。
:::

大二第一次打深度学习比赛，选了「中国软件杯」的飞桨小汪赛道。我主要负责整理训练数据，教模型认仪表、火点和安全帽。线上打榜，我们在 428 支队伍里排第 26，武科大校赛第 2。

![5 月 28 日，机器狗站在训练赛道旁，身后的墙上写着「武汉科技大学」。](../../assets/notes/paddle-dog-lab.jpg)

到了区域赛，小汪认出了什么，看它的反应就知道了。左边的摄像头认出仪表，它就抬头。右边的摄像头认出火点，它就停下来，脑袋上的灯带亮起红光。

![7 月 23 日的区域赛现场，小汪站在两块标志牌之间，近处是火点，远处是仪表。](../../assets/notes/paddle-dog-inspection.jpg)

总不能让小汪对着同一块仪表反复点头吧？我就给抬头和亮灯各加了个标记，每趟各做一次。

小汪全程靠下巴上的摄像头自己认路。地上的黑线往哪儿拐，它就往哪儿拐。那怎么知道该抬腿还是绕路？场上的台阶是黑的，障碍物是绿的。我就给两种颜色各设了个阈值，画面里的黑色占到一定比例就跨台阶，绿色占到一定比例就绕开。

![机器狗下巴上的摄像头拍到的巡线画面，青色标出了前方拐向左边的引导线。](../../assets/notes/paddle-dog-turn.png)

最后上场的机器狗还是跟学校另一支队借的。那一趟跑了 97 分，拿了全国三等奖。

[比赛主页](https://aistudio.baidu.com/competition/detail/771/0/introduction) · [试试让小汪拐弯](/lab/#dog) · [线上打榜复盘](https://github.com/sixteeeenTang/Self-reflection/blob/main/summary/2023百度飞桨打榜赛——飞桨小汪赛道总结.md) · [区域赛复盘](https://github.com/sixteeeenTang/Self-reflection/blob/main/summary/2023百度飞桨区域赛——飞桨小汪赛道总结.md) · [三年后再读](/notes/2026-12-12-rereading-competition-notes/)

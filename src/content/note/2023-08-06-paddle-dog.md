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

整理目标检测数据时，我数了数训练集里的标注框。安全帽有 15,141 个，人怎么才 676 个？翻到下面这张图就明白了，俩工人明明都站在那儿，框却只画在了安全帽上。我还试过用 YOLOv7 给漏掉的人补框。

![当时检查目标检测数据的截图。两位工人的安全帽都画了框，右边的标注列表里只有 helmet，没有 person。](../../assets/notes/paddle-dog-helmets.png)

到了区域赛，机器狗全程自己认路。它用下巴上的摄像头盯着地上的黑线，黑线往哪儿拐，它就往哪儿拐。那怎么知道该抬腿还是绕路？场上的台阶是黑的，障碍物是绿的。我就给两种颜色各设了个阈值，画面里的黑色占到一定比例就跨台阶，绿色占到一定比例就绕开。

![机器狗下巴上的摄像头拍到的巡线画面，青色标出了前方拐向左边的引导线。](../../assets/notes/paddle-dog-turn.png)

身体两侧的摄像头负责巡检。左边认出仪表，机器狗就抬头。右边认出火点，脑袋上的灯带就亮红灯。

最后上场的机器狗还是跟学校另一支队借的。那一趟跑了 97 分，拿了全国三等奖。

[比赛主页](https://aistudio.baidu.com/competition/detail/771/0/introduction) · [线上打榜复盘](https://github.com/sixteeeenTang/Self-reflection/blob/main/summary/2023百度飞桨打榜赛——飞桨小汪赛道总结.md) · [区域赛复盘](https://github.com/sixteeeenTang/Self-reflection/blob/main/summary/2023百度飞桨区域赛——飞桨小汪赛道总结.md) · [三年后再读](/notes/2026-12-12-rereading-competition-notes/)

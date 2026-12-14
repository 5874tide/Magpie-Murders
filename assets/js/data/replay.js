/* ============================================================
   数据 · 回放剧场
   12 个关键场景：背景 / 演员 / 镜头 / 字幕 / 音频
   ============================================================ */
'use strict';

const REPLAY_SCENES = [
  {
    id: 'fall', t: '喜鹊坠地', act: '第一幕 · 手稿', bg: 'assets/img/manor.jpg',
    theme: 'book', tension: .35, rain: true,
    actors: [
      { img: 'assets/img/p_zhoumu.jpg', n: '岳鸣山', x: .62, y: .56, s: .42 },
      { img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .32, y: .7, s: .3 }
    ],
    lines: [
      { at: .4, dur: 4.2, who: '', t: '雨落在鹊影山庄的第七扇窗上。' },
      { at: 5.0, dur: 4.5, who: '岳鸣山', t: '「最后一章，我写不下去了。」' },
      { at: 10.0, dur: 4.0, who: '', t: '他往后退了一步。栏杆比记忆里低。' },
      { at: 14.5, dur: 3.5, who: '', t: '手稿翻到最后一页，上面没有字。' }
    ],
    camera: [{ at: 0, x: .5, y: .5, z: 1.1 }, { at: 9, x: .6, y: .52, z: 1.35 }, { at: 18, x: .5, y: .56, z: 1.18 }]
  },
  {
    id: 'statues', t: '第七座石像', act: '第一幕 · 手稿', bg: 'assets/img/seven.jpg',
    theme: 'book', tension: .3, rain: true,
    actors: [{ img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .2, y: .72, s: .3 }],
    lines: [
      { at: .3, dur: 4, who: '', t: '花园里有七座石像。前六座都朝着大厅。' },
      { at: 4.6, dur: 4, who: '沈知夏', t: '「第七座……转过去了。」' },
      { at: 9.0, dur: 4, who: '', t: '底座下压着一张字条：若我出事，去问账。' }
    ],
    camera: [{ at: 0, x: .55, y: .55, z: 1.05 }, { at: 8, x: .7, y: .48, z: 1.3 }, { at: 14, x: .58, y: .6, z: 1.15 }]
  },
  {
    id: 'wills', t: '两份遗嘱', act: '第一幕 · 手稿', bg: 'assets/img/hall.jpg',
    theme: 'book', tension: .4, rain: false,
    actors: [{ img: 'assets/img/p_gu.jpg', n: '顾昀', x: .3, y: .64, s: .36 }, { img: 'assets/img/p_han.jpg', n: '韩松', x: .66, y: .64, s: .36 }],
    lines: [
      { at: .4, dur: 4.2, who: '韩松', t: '「遗嘱只有一份。我亲手收的。」' },
      { at: 5.0, dur: 4.2, who: '顾昀', t: '「那这一份，是谁写的？」' },
      { at: 9.6, dur: 4.0, who: '', t: '两份遗嘱，日期相同，签名不同。' }
    ],
    camera: [{ at: 0, x: .5, y: .52, z: 1.08 }, { at: 7, x: .56, y: .5, z: 1.28 }, { at: 14, x: .6, y: .55, z: 1.12 }]
  },
  {
    id: 'interrupt', t: '中断', act: '第一幕 · 手稿', bg: 'assets/img/cover.jpg',
    theme: 'book', tension: .25, rain: false,
    actors: [{ img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .5, y: .7, s: .34 }],
    lines: [
      { at: .3, dur: 4, who: '沈知夏', t: '「页码到二百一十七，后面没了。」' },
      { at: 4.6, dur: 4, who: '', t: '纸的切口很齐。不是撕的，是割的。' }
    ],
    camera: [{ at: 0, x: .5, y: .5, z: 1.0 }, { at: 8, x: .5, y: .55, z: 1.25 }]
  },
  {
    id: 'manor', t: '雾中山庄', act: '第二幕 · 听鹊轩', bg: 'assets/img/villa.jpg',
    theme: 'real', tension: .35, rain: true,
    actors: [{ img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .25, y: .7, s: .3 }, { img: 'assets/img/p_baiyu.jpg', n: '白羽', x: .7, y: .66, s: .34 }],
    lines: [
      { at: .3, dur: 4, who: '白羽', t: '「这就是他写书的地方。也是他死的地方。」' },
      { at: 4.8, dur: 4, who: '沈知夏', t: '「窗为什么开着？」' },
      { at: 9.4, dur: 3.5, who: '', t: '雾从窗子里进来，像一页没有写字的纸。' }
    ],
    camera: [{ at: 0, x: .45, y: .5, z: 1.15 }, { at: 8, x: .6, y: .48, z: 1.3 }, { at: 14, x: .5, y: .55, z: 1.1 }]
  },
  {
    id: 'recording', t: '第七声', act: '第二幕 · 听鹊轩', bg: 'assets/img/hall.jpg',
    theme: 'real', tension: .55, rain: false,
    actors: [{ img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .3, y: .72, s: .3 }],
    lines: [
      { at: .4, dur: 4.0, who: '', t: '录音带转起来。前六声都在。' },
      { at: 4.8, dur: 4.5, who: '', t: '第七声不是声音。是有人翻了一页。' },
      { at: 9.8, dur: 4.0, who: '沈知夏', t: '「这屋里还有别人。」' }
    ],
    camera: [{ at: 0, x: .5, y: .5, z: 1.05 }, { at: 7, x: .5, y: .58, z: 1.4 }, { at: 14, x: .45, y: .52, z: 1.18 }]
  },
  {
    id: 'stairs', t: '十三级', act: '第三幕 · 旧档', bg: 'assets/img/stairs84.jpg',
    theme: 'old', tension: .5, rain: true,
    actors: [{ img: 'assets/img/p_hexiuyun.jpg', n: '何秀云', x: .58, y: .58, s: .36 }],
    lines: [
      { at: .3, dur: 4.2, who: '', t: '一九八四年，十月十七日。楼梯有十三级。' },
      { at: 5.0, dur: 4.2, who: '何秀云', t: '「我只数到第十二级。」' },
      { at: 9.8, dur: 4.0, who: '', t: '她退了一步。第三级台阶上有一道新痕。' }
    ],
    camera: [{ at: 0, x: .55, y: .55, z: 1.1 }, { at: 8, x: .6, y: .45, z: 1.35 }, { at: 15, x: .5, y: .58, z: 1.15 }]
  },
  {
    id: 'negative', t: '底片上的手', act: '第三幕 · 旧档', bg: 'assets/img/mirror.jpg',
    theme: 'old', tension: .6, rain: false,
    actors: [{ img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .25, y: .7, s: .3 }],
    lines: [
      { at: .4, dur: 4.0, who: '', t: '底片放大。阳台上多了一只手。' },
      { at: 4.8, dur: 4.2, who: '沈知夏', t: '「照片里只有三个人。这是第四只。」' },
      { at: 9.6, dur: 3.5, who: '', t: '那只手没有影子。' }
    ],
    camera: [{ at: 0, x: .5, y: .5, z: 1.1 }, { at: 8, x: .55, y: .45, z: 1.45 }, { at: 14, x: .5, y: .55, z: 1.2 }]
  },
  {
    id: 'wax', t: '第七尊蜡像', act: '第四幕 · 魇', bg: 'assets/img/wax.jpg',
    theme: 'nightmare', tension: .8, rain: false,
    actors: [{ img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .3, y: .72, s: .34 }],
    lines: [
      { at: .3, dur: 4.0, who: '', t: '六个位置有人。第七个空着。' },
      { at: 4.6, dur: 4.4, who: '', t: '空位前面写着你的名字。字是湿的。' },
      { at: 9.6, dur: 4.0, who: '沈知夏', t: '「谁在给我做脸？」' }
    ],
    camera: [{ at: 0, x: .5, y: .5, z: 1.0 }, { at: 7, x: .55, y: .6, z: 1.45 }, { at: 15, x: .5, y: .5, z: 1.25 }]
  },
  {
    id: 'mirror', t: '镜中的字', act: '第四幕 · 魇', bg: 'assets/img/mirror.jpg',
    theme: 'nightmare', tension: .9, rain: false,
    actors: [{ img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .42, y: .7, s: .36 }],
    lines: [
      { at: .3, dur: 4.0, who: '', t: '镜子里的人比你高半个头。' },
      { at: 4.8, dur: 4.0, who: '镜中人', t: '「你读到这里了。」' },
      { at: 9.4, dur: 4.0, who: '', t: '它在镜面上写了一个反着的名字。' }
    ],
    camera: [{ at: 0, x: .5, y: .5, z: 1.15 }, { at: 8, x: .5, y: .5, z: 1.5 }, { at: 15, x: .5, y: .5, z: 1.3 }]
  },
  {
    id: 'bridge', t: '断桥', act: '书中书 · 一九四七', bg: 'assets/img/bridge.jpg',
    theme: 'old', tension: .65, rain: true,
    actors: [{ img: 'assets/img/p_aque.jpg', n: '阿鹊', x: .5, y: .58, s: .34 }],
    lines: [
      { at: .3, dur: 4.2, who: '', t: '民国三十六年秋，鹊桥第三孔断了。' },
      { at: 5.0, dur: 4.2, who: '阿鹊', t: '「绳子的断口，是朝上的。」' },
      { at: 9.8, dur: 4.0, who: '', t: '水往下游走。断口朝着天。' }
    ],
    camera: [{ at: 0, x: .5, y: .55, z: 1.1 }, { at: 8, x: .62, y: .6, z: 1.32 }, { at: 15, x: .5, y: .5, z: 1.18 }]
  },
  {
    id: 'reader', t: '第七个读者', act: '第七个读者 · 二〇二五', bg: 'assets/img/library.jpg',
    theme: 'real', tension: .45, rain: true,
    actors: [{ img: 'assets/img/p_faceless.jpg', n: '沈知夏', x: .28, y: .7, s: .3 }],
    lines: [
      { at: .3, dur: 4.2, who: '', t: '七个读者，七盏灯。第七个座位空着。' },
      { at: 5.0, dur: 4.2, who: '', t: '空位上搭着一件湿外套。口袋里有一张借书卡。' },
      { at: 9.8, dur: 4.2, who: '沈知夏', t: '「这次，轮到谁读最后一页？」' }
    ],
    camera: [{ at: 0, x: .5, y: .5, z: 1.05 }, { at: 8, x: .58, y: .55, z: 1.35 }, { at: 15, x: .5, y: .5, z: 1.2 }]
  }
];

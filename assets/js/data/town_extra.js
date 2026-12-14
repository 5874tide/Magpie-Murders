/* ============================================================
   数据 · 青梧镇扩展
   内景 / 跨地点日程 / 天气事件 / 追加支线 / 商店
   ============================================================ */
'use strict';

const TOWN_ROUTINES = [
  { n: '顾昀', img: 'assets/img/p_gu.jpg', blocks: [
    { from: 6, to: 10, loc: 'river', lines: ['「早上河面有雾，像一页没干透的稿。」'] },
    { from: 10, to: 14, loc: 'publisher', lines: ['「我来交稿，也来躲债。」'] },
    { from: 14, to: 23, loc: 'teahouse', lines: ['「书写完了，人还没走出来。」', '「别信账，信时间。」'] }
  ] },
  { n: '白莘', img: 'assets/img/p_baixin.jpg', blocks: [
    { from: 6, to: 8, loc: 'busstop', lines: ['「第一班车，总是空的。」'] },
    { from: 8, to: 16, loc: 'school', lines: ['「孩子们今天问，桥为什么会断。」'] },
    { from: 16, to: 21, loc: 'library', lines: ['「我来还书。也来看看那张空椅子。」'] }
  ] },
  { n: '林小满', img: 'assets/img/p_lin.jpg', blocks: [
    { from: 8, to: 12, loc: 'library', lines: ['「借书卡上没有名字。」'] },
    { from: 12, to: 14, loc: 'market', lines: ['「中午只开半小时。」'] },
    { from: 14, to: 19, loc: 'library', lines: ['「闭馆登记在第二格。」'] }
  ] },
  { n: '魏伯', img: 'assets/img/p_weibo.jpg', blocks: [
    { from: 6, to: 9, loc: 'alley', lines: ['「十三号？早拆了。」'] },
    { from: 9, to: 15, loc: 'ruin', lines: ['「墙里有东西，我早就说过。」'] },
    { from: 15, to: 20, loc: 'carehome', lines: ['「老人记得的，不一定是对的。」'] }
  ] },
  { n: '老赵', img: 'assets/img/p_zhao.jpg', blocks: [
    { from: 6, to: 10, loc: 'station', lines: ['「去水库？末班车五点。」'] },
    { from: 10, to: 16, loc: 'market', lines: ['「今天鱼便宜。」'] },
    { from: 16, to: 21, loc: 'station', lines: ['「雨大就不开了。」'] }
  ] },
  { n: '韩松', img: 'assets/img/p_han.jpg', blocks: [
    { from: 8, to: 12, loc: 'publisher', lines: ['「账已平。」'] },
    { from: 12, to: 14, loc: 'teahouse', lines: ['「有些事，不知道比知道好。」'] },
    { from: 14, to: 19, loc: 'publisher', lines: ['「你还在查？」'] }
  ] },
  { n: '陈念', img: 'assets/img/p_chennian.jpg', blocks: [
    { from: 8, to: 15, loc: 'school', lines: ['「我爸说晚上来接我。」'] },
    { from: 15, to: 19, loc: 'bookshop', lines: ['「我在等我爸。」'] },
    { from: 19, to: 22, loc: 'busstop', lines: ['「末班车还没来。」'] }
  ] },
  { n: '白羽', img: 'assets/img/p_baiyu.jpg', blocks: [
    { from: 7, to: 11, loc: 'teahouse', lines: ['「一壶茶，两个问题。」'] },
    { from: 11, to: 16, loc: 'police', lines: ['「旧案卷不给看，我就坐这儿。」'] },
    { from: 16, to: 21, loc: 'bridge', lines: ['「桥断的时候，水是往上游走的。」'] }
  ] },
  { n: '王妈', img: 'assets/img/p_wang.jpg', blocks: [
    { from: 6, to: 11, loc: 'carehome', lines: ['「今天又有人问十三号。」'] },
    { from: 11, to: 14, loc: 'market', lines: ['「买点青菜。」'] },
    { from: 14, to: 20, loc: 'carehome', lines: ['「老人记不清了。」'] }
  ] },
  { n: '唐见微', img: 'assets/img/p_tang.jpg', blocks: [
    { from: 8, to: 11, loc: 'post', lines: ['「稿子寄出去了，没回音。」'] },
    { from: 11, to: 15, loc: 'publisher', lines: ['「地址也许错了。」'] },
    { from: 15, to: 20, loc: 'library', lines: ['「我来查一本旧书。」'] }
  ] }
];

const TOWN_INTERIORS = {
  publisher: {
    rooms: [
      { id: 'lobby', n: '前台', x: 4, y: 20, w: 28, h: 50 },
      { id: 'edit', n: '编辑室', x: 36, y: 20, w: 28, h: 50 },
      { id: 'stairs', n: '楼梯间', x: 68, y: 20, w: 28, h: 50 }
    ],
    hotspots: [
      { id: 'i_ms', room: 'edit', n: '桌上的稿子', d: '《七声》第三稿，页边有铅笔字：「不要相信最后一页。」', note: 'n_i_ms' },
      { id: 'i_ledger', room: 'edit', n: '抽屉里的账本', d: '出版社的旧账，最后一页被撕掉。' },
      { id: 'i_umbrella', room: 'lobby', n: '湿伞', d: '伞柄刻着一个「岳」字。' }
    ]
  },
  library: {
    rooms: [
      { id: 'desk', n: '借书台', x: 4, y: 20, w: 28, h: 50 },
      { id: 'read', n: '阅览室', x: 36, y: 20, w: 28, h: 50 },
      { id: 'stack', n: '书库', x: 68, y: 20, w: 28, h: 50 }
    ],
    hotspots: [
      { id: 'i_card', room: 'desk', n: '还书箱', d: '箱底压着一张借书卡，名字被撕掉，只剩「陆」。', note: 'n_i_card' },
      { id: 'i_log', room: 'desk', n: '闭馆登记', d: '最近三个月，闭馆后总有人刷卡进来。' },
      { id: 'i_chair', room: 'read', n: '第七把椅子', d: '椅背上搭着一件外套，口袋里有一张借书条。' }
    ]
  },
  school: {
    rooms: [
      { id: 'class', n: '教室', x: 4, y: 20, w: 28, h: 50 },
      { id: 'play', n: '操场', x: 36, y: 20, w: 28, h: 50 },
      { id: 'gate', n: '门卫室', x: 68, y: 20, w: 28, h: 50 }
    ],
    hotspots: [
      { id: 'i_carve', room: 'play', n: '梧桐刻痕', d: '树皮上刻着 1984.9.17，和一本借书卡的日期一样。', note: 'n_i_carve' },
      { id: 'i_homework', room: 'class', n: '作业本', d: '最后一页写着：「桥会断，人会忘。」' },
      { id: 'i_badge', room: 'gate', n: '旧校徽', d: '校徽背面刻着「陆文茵」。' }
    ]
  },
  print: {
    rooms: [
      { id: 'floor', n: '车间', x: 4, y: 20, w: 28, h: 50 },
      { id: 'paper', n: '纸库', x: 36, y: 20, w: 28, h: 50 },
      { id: 'office', n: '办公室', x: 68, y: 20, w: 28, h: 50 }
    ],
    hotspots: [
      { id: 'i_roller', room: 'floor', n: '停机的滚筒', d: '滚筒上夹着半页纸，印着「七声」。', note: 'n_i_roller' },
      { id: 'i_out', room: 'office', n: '出库单', d: '日期比旧书店的账早三天。' },
      { id: 'i_ink', room: 'paper', n: '油墨桶', d: '桶底沉着几枚硬币，像是有人许过愿。' }
    ]
  },
  bookshop: {
    rooms: [
      { id: 'counter', n: '柜台', x: 4, y: 20, w: 28, h: 50 },
      { id: 'shelf', n: '书架', x: 36, y: 20, w: 28, h: 50 },
      { id: 'back', n: '后间', x: 68, y: 20, w: 28, h: 50 }
    ],
    hotspots: [
      { id: 'i_ledger2', room: 'counter', n: '旧账', d: '最后一页写着「217」，旁边画了一只喜鹊。', note: 'n_i_ledger' },
      { id: 'i_tool', room: 'back', n: '修书工具', d: '锥子、线、浆糊，还有一小截烧焦的缆绳。' },
      { id: 'i_book', room: 'shelf', n: '一本旧书', d: '《七声喜鹊》初版，扉页写着「给秀云」。' }
    ]
  },
  teahouse: {
    rooms: [
      { id: 'hall', n: '大堂', x: 4, y: 20, w: 28, h: 50 },
      { id: 'room', n: '雅间', x: 36, y: 20, w: 28, h: 50 },
      { id: 'kitchen', n: '后厨', x: 68, y: 20, w: 28, h: 50 }
    ],
    hotspots: [
      { id: 'i_stain', room: 'hall', n: '桌角的茶渍', d: '茶渍下面刻着「桥」字。' },
      { id: 'i_book2', room: 'room', n: '留言簿', d: '一页写着：「等雨停，我就去自首。」署名被撕掉。' },
      { id: 'i_door', room: 'kitchen', n: '后门', d: '门闩是新的，通向梧桐巷。', note: 'n_i_door' }
    ]
  },
  police: {
    rooms: [
      { id: 'duty', n: '值班室', x: 4, y: 20, w: 28, h: 50 },
      { id: 'file', n: '档案柜', x: 36, y: 20, w: 28, h: 50 },
      { id: 'cell', n: '拘留室', x: 68, y: 20, w: 28, h: 50 }
    ],
    hotspots: [
      { id: 'i_case', room: 'file', n: '旧案卷', d: '一九八四年九月十七日，一本没有编号的案卷。', note: 'n_i_case' },
      { id: 'i_keys', room: 'duty', n: '钥匙板', d: '少了一把，挂钩上留着新磨的痕。' },
      { id: 'i_reg', room: 'duty', n: '登记簿', d: '最后一页写着「陆文茵」，来访事由空白。' }
    ]
  },
  station: {
    rooms: [
      { id: 'hall2', n: '候车厅', x: 4, y: 20, w: 28, h: 50 },
      { id: 'platform', n: '站台', x: 36, y: 20, w: 28, h: 50 },
      { id: 'dispatch', n: '调度室', x: 68, y: 20, w: 28, h: 50 }
    ],
    hotspots: [
      { id: 'i_time', room: 'hall2', n: '时刻表', d: '末班车 17:00，开往水库。' },
      { id: 'i_bag', room: 'platform', n: '无人认领的行李', d: '行李牌上写着「陈」。', note: 'n_i_bag' },
      { id: 'i_dispatch', room: 'dispatch', n: '调度记录', d: '九月十七日，加开一班，未登记乘客。' }
    ]
  }
};

const TOWN_EVENTS = [
  { id: 'festival', n: '集市日', d: '每月第七天，菜市场从早市开到夜里。', when: function (day) { return day % 7 === 0; }, closed: [] },
  { id: 'curfew', n: '宵禁', d: '十点以后，街上只剩雨声。', when: function (day, hour) { return hour >= 22; }, closed: ['school', 'market', 'ruin', 'hill'] },
  { id: 'flood', n: '涨水', d: '雨太大，河堤和桥都封了。', when: function (day, hour, weather) { return weather === 'rain' && hour >= 18; }, closed: ['river', 'bridge'] },
  { id: 'fog', n: '浓雾', d: '后山看不清路。', when: function (day, hour, weather) { return weather === 'fog'; }, closed: ['hill'] }
];

const TOWN_CASES_EXTRA = [
  { id: 'umbrella', t: '谁的伞', start: 'publisher', steps: [
    { id: 's1', loc: 'publisher', text: '前台有一把湿伞，伞柄刻着「岳」。', note: 'n_u1' },
    { id: 's2', loc: 'teahouse', text: '顾昀说，岳鸣山下雪天也带伞。', note: 'n_u2' },
    { id: 's3', loc: 'publisher', text: '把伞放回前台。伞骨里掉出一张车票。', note: 'n_u3' }
  ], reward: '街谈：伞骨里的车票' },
  { id: 'photo', t: '照片上的第七个人', start: 'library', steps: [
    { id: 's1', loc: 'library', text: '旧报纸里夹着一张合影，七个人，最右边被剪掉。', note: 'n_p1' },
    { id: 's2', loc: 'school', text: '校史室有同一张照片，第七个人是陆文茵。', note: 'n_p2' },
    { id: 's3', loc: 'library', text: '把照片放回报纸。林小满说，这张报纸没人借过。', note: 'n_p3' }
  ], reward: '街谈：被剪掉的人' },
  { id: 'key', t: '钥匙板上的空钩', start: 'police', steps: [
    { id: 's1', loc: 'police', text: '钥匙板少了一把，钩上有新磨痕。', note: 'n_k1' },
    { id: 's2', loc: 'carehome', text: '王妈说，魏伯有一把十三号的钥匙。', note: 'n_k2' },
    { id: 's3', loc: 'alley', text: '魏伯把钥匙交出来，说是「留着开门」的。', note: 'n_k3' }
  ], reward: '街谈：十三号的钥匙' },
  { id: 'clock', t: '停摆的钟', start: 'station', steps: [
    { id: 's1', loc: 'station', text: '调度室的钟停在 17:00。', note: 'n_c1' },
    { id: 's2', loc: 'print', text: '印刷厂的挂钟也停在 17:00。', note: 'n_c2' },
    { id: 's3', loc: 'station', text: '老赵说，那天末班车没开。', note: 'n_c3' }
  ], reward: '街谈：没开的末班车' },
  { id: 'cat', t: '第七只喜鹊', start: 'ruin', steps: [
    { id: 's1', loc: 'ruin', text: '拆迁区的墙上画着一只喜鹊，眼睛是新的。', note: 'n_g1' },
    { id: 's2', loc: 'hill', text: '后山树上挂着七只纸喜鹊，第七只没有眼睛。', note: 'n_g2' },
    { id: 's3', loc: 'ruin', text: '把纸喜鹊放回墙上。魏伯说，别数第七只。', note: 'n_g3' }
  ], reward: '街谈：不要数第七只' },
  { id: 'letter', t: '没有地址的信', start: 'post', steps: [
    { id: 's1', loc: 'post', text: '邮局角落有一封退信，收件人「陆文茵」，地址空白。', note: 'n_l1' },
    { id: 's2', loc: 'library', text: '借书卡上的地址是梧桐巷十三号。', note: 'n_l2' },
    { id: 's3', loc: 'post', text: '把信投进邮筒。唐见微说，地址错了，人没错。', note: 'n_l3' }
  ], reward: '街谈：寄不出去的信' },
  { id: 'well', t: '后院的老井', start: 'teahouse', steps: [
    { id: 's1', loc: 'teahouse', text: '后厨有一口封住的井，井盖上压着砖。', note: 'n_w1' },
    { id: 's2', loc: 'alley', text: '魏伯说，井通着十三号的地窖。', note: 'n_w2' },
    { id: 's3', loc: 'teahouse', text: '挪开砖，井里有风。顾昀说，别下去。', note: 'n_w3' }
  ], reward: '街谈：井里的风' }
];

const TOWN_SHOPS = {
  bookshop: [{ id: 'map', n: '旧镇地图', price: 5, d: '手绘的青梧镇，十三号还在。' }, { id: 'postcard', n: '旧明信片', price: 3, d: '背面写着「雨停了就回来」。' }],
  teahouse: [{ id: 'tea', n: '一壶热茶', price: 4, d: '喝完可以多坐一小时。' }],
  post: [{ id: 'stamp', n: '旧邮票', price: 2, d: '面值八分，早就不能用了。' }]
};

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
  },
  market: {
    rooms: [{ id: 'stall', n: '摊位', x: 4, y: 20, w: 28, h: 50 }, { id: 'fish', n: '鱼市', x: 36, y: 20, w: 28, h: 50 }, { id: 'back', n: '后巷', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_fish', room: 'fish', n: '鱼摊', d: '鱼鳞下面压着一张湿透的纸条：「桥下见。」', note: 'n_i_fish' },
      { id: 'i_scale', room: 'stall', n: '公平秤', d: '秤砣上刻着「1984」。' },
      { id: 'i_crate', room: 'back', n: '空纸箱', d: '箱底印着出版社的地址。' }
    ]
  },
  clinic: {
    rooms: [{ id: 'hall3', n: '走廊', x: 4, y: 20, w: 28, h: 50 }, { id: 'ward', n: '病房', x: 36, y: 20, w: 28, h: 50 }, { id: 'office2', n: '诊室', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_record', room: 'office2', n: '病历', d: '一九八四年九月十七日，一名女性，坠楼。', note: 'n_i_record' },
      { id: 'i_bed', room: 'ward', n: '靠窗的病床', d: '床头卡是空的，枕头下有一枚校徽。' },
      { id: 'i_bottle', room: 'hall3', n: '消毒水瓶', d: '瓶身贴着「七声」的标签。' }
    ]
  },
  church: {
    rooms: [{ id: 'nave', n: '中殿', x: 4, y: 20, w: 28, h: 50 }, { id: 'side', n: '侧廊', x: 36, y: 20, w: 28, h: 50 }, { id: 'back2', n: '后室', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_bench', room: 'nave', n: '第一排长椅', d: '椅背刻着「陆」和「岳」。', note: 'n_i_bench' },
      { id: 'i_candle', room: 'side', n: '蜡烛', d: '七根，只点了一根。' },
      { id: 'i_book3', room: 'back2', n: '登记簿', d: '最后一页的日期是 1984.9.17。' }
    ]
  },
  alley: {
    rooms: [{ id: 'mouth', n: '巷口', x: 4, y: 20, w: 28, h: 50 }, { id: 'mid', n: '巷中', x: 36, y: 20, w: 28, h: 50 }, { id: 'end', n: '尽头', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_plate', room: 'mid', n: '门牌', d: '十三号的门牌背面刻着「陆」。', note: 'n_i_plate' },
      { id: 'i_wall', room: 'end', n: '砖墙', d: '有一块砖是新的，敲上去是空的。' },
      { id: 'i_bike', room: 'mouth', n: '旧自行车', d: '车筐里有一张 1984 年的车票。' }
    ]
  },
  dock: {
    rooms: [{ id: 'pier', n: '码头', x: 4, y: 20, w: 28, h: 50 }, { id: 'shed', n: '仓库', x: 36, y: 20, w: 28, h: 50 }, { id: 'water', n: '水边', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_pier', room: 'pier', n: '旧桥墩', d: '水位低时露出，缆绳磨过的痕迹很深。', note: 'n_i_pier' },
      { id: 'i_rope', room: 'shed', n: '缆绳', d: '断口是齐的，不像被水冲断。' },
      { id: 'i_boat', room: 'water', n: '小船', d: '船底有一层新漆，盖住了旧名字。' }
    ]
  },
  bridge: {
    rooms: [{ id: 'head', n: '桥头', x: 4, y: 20, w: 28, h: 50 }, { id: 'mid2', n: '桥中', x: 36, y: 20, w: 28, h: 50 }, { id: 'third', n: '第三孔', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_patch', room: 'third', n: '补丁', d: '第三孔的石头颜色比旁边新。', note: 'n_i_patch' },
      { id: 'i_lamp', room: 'head', n: '马灯', d: '灯罩里有一小截烧焦的缆绳。', note: 'n_i_lamp' },
      { id: 'i_rail', room: 'mid2', n: '栏杆', d: '有一道旧划痕，高度到人的腰。' }
    ]
  },
  river: {
    rooms: [{ id: 'bank', n: '河岸', x: 4, y: 20, w: 28, h: 50 }, { id: 'steps', n: '台阶', x: 36, y: 20, w: 28, h: 50 }, { id: 'reeds', n: '芦苇', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_step', room: 'steps', n: '第三级台阶', d: '水线比今天的水位高出一大截。', note: 'n_i_step' },
      { id: 'i_lamp2', room: 'bank', n: '旧马灯', d: '灯油早就干了。' },
      { id: 'i_reeds', room: 'reeds', n: '芦苇丛', d: '里面卡着一只纸船，船里有字。' }
    ]
  },
  ruin: {
    rooms: [{ id: 'wall', n: '断墙', x: 4, y: 20, w: 28, h: 50 }, { id: 'rubble', n: '瓦砾', x: 36, y: 20, w: 28, h: 50 }, { id: 'hole', n: '地基', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_bird', room: 'wall', n: '墙上的喜鹊', d: '眼睛是新画的，颜料还没干。', note: 'n_i_bird' },
      { id: 'i_brick', room: 'rubble', n: '编号砖', d: '砖上写着「十三」，被划掉又写上。' },
      { id: 'i_hole', room: 'hole', n: '地基', d: '下面有一间小小的地下室。' }
    ]
  },
  carehome: {
    rooms: [{ id: 'porch', n: '门廊', x: 4, y: 20, w: 28, h: 50 }, { id: 'room2', n: '房间', x: 36, y: 20, w: 28, h: 50 }, { id: 'garden', n: '小花园', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_flower', room: 'porch', n: '塑料花', d: '花盆底下压着一张 1984 年的照片。', note: 'n_i_flower' },
      { id: 'i_bed2', room: 'room2', n: '床头柜', d: '抽屉里有一把钥匙，标签写着「十三」。' },
      { id: 'i_garden', room: 'garden', n: '石凳', d: '凳面刻着「秀云」两个字。' }
    ]
  },
  busstop: {
    rooms: [{ id: 'sign', n: '站牌', x: 4, y: 20, w: 28, h: 50 }, { id: 'shelter', n: '候车棚', x: 36, y: 20, w: 28, h: 50 }, { id: 'road', n: '路边', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_sign', room: 'sign', n: '站牌', d: '只剩一个「青」字。', note: 'n_i_sign' },
      { id: 'i_seat', room: 'shelter', n: '长椅', d: '椅背刻着「等」和日期。' },
      { id: 'i_road', room: 'road', n: '柏油路', d: '有一道旧刹车痕，一直延伸到桥。' }
    ]
  },
  hill: {
    rooms: [{ id: 'path', n: '山路', x: 4, y: 20, w: 28, h: 50 }, { id: 'top', n: '山顶', x: 36, y: 20, w: 28, h: 50 }, { id: 'trees', n: '树林', x: 68, y: 20, w: 28, h: 50 }],
    hotspots: [
      { id: 'i_view', room: 'top', n: '山顶', d: '从这里能看见整座镇，和断过的桥。', note: 'n_i_view' },
      { id: 'i_tree', room: 'trees', n: '树上的纸喜鹊', d: '七只，第七只没有眼睛。' },
      { id: 'i_path', room: 'path', n: '石阶', d: '有一级松了，下面压着东西。' }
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
  teahouse: [{ id: 'tea', n: '一壶热茶', price: 4, d: '喝完可以多坐一小时。' }, { id: 'cake', n: '桂花糕', price: 3, d: '顾昀说，甜的东西能压住雨气。' }],
  post: [{ id: 'stamp', n: '旧邮票', price: 2, d: '面值八分，早就不能用了。' }, { id: 'envelope', n: '牛皮纸信封', price: 2, d: '没有地址栏。' }],
  market: [{ id: 'fish', n: '一条鲫鱼', price: 4, d: '鱼贩说，今天刚从河里捞的。' }],
  clinic: [{ id: 'bandage', n: '纱布', price: 3, d: '护士多给了你一卷。' }]
};

const TOWN_COMMISSION_TEMPLATES = [
  { t: '去看看', d: '去{loc}看一眼，回来告诉我。', reward: 3, type: 'visit' },
  { t: '带句话', d: '替我向{npc}问声好。', reward: 4, type: 'talk' },
  { t: '找一张纸', d: '在{loc}找一张写着字的纸。', reward: 5, type: 'note' },
  { t: '听听雨', d: '在{loc}待一会儿，别打伞。', reward: 3, type: 'visit' },
  { t: '买点东西', d: '去{loc}的柜台买一样东西。', reward: 2, type: 'shop' }
];

const TOWN_RELATIONS = [
  { a: '顾昀', b: '白莘', label: '旧识' },
  { a: '白莘', b: '林小满', label: '同事' },
  { a: '韩松', b: '顾昀', label: '作者与编辑' },
  { a: '白羽', b: '白莘', label: '父女' },
  { a: '魏伯', b: '王妈', label: '街坊' },
  { a: '陈念', b: '陈默', label: '父子' },
  { a: '唐见微', b: '顾昀', label: '作者与编辑' },
  { a: '老赵', b: '白羽', label: '旧识' }
];

const TOWN_RANDOM_EVENTS = [
  { id: 'umbrella', t: '一把伞递过来', d: '有人在雨里给你让了半步伞。' },
  { id: 'bell', t: '远处的钟', d: '不知哪来的钟声，敲了七下。' },
  { id: 'cat', t: '黑猫', d: '一只黑猫从墙头跳下去，没有声音。' },
  { id: 'lost', t: '问路的人', d: '一个外地人问梧桐巷十三号怎么走。' },
  { id: 'paper', t: '风里的纸', d: '一张纸贴在你鞋边，上面只有日期。' }
];

/* ============================================================
   数据 · 青梧镇开放街区
   20 个地点 / 道路 / NPC 日程 / 街谈 / 支线
   ============================================================ */
'use strict';

const TOWN_LOCATIONS = [
  { id: 'publisher', n: '青梧出版社', x: 18, y: 22, type: 'building', desc: '三层旧楼，楼梯间永远有一股纸墨味。' },
  { id: 'library', n: '镇图书馆', x: 34, y: 16, type: 'building', desc: '七盏灯，七张桌子。闭馆时也亮着一盏。' },
  { id: 'school', n: '青梧中学', x: 50, y: 12, type: 'building', desc: '操场边的梧桐比教学楼还老。' },
  { id: 'print', n: '印刷厂', x: 66, y: 18, type: 'building', desc: '机器停着，纸堆还是热的。' },
  { id: 'bookshop', n: '旧书店', x: 80, y: 26, type: 'shop', desc: '门脸两米宽，柜台后面的人在修书。' },
  { id: 'teahouse', n: '茶馆', x: 12, y: 38, type: 'shop', desc: '一壶茶可以坐一下午，也可以坐一辈子。' },
  { id: 'police', n: '派出所', x: 28, y: 40, type: 'building', desc: '门口的灯坏了三年，没人修。' },
  { id: 'post', n: '邮局', x: 44, y: 38, type: 'building', desc: '绿色邮筒，投进去的信不一定寄得出去。' },
  { id: 'market', n: '菜市场', x: 60, y: 42, type: 'open', desc: '早市喧闹，午后只剩下鱼鳞和纸箱。' },
  { id: 'station', n: '汽车站', x: 78, y: 44, type: 'open', desc: '一天四班车，最晚一班开往水库。' },
  { id: 'clinic', n: '镇医院', x: 16, y: 56, type: 'building', desc: '走廊很长，消毒水味盖不住雨味。' },
  { id: 'church', n: '礼拜堂', x: 32, y: 58, type: 'building', desc: '没有神父，只有一排空长椅。' },
  { id: 'alley', n: '梧桐巷', x: 48, y: 62, type: 'alley', desc: '十三号的门牌还在，门已经没了。' },
  { id: 'dock', n: '青梧码头', x: 66, y: 66, type: 'open', desc: '水位低的时候，能看见旧桥墩。' },
  { id: 'bridge', n: '鹊桥', x: 82, y: 62, type: 'open', desc: '第三孔断过，后来补上了，颜色不一样。' },
  { id: 'river', n: '河堤', x: 74, y: 80, type: 'open', desc: '雨大时，河水会漫过第三级台阶。' },
  { id: 'ruin', n: '拆迁区', x: 52, y: 82, type: 'ruin', desc: '半面墙，一只喜鹊，一堆没有编号的砖。' },
  { id: 'carehome', n: '养老院', x: 34, y: 80, type: 'building', desc: '窗台上摆着一排塑料花。' },
  { id: 'busstop', n: '旧车站', x: 18, y: 72, type: 'open', desc: '站牌上只剩一个「青」字。' },
  { id: 'hill', n: '后山', x: 88, y: 82, type: 'open', desc: '山路滑，雨后尤其。' }
];

const TOWN_ROADS = [
  ['publisher', 'library'], ['library', 'school'], ['school', 'print'], ['print', 'bookshop'],
  ['publisher', 'teahouse'], ['teahouse', 'police'], ['police', 'post'], ['post', 'market'],
  ['market', 'station'], ['bookshop', 'station'], ['teahouse', 'clinic'], ['clinic', 'church'],
  ['church', 'alley'], ['alley', 'ruin'], ['police', 'church'], ['post', 'alley'],
  ['market', 'dock'], ['station', 'dock'], ['dock', 'bridge'], ['bridge', 'river'],
  ['river', 'hill'], ['ruin', 'carehome'], ['carehome', 'busstop'], ['busstop', 'clinic'],
  ['alley', 'carehome'], ['dock', 'river'], ['bridge', 'hill']
];

const TOWN_NPCS = [
  { n: '顾昀', img: 'assets/img/p_gu.jpg', loc: 'teahouse', from: 14, to: 22,
    lines: ['「书写完了，人还没走出来。」', '「你也在找那一页？」', '「别信账，信时间。」'] },
  { n: '白莘', img: 'assets/img/p_baixin.jpg', loc: 'school', from: 8, to: 16,
    lines: ['「孩子们今天问，桥为什么会断。」', '「我答不上来。」'] },
  { n: '林小满', img: 'assets/img/p_lin.jpg', loc: 'library', from: 9, to: 17,
    lines: ['「那本书一直有人借，可借书卡上没有名字。」', '「你要看闭馆登记吗？」'] },
  { n: '魏伯', img: 'assets/img/p_weibo.jpg', loc: 'alley', from: 7, to: 19,
    lines: ['「十三号？早拆了。」', '「墙里有东西，我早就说过。」'] },
  { n: '老赵', img: 'assets/img/p_zhao.jpg', loc: 'station', from: 6, to: 20,
    lines: ['「去水库？末班车五点。」', '「雨大就不开了。」'] },
  { n: '韩松', img: 'assets/img/p_han.jpg', loc: 'publisher', from: 9, to: 18,
    lines: ['「账已平。」', '「有些事，不知道比知道好。」'] },
  { n: '陈念', img: 'assets/img/p_chennian.jpg', loc: 'bookshop', from: 15, to: 21,
    lines: ['「我在等我爸。」', '「他说去工地拿个东西。」'] },
  { n: '白羽', img: 'assets/img/p_baiyu.jpg', loc: 'bridge', from: 16, to: 20,
    lines: ['「桥断的时候，水是往上游走的。」', '「你信吗？」'] },
  { n: '王妈', img: 'assets/img/p_wang.jpg', loc: 'carehome', from: 8, to: 18,
    lines: ['「今天又有人问十三号。」', '「老人记不清了。」'] },
  { n: '唐见微', img: 'assets/img/p_tang.jpg', loc: 'post', from: 10, to: 17,
    lines: ['「稿子寄出去了，没回音。」', '「也许地址错了。」'] }
];

const TOWN_NOTES = [
  { id: 'n_bridge', loc: 'bridge', t: '断桥的补丁', d: '第三孔的石头颜色比旁边新。补桥的人不想让人看出来。' },
  { id: 'n_alley', loc: 'alley', t: '门牌背面', d: '十三号的门牌背面刻着「陆」字，被漆盖过。' },
  { id: 'n_school', loc: 'school', t: '操场边的树', d: '梧桐树皮上有一道旧刻痕：1984.9.17。' },
  { id: 'n_dock', loc: 'dock', t: '旧桥墩', d: '水位低时露出的桥墩上，有缆绳磨过的痕迹。' },
  { id: 'n_print', loc: 'print', t: '停机的滚筒', d: '滚筒上还夹着半页纸，印着「七声」两个字。' },
  { id: 'n_river', loc: 'river', t: '第三级台阶', d: '台阶上有水线，比今天的水位高出一大截。' }
];

const TOWN_CASES = [
  {
    id: 'card', t: '丢失的借书卡', start: 'library',
    steps: [
      { id: 's1', loc: 'library', text: '林小满说，有一张借书卡夹在还书箱里，名字被撕掉了。', note: 'n_card1' },
      { id: 's2', loc: 'school', text: '操场边的梧桐树下，压着一张借书卡，签名是「陆文茵」。', note: 'n_card2' },
      { id: 's3', loc: 'library', text: '把卡放回借书箱。林小满说，这张卡二十七年没人来销。', note: 'n_card3' }
    ],
    reward: '街谈：陆文茵的借书卡'
  },
  {
    id: 'lamp', t: '雨夜的灯', start: 'bridge',
    steps: [
      { id: 's1', loc: 'bridge', text: '白羽站在桥头，说桥断那晚，第三孔的灯是灭的。', note: 'n_lamp1' },
      { id: 's2', loc: 'river', text: '河堤上找到一盏旧马灯，灯罩里有一小截烧焦的缆绳。', note: 'n_lamp2' },
      { id: 's3', loc: 'bridge', text: '把灯放回桥头。白羽说：灯亮着，桥就不会断。', note: 'n_lamp3' }
    ],
    reward: '街谈：第三孔的灯'
  },
  {
    id: 'ledger', t: '旧书店的账', start: 'bookshop',
    steps: [
      { id: 's1', loc: 'bookshop', text: '柜台上摊着一本旧账，最后一页记着「217」。', note: 'n_ledger1' },
      { id: 's2', loc: 'print', text: '印刷厂的出库单上，同样的数字，日期早三天。', note: 'n_ledger2' },
      { id: 's3', loc: 'bookshop', text: '把两张纸对在一起，账目对上了，人名对不上。', note: 'n_ledger3' }
    ],
    reward: '街谈：两张对不上的账'
  }
];

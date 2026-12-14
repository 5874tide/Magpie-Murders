/* ============================================================
   数据 · MOD SDK 示例包
   ============================================================ */
'use strict';

const MOD_FORMAT = 'mq3-mod/1';
const MOD_GAME_VERSION = '4.4.0';

const MOD_EXAMPLES = [
  {
    manifest: {
      format: MOD_FORMAT, id: 'rain-notes', name: '雨夜补遗', version: '1.0.0',
      author: '青梧镇档案室', game: '>=4.4.0', description: '三条街谈与两段雨夜对话。',
      requires: [], content: { clues: 2, dialogues: 1, townNotes: 2, cases: 0 }
    },
    content: {
      clues: [
        { id: 'mod_rain1', t: '雨里的脚印', g: 'synth', d: '桥头的泥地上有两行脚印，一行去，一行没回来。' },
        { id: 'mod_rain2', t: '伞骨的刻字', g: 'synth', d: '伞骨内侧刻着「岳」字，笔画和手稿页边一致。' }
      ],
      dialogues: [
        { who: '顾昀', role: '作家', img: 'assets/img/p_gu.jpg', topics: [
          { id: 'mod_topic1', t: '雨夜的事', lines: ['「那晚我在茶馆，没出门。」', '「信不信由你。」'] }
        ] }
      ],
      townNotes: [
        { id: 'mod_note1', loc: 'bridge', t: '桥头的泥', d: '泥里有半枚鞋印，码数不大。' },
        { id: 'mod_note2', loc: 'teahouse', t: '凉掉的茶', d: '两杯茶，一杯没动。' }
      ],
      cases: []
    }
  },
  {
    manifest: {
      format: MOD_FORMAT, id: 'seventh-commentary', name: '第七声注释', version: '1.1.0',
      author: '夜读会', game: '>=4.3.0', description: '给第七声加两段注释。',
      requires: [], content: { clues: 0, dialogues: 1, townNotes: 0, cases: 0 }
    },
    content: {
      clues: [],
      dialogues: [
        { who: '白羽', role: '退休警察', img: 'assets/img/p_baiyu.jpg', topics: [
          { id: 'mod_topic2', t: '第七声', lines: ['「录音带里那一声，不是翻页。」', '「是有人把书合上了。」'] }
        ] }
      ],
      townNotes: [], cases: []
    }
  }
];

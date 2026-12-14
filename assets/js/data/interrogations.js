/* ============================================================
   数据 · 对质审问
   每条 = 一个嫌疑人 + 已解锁陈述 + 矛盾证据 + 追问链
   ============================================================ */
'use strict';

const INTERROGATIONS = [
  {
    id: 'han',
    name: '韩守拙',
    role: '青梧出版社主编 · 二〇二四',
    img: 'assets/img/p_han.jpg',
    need: { clue: 'truth24' },
    intro: '他把「账已平」三个字说了两遍。你手里有铁盒、有工地，也有一笔说不清的钱。',
    questions: [
      { id: 'q1', q: '陈默出事那晚，你在哪？', a: '「在办公室对账。出版社的账，总不能停。」', reveals: ['s2'] },
      { id: 'q2', q: '安全扣是谁检查的？', a: '「例行检查。那种老扣子，早晚要出事。」', reveals: ['s3'] },
      { id: 'q3', q: '你给陈默的钱是什么？', a: '「借款。他家里有困难，我帮他一把。」', reveals: ['s4'] }
    ],
    statements: [
      { id: 's1', text: '那晚我在办公室对账，没去工地。', press: '「对账」两个字他说得很轻，像在背。' },
      { id: 's2', text: '安全扣早就老化了，我提醒过陈默。', press: '他把「提醒」说成了一件已经完成的事。' },
      { id: 's3', text: '陈默的手机我没碰过。', press: '「没碰过」——不是「没见过」。' },
      { id: 's4', text: '给陈默的钱是借款，不是封口费。', press: '「借款」两个字，他先于问题说了出来。' }
    ],
    contradictions: [
      { statement: 's1', evidence: 'han_ledger', text: '账本上的工地餐费、打车票，全在陈默出事那晚。你的「办公室」在工地。', pressure: 34 },
      { statement: 's2', evidence: 'scaffold24', text: '安全扣的断口是新的。不是老化，是有人用钳子剪的。', pressure: 30 },
      { statement: 's4', evidence: 'han_offer', text: '转账备注写着「封口」。你连谎都懒得换一个词。', pressure: 38 }
    ],
    win: '韩守拙把眼镜摘下来，擦了三次。\n「我只是想让他别再说了。那笔钱，够他女儿读完大学。」',
    fail: '他把杯子放下，站起来。\n「沈编辑，你今天太累了。改天再聊。」'
  },
  {
    id: 'jiang',
    name: '江澈',
    role: '澈文工作室 · 一九八四 / 二〇一一',
    img: 'assets/img/p_jiang.jpg',
    need: { flag: 'map_old' },
    intro: '他隔着二十七年看你，像看一个不该翻旧账的读者。桌上有借书卡、有账本，还有一张底片。',
    questions: [
      { id: 'q1', q: '一九八四年，你在青梧镇吗？', a: '「我在外地跑印刷。青梧镇的事，我不熟。」', reveals: ['s2'] },
      { id: 'q2', q: '何秀云是怎么摔下去的？', a: '「她自己踩空了。那楼梯本来就窄。」', reveals: ['s3'] },
      { id: 'q3', q: '书款为什么短了 217 元？', a: '「正常损耗。纸张、油墨、运输，哪样不要钱？」', reveals: ['s4'] }
    ],
    statements: [
      { id: 's1', text: '一九八四年我不在青梧镇。', press: '他回答得太快，像早就准备好了。' },
      { id: 's2', text: '何秀云是自己踩空摔下去的。', press: '「自己」两个字，他咬得很重。' },
      { id: 's3', text: '我和岳鸣山不熟。', press: '一个不熟的人，不会替他改二十七年的稿。' },
      { id: 's4', text: '书款只是正常损耗。', press: '217 元。一个能买下沉默的数字。' }
    ],
    contradictions: [
      { statement: 's1', evidence: 'card84', text: '借书卡上有你的签名。一九八四年九月十七日，你借走了《七声喜鹊》。', pressure: 28 },
      { statement: 's2', evidence: 'truth84', text: '楼梯第三级的木条是松的。有人提前动过手。', pressure: 34 },
      { statement: 's3', evidence: 'silence84', text: '岳鸣山在楼上。他看见了，也沉默了。你们不是不熟，是共犯。', pressure: 32 },
      { statement: 's4', evidence: 'ledger84', text: '217 元没有进书款，进了你的口袋。数字和二十七年后一模一样。', pressure: 36 }
    ],
    win: '江澈笑了一下，笑意没有到眼睛。\n「你知道最可笑的是什么吗？那 217 块，我早就还清了。可你们还在算。」',
    fail: '他把账本合上。\n「没有证据，就别拿旧事来吓人。」'
  },
  {
    id: 'zhou',
    name: '周牧',
    role: '青梧镇图书馆长 · 二〇二五',
    img: 'assets/img/p_zhoumu.jpg',
    need: { flag: 'reader' },
    intro: '他坐在第七个座位旁边，手指压着一本《鹊桥》。窗外在下雨，阅览室的灯只亮了六盏。',
    questions: [
      { id: 'q1', q: '沈晚死的时候，你在哪？', a: '「在大厅。读书会散了，我在收牌子。」', reveals: ['s2'] },
      { id: 'q2', q: '阅览室的门为什么反锁？', a: '「一直锁着。那间屋子平时不开放。」', reveals: ['s3'] },
      { id: 'q3', q: '你认识陆敬尧吗？', a: '「陆敬尧？民国的人，我怎么会认识。」', reveals: ['s4'] }
    ],
    statements: [
      { id: 's1', text: '沈晚死的时候，我在大厅。', press: '他说「大厅」时，看了一眼书库的方向。' },
      { id: 's2', text: '阅览室的门一直锁着。', press: '「一直」——包括沈晚进去的那段时间？' },
      { id: 's3', text: '我不认识陆敬尧。', press: '他的姓，来自母亲；母亲姓陆。' },
      { id: 's4', text: '那页纸是伪造的。', press: '他先说的是「伪造」，不是「不知道」。' }
    ],
    contradictions: [
      { statement: 's1', evidence: 'cctv25', text: '监控里，大厅的钟停在八点四十七。你从书库侧门进来，袖口有灰。', pressure: 30 },
      { statement: 's2', evidence: 'locked25', text: '门从里面反锁，钥匙在沈晚手里。可运书斗的盖板是开的。', pressure: 36 },
      { statement: 's3', evidence: 'zmu25', text: '陆敬尧的外孙。母亲陆文茵改姓周。你用了七十八年，把「桥」从家族里抹掉。', pressure: 40 },
      { statement: 's4', evidence: 'letter25', text: '那页纸的纸龄、墨色、纤维，都对得上。伪造的不是纸，是你说的这句话。', pressure: 38 }
    ],
    win: '周牧把《鹊桥》合上，手指在封面上停了很久。\n「她读完了。她不该读完的。」\n「七十八年，我只想让这本书有一个干净的结尾。」',
    fail: '他站起来，替你拉开椅子。\n「沈编辑，雨大了。早点回去吧。」'
  }
];

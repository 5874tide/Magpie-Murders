/* ============================================================
   数据 · 搭档 / 随时消息
   ============================================================ */
'use strict';

/* 可以陪你解谜、随时通话的人 */
const COMPANIONS = [
  {
    who: '白羽', role: '书中侦探', img: 'assets/img/p_baiyu.jpg', need: { chapter: 1 },
    greet: '「把题干再念一遍。慢一点。」',
    observe: '「先别急着猜。看看题目里哪一句是废话。」',
    narrow: '「我替你划掉一个。剩下的，你自己选。」',
    success: '「你看，你能想到。只是需要有人坐在对面。」',
    fail: '「不急。错一次，排除一个。」'
  },
  {
    who: '白莘', role: '家庭教师', img: 'assets/img/p_baixin.jpg', need: { chapter: 3 },
    greet: '「你盯着这页很久了。要我看看吗？」',
    observe: '「这类题，答案往往藏在最不起眼的那一行。」',
    narrow: '「这个不对。它太像一句谎话了。」',
    success: '「嗯。你比大多数人肯停下来想。」',
    fail: '「再看一遍。你漏了一个人。」'
  },
  {
    who: '魏伯', role: '老仆', img: 'assets/img/p_weibo.jpg', need: { chapter: 2 },
    greet: '「老仆不懂这些。不过……您要听句实话吗？」',
    observe: '「山庄里的事，绕来绕去，总绕回那本账。」',
    narrow: '「这条不对。太太不会这么写。」',
    success: '「对了。您耳朵比我好。」',
    fail: '「别急。老仆擦了三十年碗，也没一次擦干净。」'
  },
  {
    who: '顾昀', role: '作家助理', img: 'assets/img/p_gu.jpg', need: { chapter: 9 },
    greet: '「我、我可能帮不上忙……但我想试试。」',
    observe: '「岳老师说过，谜题的答案一般就在题面里。只是我们不肯信。」',
    narrow: '「这个肯定不对。江先生不会留下这么明显的把柄。」',
    success: '「解开了？太好了……我去把门锁上。」',
    fail: '「没关系，我陪你再看一遍。」'
  },
  {
    who: '老赵', role: '退休民警', img: 'assets/img/p_zhao.jpg', need: { chapter: 14 },
    greet: '「办案子，先看时间，再看人。」',
    observe: '「别管谁说了什么，先看谁在什么时候、在哪里。」',
    narrow: '「这条对不上口供。划掉。」',
    success: '「行，你这脑子，比我当年强。」',
    fail: '「急什么。案子放了二十七年，不差这一会儿。」'
  },
  {
    who: '何秀云', role: '记忆', img: 'assets/img/p_hexiuyun.jpg', need: { clue: 'door7' },
    greet: '「你来了。坐吧，别碰台灯。」',
    observe: '「有些答案，写的人不敢写，读的人却看得见。」',
    narrow: '「这个不对。那天晚上，没有这个人。」',
    success: '「你替我把这一页翻过去了。」',
    fail: '「没关系。我已经等了二十七年。」'
  },
  {
    who: '林小满', role: '工地安全员', img: 'assets/img/p_lin.jpg', need: { chapter: 26 },
    greet: '「你把安全扣放下。那东西不吉利。」',
    observe: '「别听他们讲动机。先看现场缺了什么。」',
    narrow: '「这个不对。工地上没人会这么干。」',
    success: '「行。你比我们工地上的监理靠谱。」',
    fail: '「再看一遍。死人不会说谎，活人会。」'
  },
  {
    who: '沈砚', role: '一九四七 · 侦探', img: 'assets/img/p_shenyan.jpg', need: { chapter: 32 },
    greet: '「先别急着下结论。把断口再看一遍。」',
    observe: '「案子不怕旧，怕的是所有人都觉得已经结了。」',
    narrow: '「这条不对。洪水不会留下这个方向。」',
    success: '「桥断了可以再修。你这脑子，能修桥。」',
    fail: '「不急。雨下了七天，我们才看了第一天。」'
  },
  {
    who: '陈念', role: '十六岁 · 读者', img: 'assets/img/p_chennian.jpg', need: { chapter: 38 },
    greet: '「沈阿姨，这本书里……哪一句是真的？」',
    observe: '「大人总说已经结了。可书还没读完。」',
    narrow: '「这个不对。周馆长不会从门走的。」',
    success: '「原来真的有人替死人说话。」',
    fail: '「没关系。我还能再读一遍。」'
  }
];

/* 随进度出现的留言：随时打开通讯器都能看到 */
const MESSAGES = [
  { id: 'm_gu_1', who: '顾昀', at: '23:14', need: { chapter: 10 }, text: '沈老师，警察又来了。他们问您有没有拿走什么。我没敢说。' },
  { id: 'm_gu_2', who: '顾昀', at: '01:47', need: { clue: 'oldbox' }, text: '阁楼的箱子您动过吗？我上去的时候，灰是乱的。' },
  { id: 'm_gu_3', who: '顾昀', at: '03:33', need: { flag: 'map_nightmare' }, text: '您昨晚一直在说话。我把门锁了两道。' },
  { id: 'm_bx_1', who: '白莘', at: '22:08', need: { chapter: 4 }, text: '今晚书房又亮灯了。您也看见了吗？' },
  { id: 'm_bx_2', who: '白莘', at: '03:34', need: { flag: 'map_nightmare' }, text: '你翻页的声音，我听得见。' },
  { id: 'm_wb_1', who: '魏伯', at: '05:20', need: { chapter: 3 }, text: '太太的旧账本，在柜子最底下。别说是我说的。' },
  { id: 'm_cj_1', who: '柴久', at: '04:12', need: { chapter: 5 }, text: '花园的土又翻开了。我没动。' },
  { id: 'm_wj_1', who: '温绛', at: '02:55', need: { chapter: 6 }, text: '母亲昨晚哼了一夜。第七句她没唱。' },
  { id: 'm_wz_1', who: '王婶', at: '23:59', need: { chapter: 14 }, text: '你走后，楼梯又响了。响到第三级。' },
  { id: 'm_wz_2', who: '王婶', at: '00:03', need: { clue: 'stair84' }, text: '你别一个人上楼。' },
  { id: 'm_zz_1', who: '老赵', at: '09:10', need: { chapter: 15 }, text: '卷宗我找到了。照片上少了一个人。' },
  { id: 'm_zz_2', who: '老赵', at: '09:12', need: { clue: 'truth84' }, text: '你要真想翻案，就别怕把活人也翻进去。' },
  { id: 'm_by_1', who: '白羽', at: '03:33', need: { clue: 'voice' }, text: '第七声不是叫给你听的。是叫给它自己的。' },
  { id: 'm_by_2', who: '白羽', at: '03:39', need: { clue: 'door7' }, text: '第七扇门后面，别坐那把椅子。' },
  { id: 'm_hx_1', who: '何秀云', at: '03:17', need: { clue: 'hush' }, text: '你听见了，对吧。' },
  { id: 'm_fl_1', who: '无脸人', at: '03:21', need: { clue: 'mirror' }, text: '你镜子里那张脸，借我用一晚。' },
  { id: 'm_gu_4', who: '顾昀', at: '08:40', need: { chapter: 25 }, text: '沈老师，青梧镇要拆了。你收到陈默的信了吗？' },
  { id: 'm_lin_1', who: '林小满', at: '06:12', need: { chapter: 26 }, text: '公示牌被人改过。你来看看。' },
  { id: 'm_zz_3', who: '老赵', at: '10:05', need: { chapter: 27 }, text: '你来了。我等你很久了。' },
  { id: 'm_han_1', who: '韩主编', at: '21:30', need: { chapter: 29 }, text: '纪念版的事，我们可以再谈。' },
  { id: 'm_tang_1', who: '阿棠', at: '17:40', need: { chapter: 31 }, text: '那本《鹊桥》是何秀云母亲的。最后一页被撕了。' },
  { id: 'm_sy_1', who: '沈砚', at: '23:10', need: { chapter: 32 }, text: '断口不对。你来看看。' },
  { id: 'm_aq_1', who: '阿鹊', at: '20:05', need: { chapter: 33 }, text: '我画下来了。你别告诉陆家的人。' },
  { id: 'm_gu_5', who: '顾昀', at: '03:33', need: { chapter: 36 }, text: '沈老师，你看完了吗？' },
  { id: 'm_tang_2', who: '阿棠', at: '10:20', need: { chapter: 37 }, text: '图书馆收到一批捐赠书，最上面那本夹着东西。' },
  { id: 'm_cn_1', who: '陈念', at: '21:05', need: { chapter: 38 }, text: '沈阿姨，周馆长不让我进书库。' },
  { id: 'm_zm_1', who: '周牧', at: '21:40', need: { chapter: 39 }, text: '读书会的事，我们可以私下谈。' },
  { id: 'm_gu_6', who: '顾昀', at: '22:10', need: { chapter: 40 }, text: '沈老师，又出事了？' }
];

const PARTNER_ACH = ['partner', 'partner10'];

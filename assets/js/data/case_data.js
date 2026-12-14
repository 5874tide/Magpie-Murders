/* ============================================================
   数据 · 读书会程序化案件
   读书会成员抽角色牌，每次生成一桩可解的小案子。
   ============================================================ */
'use strict';

const CASE_DATA = {
  victims: [
    { n: '顾长庚', role: '旧书店主' },
    { n: '许南枝', role: '花房主人' },
    { n: '陆文舟', role: '退休教师' },
    { n: '程晚照', role: '琴师' },
    { n: '周慎行', role: '钟表匠' },
    { n: '沈砚秋', role: '藏书家' }
  ],
  suspects: [
    { n: '唐见微', role: '出版社编辑', img: 'assets/img/p_tang.jpg' },
    { n: '白露', role: '花艺师', img: 'assets/img/p_baixin.jpg' },
    { n: '顾青', role: '旧书修复师', img: 'assets/img/p_gu.jpg' },
    { n: '韩松', role: '中学教师', img: 'assets/img/p_han.jpg' },
    { n: '林小满', role: '夜校学生', img: 'assets/img/p_lin.jpg' },
    { n: '魏伯', role: '守门人', img: 'assets/img/p_weibo.jpg' },
    { n: '赵四', role: '司机', img: 'assets/img/p_zhao.jpg' },
    { n: '温绛', role: '钢琴师', img: 'assets/img/p_wenjiang.jpg' },
    { n: '柴久', role: '园丁', img: 'assets/img/p_chaijiu.jpg' },
    { n: '白羽', role: '退休侦探', img: 'assets/img/p_baiyu.jpg' },
    { n: '陈念', role: '高中生', img: 'assets/img/p_chennian.jpg' },
    { n: '王妈', role: '管家', img: 'assets/img/p_wang.jpg' }
  ],
  rooms: [
    { n: '书房', x: 4, y: 8, w: 28, h: 34 },
    { n: '温室', x: 36, y: 8, w: 28, h: 34 },
    { n: '长廊', x: 68, y: 8, w: 28, h: 34 },
    { n: '厨房', x: 4, y: 52, w: 28, h: 34 },
    { n: '琴房', x: 36, y: 52, w: 28, h: 34 },
    { n: '阁楼', x: 68, y: 52, w: 28, h: 34 }
  ],
  weapons: ['裁纸刀', '铜烛台', '石镇纸', '旧伞骨', '药瓶', '书脊'],
  times: ['20:10', '20:40', '21:10', '21:40', '22:10', '22:40'],
  motives: ['一笔旧债', '一段旧情', '一份遗嘱', '一句封口', '一场嫉妒', '一次恐惧']
};

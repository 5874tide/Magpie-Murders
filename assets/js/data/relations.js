/* ============================================================
   数据 · 人物关系图谱
   need 未满足的节点/边不会显示，避免提前剧透。
   ============================================================ */
'use strict';

const RELATION_NODES = [
  { id: 'hexi', n: '何喜鹊', g: '手稿', role: '死者 · 女管家', need: {} },
  { id: 'baiyu', n: '白羽', g: '手稿', role: '侦探', need: {} },
  { id: 'qin', n: '秦九章', g: '手稿', role: '律师', need: {} },
  { id: 'luohong', n: '罗鸿', g: '手稿', role: '死者之子', need: {} },
  { id: 'wenjiang', n: '温绛', g: '手稿', role: '死者之女', need: {} },
  { id: 'chaijiu', n: '柴久', g: '手稿', role: '园丁', need: {} },
  { id: 'baixin', n: '白莘', g: '手稿', role: '家庭教师', need: {} },
  { id: 'yue', n: '岳鸣山', g: '现实', role: '作家', need: {} },
  { id: 'shen', n: '沈知夏', g: '现实', role: '编辑 · 你', need: {} },
  { id: 'gu', n: '顾昀', g: '现实', role: '作家', need: {} },
  { id: 'jiang', n: '江澈', g: '现实', role: '出版人', need: {} },
  { id: 'han', n: '韩守拙', g: '现实', role: '主编', need: {} },
  { id: 'laozhao', n: '老赵', g: '现实', role: '司机', need: {} },
  { id: 'he84', n: '何秀云', g: '旧档', role: '图书员', need: { flag: 'map_old' } },
  { id: 'lin', n: '林小满', g: '旧档', role: '学生', need: { flag: 'map_old' } },
  { id: 'wei', n: '魏伯', g: '旧档', role: '守门人', need: { flag: 'map_old' } },
  { id: 'he47', n: '阿鹊', g: '书中书', role: '画师', need: { flag: 'map_bridge47' } },
  { id: 'lu', n: '陆敬尧', g: '书中书', role: '商会会长', need: { flag: 'map_bridge47' } },
  { id: 'shenyan', n: '沈砚', g: '书中书', role: '记者', need: { flag: 'map_bridge47' } },
  { id: 'chenmo', n: '陈默', g: '后日谈', role: '工头', need: { flag: 'map_aftermath' } },
  { id: 'wu', n: '周牧', g: '第七个读者', role: '图书馆长', need: { flag: 'map_library25' } },
  { id: 'chennian', n: '陈念', g: '第七个读者', role: '高中生', need: { flag: 'map_library25' } },
  { id: 'shenwan', n: '沈晚', g: '第七个读者', role: '第七个读者', need: { flag: 'map_library25' } }
];

const RELATIONS = [
  { a: 'hexi', b: 'baiyu', type: '旧识', label: '客人', need: {} },
  { a: 'hexi', b: 'qin', type: '旧识', label: '法律顾问', need: {} },
  { a: 'hexi', b: 'luohong', type: '血缘', label: '母子', need: {} },
  { a: 'hexi', b: 'wenjiang', type: '血缘', label: '母女', need: {} },
  { a: 'hexi', b: 'chaijiu', type: '旧识', label: '主仆', need: {} },
  { a: 'hexi', b: 'baixin', type: '旧识', label: '家教', need: {} },
  { a: 'yue', b: 'shen', type: '旧识', label: '作者 / 编辑', need: {} },
  { a: 'yue', b: 'gu', type: '旧识', label: '旧友', need: {} },
  { a: 'yue', b: 'jiang', type: '共谋', label: '合作', need: {} },
  { a: 'shen', b: 'gu', type: '旧识', label: '编辑 / 作者', need: {} },
  { a: 'shen', b: 'laozhao', type: '旧识', label: '雇车', need: {} },
  { a: 'gu', b: 'jiang', type: '旧识', label: '出版', need: {} },
  { a: 'jiang', b: 'he84', type: '债', label: '一九八四年的债', need: { flag: 'map_old' } },
  { a: 'jiang', b: 'han', type: '共谋', label: '雇佣', need: { flag: 'map_aftermath' } },
  { a: 'han', b: 'chenmo', type: '共谋', label: '旧识', need: { flag: 'map_aftermath' } },
  { a: 'chenmo', b: 'chennian', type: '血缘', label: '父子', need: { flag: 'map_library25' } },
  { a: 'yue', b: 'he84', type: '谎言', label: '目击者', need: { flag: 'map_old' } },
  { a: 'he84', b: 'lin', type: '旧识', label: '同事', need: { flag: 'map_old' } },
  { a: 'he84', b: 'wei', type: '旧识', label: '邻居', need: { flag: 'map_old' } },
  { a: 'he47', b: 'he84', type: '血缘', label: '母女', need: { flag: 'map_bridge47' } },
  { a: 'he47', b: 'lu', type: '旧识', label: '画中人', need: { flag: 'map_bridge47' } },
  { a: 'shenyan', b: 'he47', type: '旧识', label: '调查者', need: { flag: 'map_bridge47' } },
  { a: 'shenyan', b: 'lu', type: '谎言', label: '替罪', need: { flag: 'map_bridge47' } },
  { a: 'wu', b: 'lu', type: '血缘', label: '外孙', need: { flag: 'map_library25' } },
  { a: 'wu', b: 'shenwan', type: '谎言', label: '馆长 / 读者', need: { clue: 'truth25' } },
  { a: 'chennian', b: 'shenwan', type: '旧识', label: '目击', need: { clue: 'truth25' } },
  { a: 'shen', b: 'chennian', type: '旧识', label: '调查搭档', need: { flag: 'map_library25' } }
];

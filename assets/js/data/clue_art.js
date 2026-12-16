/* 线索卡插画映射 */
'use strict';
(function () {
  if (typeof CLUES === 'undefined') return;
  Object.keys(CLUES).forEach(function (id, i) {
    CLUES[id].img = 'assets/img/clue/clue_' + ('0' + i).slice(-2) + '.jpg';
  });
})();

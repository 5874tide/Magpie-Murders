/* 街区地点插画映射 */
'use strict';
(function () {
  if (typeof TOWN_LOCATIONS === 'undefined') return;
  TOWN_LOCATIONS.forEach(function (l) {
    l.img = 'assets/img/town/' + l.id + '.jpg';
    l.interiorImg = 'assets/img/interior/' + l.id + '.jpg';
  });
})();

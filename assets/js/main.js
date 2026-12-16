/* ============================================================
   启动 main.js
   ============================================================ */
'use strict';

(function () {
  function boot() {
    // 读取自动存档，但先停在封面
    if (MG.hasAuto() && MG.loadAuto()) {
      UI.resumeScreen = MG.state.screen;
    }
    MG.state.screen = 'title';
    MG.boot();

    // 深夜读者
    const h = new Date().getHours();
    if (h >= 0 && h < 5) MG.unlockAch('night');

    UI.render();

    // 键盘
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) {
        if (e.key === 'Escape') { e.target.blur(); }
        return;
      }
      const drawer = document.getElementById('drawer');
      const talk = document.getElementById('talk');
      const chat = document.getElementById('chat');
      const casewall = document.getElementById('casewall');
      const archive = document.getElementById('archive');
      const confront = document.getElementById('confront');
      const casegen = document.getElementById('casegen');
      const lab = document.getElementById('lab');
      const mixer = document.getElementById('mixer');
      const vault = document.getElementById('vault');
      const ngplus = document.getElementById('ngplus');
      const workshop = document.getElementById('workshop');
      const help = document.getElementById('help');
      const town = document.getElementById('town');
      const replay = document.getElementById('replay');
      const mods = document.getElementById('mods');
      const challenge = document.getElementById('challenge');
      const show = document.getElementById('show');
      const memory = document.getElementById('memory');
      const spot = document.getElementById('spot');
      const jigsaw = document.getElementById('jigsaw');
      const story = document.getElementById('story');
      const studio = document.getElementById('studio');
      const darkroom = document.getElementById('darkroom');
      const ring = document.getElementById('ring');
      const forge = document.getElementById('forge');
      const board = document.getElementById('board');
      const poster = document.getElementById('poster');
      const palette = document.getElementById('palette');
      const isOpen = drawer && drawer.classList.contains('open');
      const talkOpen = talk && talk.classList.contains('open');
      const chatOpen = chat && chat.classList.contains('open');
      const caseOpen = casewall && casewall.classList.contains('open');
      const arOpen = archive && archive.classList.contains('open');
      const cfOpen = confront && confront.classList.contains('open');
      const cgOpen = casegen && casegen.classList.contains('open');
      const labOpen = lab && lab.classList.contains('open');
      const mixOpen = mixer && mixer.classList.contains('open');
      const vaultOpen = vault && vault.classList.contains('open');
      const ngOpen = ngplus && ngplus.classList.contains('open');
      const wsOpen = workshop && workshop.classList.contains('open');
      const helpOpen = help && help.classList.contains('open');
      const townOpen = town && town.classList.contains('open');
      const replayOpen = replay && replay.classList.contains('open');
      const modsOpen = mods && mods.classList.contains('open');
      const chOpen = challenge && challenge.classList.contains('open');
      const showOpen = show && show.classList.contains('open');
      const memOpen = memory && memory.classList.contains('open');
      const spotOpen = spot && spot.classList.contains('open');
      const jigOpen = jigsaw && jigsaw.classList.contains('open');
      const storyOpen = story && story.classList.contains('open');
      const studioOpen = studio && studio.classList.contains('open');
      const darkOpen = darkroom && darkroom.classList.contains('open');
      const ringOpen = ring && ring.classList.contains('open');
      const forgeOpen = forge && forge.classList.contains('open');
      const boardOpen = board && board.classList.contains('open');
      const posterOpen = poster && poster.classList.contains('open');
      const palOpen = palette && palette.classList.contains('open');
      if (e.key === 'Escape') {
        if (palOpen) { UI.closePalette(); }
        else if (posterOpen) { UI.closePoster(); }
        else if (boardOpen) { UI.closeBoard(); }
        else if (forgeOpen) { UI.closeForge(); }
        else if (ringOpen) { UI.closeRing(); }
        else if (darkOpen) { UI.closeDarkroom(); }
        else if (studioOpen) { UI.closeStudio(); }
        else if (storyOpen) { UI.closeStory(); }
        else if (jigOpen) { UI.closeJigsaw(); }
        else if (spotOpen) { UI.closeSpot(); }
        else if (memOpen) { UI.closeMemory(); }
        else if (showOpen) { UI.closeShow(); }
        else if (chOpen) { UI.closeChallenge(); }
        else if (modsOpen) { UI.closeMods(); }
        else if (replayOpen) { UI.closeReplay(); }
        else if (townOpen) { UI.closeTown(); }
        else if (helpOpen) { UI.closeHelp(); }
        else if (wsOpen) { UI.closeWorkshop(); }
        else if (ngOpen) { UI.closeNGPlus(); }
        else if (vaultOpen) { UI.closeVault(); }
        else if (mixOpen) { UI.closeMixer(); }
        else if (labOpen) { UI.closeLab(); }
        else if (cgOpen) { UI.closeCaseGen(); }
        else if (cfOpen) { UI.closeConfront(); }
        else if (arOpen) { UI.closeArchive(); }
        else if (caseOpen) { UI.closeCaseWall(); }
        else if (chatOpen) { UI.closeChat(); }
        else if (talkOpen) { UI.closeTalk(); }
        else if (isOpen) { UI.closeDrawer(); }
        else if (MG.state.screen === 'scene') { MG.gotoMap(MG.state.map); }
        return;
      }
      if (e.key === '?' || e.key === 'F1') { e.preventDefault(); helpOpen ? UI.closeHelp() : UI.openHelp(); return; }
      if (e.key === 'F3') { e.preventDefault(); if (window.PERF) PERF.toggle(); return; }
      if (MG.state.screen === 'title') return;
      const k = e.key.toLowerCase();
      if (k === 'm') { e.preventDefault(); isOpen ? UI.closeDrawer() : UI.openMapSelect(); }
      else if (k === 'c') { e.preventDefault(); isOpen ? UI.closeDrawer() : UI.openClues(); }
      else if (k === 'i') { e.preventDefault(); isOpen ? UI.closeDrawer() : UI.openItems(); }
      else if (k === 'd') { e.preventDefault(); isOpen ? UI.closeDrawer() : UI.openDeduce(); }
      else if (k === 'g') { e.preventDefault(); isOpen ? UI.closeDrawer() : UI.openGallery(); }
      else if (k === 't') { e.preventDefault(); chatOpen ? UI.closeChat() : UI.openChat(); }
      else if (k === 'l') { e.preventDefault(); isOpen ? UI.closeDrawer() : UI.openLog(); }
      else if (k === 'h') { e.preventDefault(); isOpen ? UI.closeDrawer() : UI.openOmens(); }
      else if (k === 'y') { e.preventDefault(); caseOpen ? UI.closeCaseWall() : UI.openCaseWall(); }
      else if (k === 'k') { e.preventDefault(); arOpen ? UI.closeArchive() : UI.openArchive(); }
      else if (k === 'j') { e.preventDefault(); cfOpen ? UI.closeConfront() : UI.openConfront(); }
      else if (k === 'b') { e.preventDefault(); cgOpen ? UI.closeCaseGen() : UI.openCaseGen(); }
      else if (k === 'v') { e.preventDefault(); labOpen ? UI.closeLab() : UI.openLab(); }
      else if (k === 'u') { e.preventDefault(); mixOpen ? UI.closeMixer() : UI.openMixer(); }
      else if (k === 'p') { e.preventDefault(); vaultOpen ? UI.closeVault() : UI.openVault(); }
      else if (k === 'o') { e.preventDefault(); ngOpen ? UI.closeNGPlus() : UI.openNGPlus(); }
      else if (k === 'w') { e.preventDefault(); wsOpen ? UI.closeWorkshop() : UI.openWorkshop(); }
      else if (k === 'r') { e.preventDefault(); townOpen ? UI.closeTown() : UI.openTown(); }
      else if (k === 'x') { e.preventDefault(); replayOpen ? UI.closeReplay() : UI.openReplay(); }
      else if (k === 'n') { e.preventDefault(); modsOpen ? UI.closeMods() : UI.openMods(); }
      else if (k === 'q') { e.preventDefault(); chOpen ? UI.closeChallenge() : UI.openChallenge(); }
      else if (k === 's') { e.preventDefault(); showOpen ? UI.closeShow() : UI.openShow(); }
      else if (k === 'e') { e.preventDefault(); memOpen ? UI.closeMemory() : UI.openMemory(); }
      else if (k === 'f') { e.preventDefault(); spotOpen ? UI.closeSpot() : UI.openSpot(); }
      else if (k === 'z') { e.preventDefault(); jigOpen ? UI.closeJigsaw() : UI.openJigsaw(); }
      else if (k === 'a') { e.preventDefault(); storyOpen ? UI.closeStory() : UI.openStory(); }
      else if (k === ' ' && !isOpen) { UI.finishType(); }
    });

    // 离开页面前保存
    window.addEventListener('beforeunload', function () { MG.save(true); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) MG.save(true);
    });
    // 定期把游玩时长写回；顺便检查深夜成就
    setInterval(function () {
      if (MG.state.screen !== 'title') MG.save();
      const hh = new Date().getHours();
      if (hh >= 0 && hh < 5) MG.unlockAch('night');
    }, 60000);

    // 首次进入的提示
    setTimeout(function () {
      if (!MG.hasAuto() && MG.state.screen === 'title') {
        MG.toast('建议戴耳机。环境音由浏览器实时合成。', 4200);
      }
    }, 1200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

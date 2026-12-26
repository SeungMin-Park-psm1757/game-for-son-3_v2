const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const baseUrl = 'http://127.0.0.1:4187/index.html';
const outputDir = path.join(process.cwd(), 'test-output');
const saveData = {
  gold:18000,
  stats:{rodPower:6,catchChance:4,reelSpeed:5,rodLuck:2,focusRing:2},
  fishCollection:{fish_pirami:5,fish_carp:15,fish_tuna:30,fish_moon_carp:5,fish_storm_tuna:5,fish_flying_fish:5,fish_lionfish:5,fish_parrotfish:5,fish_anchovy:5,fish_mangdoong:5,fish_gizzard_shad:5},
  currentChapter:4,highestChapter:4,hasSeenFirstStory:true,
  hasSeenMidChapterEvent:{},fishMilestonesSeen:{fish_pirami:{5:true},fish_carp:{5:true,15:true},fish_tuna:{5:true,15:true,30:true}},
  snacksPurchased:{aquarium_swarm_snack:3,aquarium_follow_snack:1},
  decorPurchased:{aquarium_coral_garden:1,aquarium_shell_bed:1,aquarium_bubble_fountain:1,aquarium_treasure_castle:1,aquarium_kelp_arch:1},
  eventCards:{},bossDefeated:{},bossFailed:{2:1},bossDefeatedCount:{},maxLevelCelebrated:{},allMaxCelebrated:false,
  seyeonMaxEventSeen:{},comboBook:{},activeComboGoals:[],specialSnackFedCount:7,specialSnackBehaviorsSeen:{swarm_first:true,bubble_ring:true},
  aquariumMomentsSeen:{homeSeaStory:true,coralThemeStory:true},firstPlayStartedAt:Date.now()-600000,tutorialBoostEndsAt:Date.now()-300000
};
function assert(ok, message) {if(!ok) throw new Error(message);}

/** SceneManager.start does NOT stop another concurrently active scene. The
 * previous smoke test rendered the aquarium on top of all four fishing regions.
 * Stop every active scene first and ensure at least two actual render frames. */
async function openOnlyScene(page, key, config) {
  await page.evaluate(({key,config})=>{
    const manager=window.gameManagers._phaserGame.scene;
    for(const scene of manager.getScenes(true)) manager.stop(scene.scene.key);
    manager.start(key,config);
  },{key,config});
  await page.waitForFunction(key=>{
    const manager=window.gameManagers?._phaserGame?.scene;
    return manager?.isActive(key)&&manager.getScenes(true).length===1;
  },key,{timeout:12000});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.waitForTimeout(100);
}
(async () => {
  fs.mkdirSync(outputDir,{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const pageErrors=[];const consoleErrors=[];
  page.on('pageerror',e=>pageErrors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
  try {
    await page.goto(baseUrl,{waitUntil:'load',timeout:30000});
    await page.waitForFunction(()=>window.gameManagers?._phaserGame?.scene?.isActive('IntroScene'),{timeout:30000});
    await page.evaluate(d=>localStorage.setItem('fishingGameData',JSON.stringify(d)),saveData);
    await page.reload({waitUntil:'load'});
    await page.waitForFunction(()=>window.gameManagers?._phaserGame?.scene?.isActive('IntroScene'),{timeout:30000});
    const header=await page.evaluate(()=>{
      const bar=document.getElementById('persistent-ui');
      const rects=['gold-display','late-goal-display','book-open-btn','mute-btn','shop-open-btn','settings-open-btn']
        .map(id=>({id,...(()=>{const r=document.getElementById(id).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};})()}));
      const barRect=bar.getBoundingClientRect();
      return {childIds:[...bar.children].map(n=>n.id),display:getComputedStyle(bar).display,
        rects,bar:{left:barRect.left,right:barRect.right,top:barRect.top,bottom:barRect.bottom,height:barRect.height},
        viewport:innerWidth,documentWidth:document.documentElement.scrollWidth};
    });
    assert(header.childIds.join(',')==='gold-display,late-goal-display,book-open-btn,mute-btn,shop-open-btn,settings-open-btn','Unexpected mobile header structure');
    assert(header.display==='grid','Expected compact mobile grid');
    assert(header.documentWidth<=header.viewport+1,'Header causes horizontal scrolling');
    assert(header.bar.left>=-1&&header.bar.right<=header.viewport+1&&header.bar.height<=46,'Header container too large');
    assert(header.rects.every(x=>x.left>=-1&&x.right<=header.viewport+1&&x.height>=40&&x.height<=44),
      'Header item clipped or wrong height: '+JSON.stringify(header.rects));
    const headerTop=Math.min(...header.rects.map(x=>x.top));
    const headerBottom=Math.max(...header.rects.map(x=>x.bottom));
    assert(headerBottom-headerTop<=44,'Header wrapped to multiple rows: '+JSON.stringify(header.rects));
    const introFit=await page.evaluate(()=>{
      const s=window.gameManagers._phaserGame.scene.getScene('IntroScene');
      return {sx:s.bg.scaleX,sy:s.bg.scaleY,width:s.bg.displayWidth,height:s.bg.displayHeight};
    });
    assert(Math.abs(introFit.sx-introFit.sy)<0.001 && introFit.width>=720 && introFit.height>=1280,
      'Intro background must cover the viewport without distortion');
    await page.screenshot({path:path.join(outputDir,'mobile-intro.png'),fullPage:true});
    const textureFilters=await page.evaluate(()=>{
      const textures=window.gameManagers._phaserGame.textures;
      return ['fish_carp','fish_whale_shark','bg_coast','char_lv1','char_lv6','fish_moray_eel']
        .every(key => textures.exists(key) && textures.get(key).source[0].scaleMode === Phaser.Textures.FilterMode.LINEAR);
    });
    assert(textureFilters, 'Painted textures must use linear filtering');
    assert(await page.evaluate(() => !performance.getEntriesByType('resource')
      .some(entry => /assets\/(harbor\/|cove-preview\/|images\/v3-harbor)/.test(entry.name))), 'Legacy art request');
    const combos=await page.evaluate(()=>{
      window.gameManagers.uiManager.openComboBook();
      const popup=document.getElementById('combo-book-popup');
      const ret={goals:popup?.querySelectorAll('.combo-goal-card').length,cards:popup?.querySelectorAll('.combo-card').length};
      document.getElementById('combo-book-close-btn').click();return ret;
    });
    assert(combos.goals>=1&&combos.cards>=10,'Combo book fails to render');
    await openOnlyScene(page,'AquariumScene');
    await page.evaluate(()=>window.gameManagers.uiManager.clearComboStickerCelebration());
    await page.screenshot({path:path.join(outputDir,'mobile-aquarium.png'),fullPage:true});
    const aquarium=await page.evaluate(()=>{
      const scene=window.gameManagers._phaserGame.scene.getScene('AquariumScene');
      scene.toggleMagnifier(true);
      scene.updateMagnifier(360,40);
      const top=scene.magPointerY;
      const width=scene.magZoomCanvas.width;
      scene.updateMagnifier(360,1240);
      const bottom=scene.magPointerY;
      const lens=scene.magLensEl.getBoundingClientRect();
      const stages=scene.fishes.filter(f=>['fish_pirami','fish_carp','fish_tuna'].includes(f.fishData.id)).map(f=>({id:f.fishData.id,stage:f.growthStage}));
      scene.openAquariumShop();const shopCount=scene.shopUi.length;scene.closeAquariumShop();
      scene.feedSpecialSnack('aquarium_swarm_snack');
      return {top,bottom,width,lens:{left:lens.left,right:lens.right,top:lens.top,bottom:lens.bottom},stages,
        decor:Object.keys(scene.decorObjects).length,shopCount,isFeeding:scene.isFeeding,
        reacted:scene.fishes.filter(f=>!!f.feedState).length,recognition:!!scene.model.specialSnackBehaviorsSeen.recognition,
        validY:scene.fishes.filter(f=>!f.isFixed).every(f=>f.minY<=f.maxY&&f.y>=f.minY&&f.y<=f.maxY),
        eventDecor:scene.fishes.filter(f=>['fish_moon_carp','fish_storm_tuna'].includes(f.fishData.id)).map(f=>({id:f.fishData.id,halo:!!f.eventAura,spark:!!f.eventSpark}))};
    });
    assert(aquarium.bottom>aquarium.top,'Magnifier did not reach lower tank');
    assert(aquarium.width>0&&aquarium.lens.left>=0&&aquarium.lens.right<=390,'Magnifier out of phone bounds');
    assert(aquarium.validY,'Fish outside their swimming band');
    assert(aquarium.eventDecor.length===2&&aquarium.eventDecor.every(x=>x.halo&&x.spark),'Special event fish visuals missing');
    const stages=Object.fromEntries(aquarium.stages.map(f=>[f.id,f.stage]));
    assert(stages.fish_pirami===0&&stages.fish_carp===1&&stages.fish_tuna===2,'Fish growth stages wrong');
    assert(aquarium.decor>=5&&aquarium.shopCount>0,'Aquarium decoration/shop not rendered');
    assert(aquarium.isFeeding&&aquarium.reacted>0&&aquarium.recognition,'Aquarium snack reaction failed');
    // Deterministic three-card award: regression coverage cannot depend on random unlock timing.
    await page.evaluate(()=>window.gameManagers.uiManager.showComboStickerCelebration([
      {id:'combo_coast_snack_friends',name:'연안 간식 친구들'},
      {id:'combo_treasure_scouts',name:'보물섬 정찰대'},
      {id:'combo_snack_swarm',name:'우르르 간식 파티'}
    ]));
    // Card intro CSS intentionally overshoots its final box; measure final layout, not a transient rotated frame.
    await page.addStyleTag({content:'.combo-sticker-burst-card { animation:none !important; transform:none !important; }'});
    const stickerLayout=await page.evaluate(()=>{
      const burst=document.querySelector('.combo-sticker-burst');
      const cards=[...(burst?.querySelectorAll('.combo-sticker-burst-card')||[])].map(el=>{
        const r=el.getBoundingClientRect();
        return {left:r.left,right:r.right,width:r.width};
      });
      return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,
        burst:!!burst,cards};
    });
    assert(stickerLayout.burst&&stickerLayout.cards.length===3,'Three-card award not visible');
    assert(stickerLayout.documentWidth<=stickerLayout.viewport+1,'Combo stickers cause horizontal scrolling');
    assert(stickerLayout.cards.every(r=>r.left>=-1&&r.right<=stickerLayout.viewport+1),
      'Combo sticker card rendered outside the phone viewport');
    await page.screenshot({path:path.join(outputDir,'mobile-awards.png'),fullPage:true});
    const alternateWidths=[];
    for(const width of [360,412]) {
      await page.setViewportSize({width,height:844});
      // Burst auto-dismisses after 2.4s: re-trigger for each viewport under test.
      await page.evaluate(()=>window.gameManagers.uiManager.showComboStickerCelebration([
        {id:'combo_coast_snack_friends',name:'연안 간식 친구들'},
        {id:'combo_treasure_scouts',name:'보물섬 정찰대'},
        {id:'combo_snack_swarm',name:'우르르 간식 파티'}
      ]));
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const layout=await page.evaluate(()=>{
        const header=document.getElementById('persistent-ui').getBoundingClientRect();
        const cards=[...document.querySelectorAll('.combo-sticker-burst-card')]
          .map(el=>el.getBoundingClientRect()).map(r=>({left:r.left,right:r.right}));
        const headerItems=['gold-display','late-goal-display','book-open-btn','mute-btn','shop-open-btn','settings-open-btn']
          .map(id=>document.getElementById(id).getBoundingClientRect())
          .map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height}));
        return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,
          header:{left:header.left,right:header.right,height:header.height},headerItems,cards};
      });
      assert(layout.documentWidth<=width+1,'Horizontal overflow at '+width+'px');
      assert(layout.header.left>=-1&&layout.header.right<=width+1&&layout.header.height<=46,'Header clipped/wrapped at '+width+'px');
      const rowTop=Math.min(...layout.headerItems.map(x=>x.top));
      const rowBottom=Math.max(...layout.headerItems.map(x=>x.bottom));
      assert(rowBottom-rowTop<=44&&layout.headerItems.every(x=>x.left>=-1&&x.right<=width+1&&x.height>=40),
        'Header is not one row at '+width+'px: '+JSON.stringify(layout.headerItems));
      assert(layout.cards.length===3&&layout.cards.every(c=>c.left>=-1&&c.right<=width+1),
        'Sticker clipped at '+width+'px: '+JSON.stringify(layout));
      alternateWidths.push({width,layout});
      await page.screenshot({path:path.join(outputDir,'mobile-awards-'+width+'.png'),fullPage:true});
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await page.evaluate(()=>window.gameManagers.uiManager.clearComboStickerCelebration());
    await openOnlyScene(page,'GameScene',{region:1});
    const quietHeader=await page.evaluate(()=>{
      const scene=window.gameManagers._phaserGame.scene.getScene('GameScene');
      const banner=scene.eventBannerText;
      return {goalText:scene.uiElements.goalText?.text,
        banner:banner?{y:banner.y,bottom:banner.getBounds().bottom,height:scene.scale.height}:null};
    });
    assert(quietHeader.goalText==='','Unlocked-area label should not repeat the phone HUD');
    if (quietHeader.banner) assert(quietHeader.banner.y>=quietHeader.banner.height*.90 &&
      quietHeader.banner.bottom<=quietHeader.banner.height+5,
      'Weekly banner must stay in lower safe area: '+JSON.stringify(quietHeader));
    const fishing=await page.evaluate(()=>{
      const scene=window.gameManagers._phaserGame.scene.getScene('GameScene');
      const fishCount=scene.wanderingFishes.length;
      const widths=scene.wanderingFishes.map(f=>f.displayWidth);
      scene.startApproach(scene.scale.width/2,scene.scale.height*.55);
      const backButton = scene.children.list.find(o=>o.type==='Text' && o.text==='← 집으로');
      const backBounds=backButton?.getBounds();
      const instructionBounds=scene.uiElements.instruction.getBounds();
      return {fishCount,widths,gameState:scene.gameState,
        backButton:{visible:!!backButton?.visible,top:backBounds?.top,bottom:backBounds?.bottom,
          instructionTop:instructionBounds.top},
        background:{key:scene.bg.texture.key,sx:scene.bg.scaleX,sy:scene.bg.scaleY,
          width:scene.bg.displayWidth,height:scene.bg.displayHeight}};
    });
    assert(fishing.fishCount>=4&&fishing.fishCount<=7,'No ambient fish');
    assert(fishing.widths.every(w=>w>=70&&w<=300),'Fish display size invalid');
    assert(fishing.gameState==='APPROACH','Fishing did not start');
    assert(fishing.backButton.visible && fishing.backButton.top>=0 &&
      fishing.backButton.bottom+4<=fishing.backButton.instructionTop,
      'Return button overlaps the game instruction: '+JSON.stringify(fishing.backButton));
    assert(Math.abs(fishing.background.sx-fishing.background.sy)<0.001 &&
      fishing.background.width>=720&&fishing.background.height>=1280,'Freshwater backdrop distorted');
    await page.screenshot({path:path.join(outputDir,'mobile-fishing.png'),fullPage:true});
    const rare=await page.evaluate(()=>{
      const scene=window.gameManagers._phaserGame.scene.getScene('GameScene');
      const reveal=scene.showCatchReveal({id:'fish_whale_shark',grade:'SSR'});
      return {active:!!reveal?.image?.active,width:reveal?.image?.displayWidth||0};
    });
    assert(rare.active&&rare.width>200&&rare.width<=446,'Rare fish art reveal failed');
    await page.screenshot({path:path.join(outputDir,'mobile-rare-reveal.png'),fullPage:true});
    // Check all original background assets in-game; do not infer visual quality from MIME type alone.
    for (const [region,key] of [[2,'bg_coast'],[3,'bg_sea'],[4,'bg_treasure_island']]) {
      await openOnlyScene(page,'GameScene',{region});
      await page.waitForFunction(({region,key})=>{
        const s=window.gameManagers?._phaserGame?.scene?.getScene('GameScene');
        return s?.scene?.isActive() && s.region===region && s.bg?.texture?.key===key;
      },{region,key},{timeout:12000});
      const background=await page.evaluate(()=>{
        const bg=window.gameManagers._phaserGame.scene.getScene('GameScene').bg;
        return {sx:bg.scaleX,sy:bg.scaleY,width:bg.displayWidth,height:bg.displayHeight};
      });
      assert(Math.abs(background.sx-background.sy)<0.001 &&
        background.width>=720 && background.height>=1280,'Backdrop distorted in region '+region);
      if (region===4) {
        const layout=await page.evaluate(()=>{
          const scene=window.gameManagers._phaserGame.scene.getScene('GameScene');
          const goal=scene.uiElements.goalText.getBounds();
          const instruction=scene.uiElements.instruction.getBounds();
          const character=scene.character.getBounds();
          return {goal:{top:goal.top,bottom:goal.bottom},
            instruction:{top:instruction.top,bottom:instruction.bottom},
            character:{top:character.top,bottom:character.bottom},height:scene.scale.height};
        });
        assert(layout.goal.top>=0 && layout.instruction.bottom<=layout.height &&
          layout.instruction.top>=layout.character.bottom+1 &&
          layout.goal.bottom<=layout.character.top-1,
          'Current chapter goal covers instruction or character: '+JSON.stringify(layout));
      }
      await page.screenshot({path:path.join(outputDir,'mobile-region-'+region+'.png'),fullPage:true});
    }
    for (const width of [360,390,412]) {
      await page.setViewportSize({width,height:844});
      await page.evaluate(()=>{window.gameManagers.playerModel.currentChapter=5;});
      await openOnlyScene(page,'IntroScene');
      const intro=await page.evaluate(()=>{
        const scene=window.gameManagers._phaserGame.scene.getScene('IntroScene');
        const canvas=scene.game.canvas.getBoundingClientRect();
        const sx=canvas.width/scene.scale.width,sy=canvas.height/scene.scale.height;
        const box=o=>{const r=o.getBounds();return {left:canvas.left+r.left*sx,right:canvas.left+r.right*sx,
          top:canvas.top+r.top*sy,bottom:canvas.top+r.bottom*sy,height:r.height*sy};};
        const group=items=>({top:Math.min(...items.map(x=>x.top)),bottom:Math.max(...items.map(x=>x.bottom))});
        const e=scene.introElements;
        const chapters=e.chapters.map(box),notices=e.notices.map(box),actions=e.actions.map(box);
        return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,
          title:box(e.title),subtitle:box(e.subtitle),chapters:group(chapters),chapterButtons:chapters,
          notices:group(notices),noticeLines:notices,actions:group(actions),actionButtons:actions,
          noticeText:e.notices.map(n=>n.text),
          headerBottom:document.getElementById('persistent-ui').getBoundingClientRect().bottom,
          canvasTop:canvas.top,canvasBottom:canvas.bottom};
      });
      assert(intro.documentWidth<=width+1,'Intro causes horizontal scrolling at '+width+'px');
      assert(intro.title.top>=intro.headerBottom+15,'Title overlaps header at '+width+'px: '+JSON.stringify(intro));
      assert(intro.title.bottom+15<=intro.subtitle.top&&intro.subtitle.bottom<intro.chapters.top&&
        intro.chapters.bottom<intro.notices.top&&intro.notices.bottom<intro.actions.top,
        'Intro sections overlap at '+width+'px: '+JSON.stringify(intro));
      assert(intro.chapterButtons.length===4&&intro.chapterButtons.every(b=>b.height>=40),
        'Chapter buttons too small at '+width+'px: '+JSON.stringify(intro.chapterButtons));
      assert(intro.actionButtons.length===6&&intro.actionButtons.every(b=>b.height>=40),
        'Menu buttons too small at '+width+'px: '+JSON.stringify(intro.actionButtons));
      for (const buttons of [intro.chapterButtons,intro.actionButtons]) {
        assert(buttons.every((a,i)=>buttons.slice(i+1).every(b=>
          a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top)),
          'Buttons overlap at '+width+'px: '+JSON.stringify(buttons));
        assert(buttons.every(b=>b.left>=0&&b.right<=width),
          'Button extends beyond viewport at '+width+'px: '+JSON.stringify(buttons));
      }
      assert(intro.actions.bottom<intro.canvasBottom-20,
        'Menu overlaps reset/safe area at '+width+'px: '+JSON.stringify(intro));
      assert(intro.noticeText[0].includes('모든 챕터 클리어')&&intro.noticeText.length===2,
        'Completed-game notice/extension is missing at '+width+'px: '+JSON.stringify(intro.noticeText));
      await page.screenshot({path:path.join(outputDir,`mobile-${width}-intro.png`),fullPage:true});
      await openOnlyScene(page,'AquariumScene');
      await page.screenshot({path:path.join(outputDir,`mobile-${width}-aquarium.png`),fullPage:true});
      for (const region of [1,2,3,4]) {
        await openOnlyScene(page,'GameScene',{region});
        await page.screenshot({path:path.join(outputDir,`mobile-${width}-region-${region}.png`),fullPage:true});
      }
      await page.evaluate(()=>window.gameManagers._phaserGame.scene
        .getScene('GameScene').showCatchReveal({id:'fish_whale_shark',grade:'SSR'}));
      await page.screenshot({path:path.join(outputDir,`mobile-${width}-rare-reveal.png`),fullPage:true});
    }
    await page.evaluate(()=>{window.gameManagers.playerModel.currentChapter=4;});
    assert(pageErrors.length===0,'Page errors: '+pageErrors.join(' | '));
    assert(consoleErrors.length===0,'Console errors: '+consoleErrors.join(' | '));
    console.log(JSON.stringify({header,combos,aquarium,stickerLayout,alternateWidths,fishing,pageErrors,consoleErrors},null,2));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
const $=id=>document.getElementById(id);
const stage=$('stage'),panel=$('panel'),bed=$('bed'),bell=$('bell');
const still=matchMedia('(prefers-reduced-motion: reduce)');
const arrow='<svg viewBox="0 0 36 14" aria-hidden="true"><path d="M1 7H34M27 1L34 7L27 13"/></svg>';
const names=['白莲','粉莲','红莲'], numerals=['一','二','三','四','五'];
const musings=[
 ['在大脑里','你想到这里时，是因为刚才在做选择吗？'],
 ['在胸口','刚才看见这朵花时，你的胸口有什么感觉？'],
 ['我觉得它没有固定的位置','再看一眼这朵花，你会怎么形容那份喜欢？'],
 ['我还说不清','那就把这个问题带着，一起听下去。']
];
let scene='cover',turn=0,chosen=-1,peek=-1,auto=false,sound=true;
let timer,reveal,ringEnd,volumeFrame;
const action=(word,cmd='next',style='')=>'<button class="pill '+style+'" data-do="'+cmd+'">'+word+arrow+'</button>';
const link=(word,cmd)=>'<button class="text" data-do="'+cmd+'">'+word+'</button>';
const currentChapter=()=>scene==='observe'?2:chaptersStart.indexOf(scene);
function play(audio){audio.play().catch(()=>{/* Silent viewing remains available. */})}
function ring(){
  bell.pause();bell.currentTime=0;
  if(sound&&!document.hidden)play(bell)
}
function mix(){
  const stop=scene==='cover'||!sound||document.hidden||(scene==='scrolls'&&peek===2);
  cancelAnimationFrame(volumeFrame);
  if(stop){bed.pause();bell.pause();return}
  if(bed.paused)play(bed);
  const target=panel.open ? .07 : ({seek:.085,meet:.16,observe:.09}[scene]||.31);
  function adjust(){
    try{bed.volume+=(target-bed.volume)*.075}catch{return}
    if(Math.abs(target-bed.volume)>.007&&bed.volume!==1)volumeFrame=requestAnimationFrame(adjust)
  }
  adjust()
}
bed.volume=.23;bell.volume=.47;
$('sound').onclick=()=>{
  sound=!sound;$('sound').setAttribute('aria-pressed',sound);mix();
  if(sound&&scene==='scrolls'&&peek===2)showCard(2);
  else if(sound&&scene==='cover')ring();
};
const blooms=names.map((name,i)=>{
  const flower=document.createElement('button');
  flower.className='flower';flower.style.setProperty('--delay',(-1.35*i)+'s');
  flower.setAttribute('aria-label','选这朵'+name);
  flower.innerHTML='<canvas width="600" height="420"></canvas><div class="reflect"><canvas width="600" height="420"></canvas></div>';
  $('flowers').append(flower);
  flower.onclick=()=>{chosen=i;go('seek')};
  const [art,reflection]=flower.querySelectorAll('canvas');
  let frame,value=0;
  function draw(t){
    paintLotus(art,i,value=t);
    const g=reflection.getContext('2d');g.clearRect(0,0,600,420);g.drawImage(art,0,0,600,480)
  }
  draw(0);
  return function update(picked){
    flower.disabled=scene!=='choose';
    flower.setAttribute('aria-hidden',flower.disabled);
    flower.classList.toggle('picked',picked);
    cancelAnimationFrame(frame);
    const start=performance.now(),from=value,to=picked?1:0;
    if(from===to)return;
    if(still.matches||!picked){draw(to);return}
    function grow(now){
      const step=Math.min(1,(now-start)/1330);
      draw(from+(to-from)*(1-(1-step)**3));
      if(step<1)frame=requestAnimationFrame(grow)
    }
    frame=requestAnimationFrame(grow)
  }
});
$('marks').innerHTML=chapters.map((word,i)=>'<button data-do="jump'+i+'" aria-label="第'+numerals[i]+'幕，'+word+'"><i></i><span>'+word+'</span></button>').join('');
function petals(){blooms.forEach((update,i)=>update(i===chosen&&(scene==='seek'||document.body.classList.contains('focused'))))}
function hall(){
  const observe=scene==='observe';
  const [who,what]=lines[turn];
  const tag=who==='引路人'?'教学旁白':'白话转述 · 卷一节选';
  const hotspots=observe?'<button class="spot inside" data-do="near" aria-pressed="false"><i></i>堂内</button><button class="spot" data-do="far" aria-pressed="false"><i></i>林间</button>':'';
  const whoText=observe?'停一停<small>画面观察</small>':who+'<small>'+tag+'</small>';
  const text=observe?'你先注意到了什么？<br>点一点堂内，或是远处的树林。':what;
  const label=observe?'听阿难回答':turn===lines.length-1?'展开画卷':turn===10?'看一看':turn===7?'继续追问':'下一句';
  return '<div class="hall-tag">法会场景 · 艺术复原</div>'+hotspots+
    '<div class="bottom"><div class="role">'+whoText+'</div><p id="words">'+text+
    '</p><div class="actions">'+(turn===7?link('先看下一幕','jump3'):link('对照原文','book'))+action(label)+'</div></div>'
}
function gallery(){
  const cards=previews.map(([,name],i)=>'<button class="card" data-do="card'+i+'" aria-pressed="false"><strong>'+name+'</strong></button>').join('');
  return '<div class="gallery"><div class="ord">初识楞严</div><h2>《大佛顶首楞严经》</h2><div class="cards">'+cards+
    '</div><div class="snippet" id="snippet"><p>一条河，一条花巾，一声钟。<br>选一幅画，想一想画里的问题。</p></div><div class="actions">'+action('回到荷塘')+'</div></div>'
}
function showCard(i){
  clearTimeout(ringEnd);bell.pause();peek=i;
  document.querySelectorAll('.card').forEach((c,k)=>c.setAttribute('aria-pressed',k===i));
  mix();
  const detail=$('snippet');
  detail.innerHTML='<p>'+previews[i][2]+'</p>';
  if(i===2){
    ring();
    const end=Number.isFinite(bell.duration)?bell.duration*1000:8100;
    detail.innerHTML='<p>钟声响起。'+(sound?previews[i][2]:'（已静音）')+'</p>';
    ringEnd=setTimeout(()=>{
      detail.innerHTML='<p>余音渐歇……</p>';
      ringEnd=setTimeout(()=>{
        detail.innerHTML='<p>钟声停了。你是怎么知道它停了的？</p>'
      },end*.52)
    },end*.48)
  }
  schedule()
}
function go(to,n=0){
  if(panel.open)panel.close();
  clearTimeout(reveal);clearTimeout(ringEnd);
  if(scene==='scrolls'||to==='cover'||scene==='cover'||to==='meet')bell.pause();
  if(to==='cover'){chosen=-1;auto=false;bed.currentTime=0}
  scene=to;turn=n;peek=-1;
  document.body.className=scene==='observe'?'meet observe':scene;
  $('marks').querySelectorAll('button').forEach((b,i)=>{
    if(currentChapter()===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
  });
  let html;
  switch(scene){
    case 'cover':
      html='<div class="title-block"><div class="ord">第一篇</div><h1>初识楞严<span class="seal">缘起</span></h1><p>从一朵莲花，走进《楞严经》</p>'+action('开启旅程','next','large')+'</div>';
      break;
    case 'choose':
      chosen=-1;
      html='<div class="bottom"><h2>这一池莲花里，你最喜欢哪一朵？</h2><div class="caption">轻轻点一下，指给我看。</div>'+link('暂时不选','next')+'</div>';
      ring();
      break;
    case 'seek':{
      const lead=chosen<0?'这一池莲花，有没有哪一朵让你多看了一眼？':'刚才，你指给我看了那朵'+names[chosen]+'。';
      const ask=chosen<0?'心里生起喜欢的时候，心在哪里？':'那颗喜欢这朵花的心，在哪里？';
      document.body.classList.add('waiting');
      if(chosen<0)document.body.classList.add('unpicked');
      html='<div class="bottom"><p class="lead">'+lead+'</p><h2>'+ask+'</h2><div class="actions">'+action('听听阿难怎么说')+link('看看几种想法','ideas')+'</div></div>';
      reveal=setTimeout(()=>document.body.classList.remove('waiting'),5000);
      break;
    }
    case 'meet':case 'observe': html=hall();break;
    case 'scrolls':html=gallery();break;
    case 'home':
      auto=false;
      html='<div class="bottom"><p class="lead">'+(chosen<0?'再看一眼这一池莲花。':'还认得你选的那朵花吗？')+
        '</p><p>从一朵花，问到了自己的心。<br>祇园精舍里的这场问答，后来是怎样译成汉文，来到我们眼前的？</p><div class="actions"><span class="hint">下一篇 · 东传　待续</span>'+link('再走一遍','cover')+'</div></div>';
      if(chosen>=0)reveal=setTimeout(()=>{document.body.classList.add('focused');petals()},2000);
      break;
  }
  stage.innerHTML=html;
  if(scene!=='cover')stage.focus({preventScroll:true});
  else if(document.activeElement!==document.body)$('brand').focus({preventScroll:true});
  petals();mix();schedule()
}
function next(){
  if(scene==='meet'&&turn===10)return go('observe',10);
  if(scene==='observe')return go('meet',11);
  if(scene==='meet'&&turn<lines.length-1)return go('meet',turn+1);
  if(scene==='scrolls'&&auto&&peek<2)return showCard(peek+1);
  if(scene!=='home')go(chaptersStart[currentChapter()+1])
}
function back(){
  auto=false;
  if(scene==='observe')return go('meet',10);
  if(scene==='meet'&&turn===11)return go('observe',10);
  if(scene==='meet'&&turn>0)return go('meet',turn-1);
  if(scene==='scrolls')return go('meet',lines.length-1);
  go(chaptersStart[currentChapter()-1]||'cover')
}
function schedule(){
  clearTimeout(timer);
  $('auto').hidden=scene==='home';
  $('auto').textContent=auto?'暂停播放':'自动播放';
  $('auto').setAttribute('aria-pressed',auto);
  if(!auto||panel.open||document.hidden)return;
  let duration={choose:9500,seek:12500,observe:8000,scrolls:[3000,11500,10000,14000][peek+1]}[scene];
  if(scene==='meet')duration=1600+lines[turn][1].length*185;
  timer=setTimeout(next,duration)
}
function modal(title,detail){
  $('heading').textContent=title;$('info').innerHTML=detail;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;$('close').focus();mix();schedule()
}
function passage(){
  let key='where';
  if(currentChapter()===2)key=lines[turn][2];
  else if(scene==='scrolls'&&peek>-1)key=previews[peek][0];
  else if(scene==='choose'||scene==='seek')key='see';
  const [name,vol,page,excerpt,note]=passages[key];
  modal('经文原文 · '+name,
    '<p class="fine">《大佛顶首楞严经》卷'+vol+' · 节选</p><blockquote lang="zh-Hant">'+excerpt+
    '</blockquote><div class="fine">CBETA《大正藏》第 19 册，第 945 号<br>T19n0945，'+page+'</div><hr><div class="fine">白话说明</div><p>'+note+
    '</p>'+link('底本与讲解依据','sources'))
}
function sources(){
  modal('底本与讲解依据','<p>经文节选依 CBETA 电子佛典《大正藏》T19n0945。经文下方的数字与字母依次为页、栏、行。</p><hr>'+
    '<p class="fine">第三幕 · 卷一问答</p><p>四家讲解各有侧重。这里是编写时的归纳。</p><p>交光真鉴大师《正脉疏》提醒读者，追问心在哪里，并没有责备阿难发心出家的意思。</p><p>圆瑛法师《大佛顶首楞严经讲义》第二卷分开解释能看见和能喜爱，又细说了讲堂内外的比喻。</p><p>宣化上人《大佛顶首楞严经浅释》用分辨好丑、善恶来说明阿难说的「识心」。</p><p>南怀瑾老师《楞严大义今释》第一章以日常问答引出第一种想法，再用堂中所见来检验。</p>'+
    '<p>人物对白为白话转述，有所节略。经中还讲了怎样直心作答，另有国王讨贼的比喻与摩顶示定等段落。选花、观察讲堂与画卷提问均为教学设计。</p>'+
    '<p class="fine">第四幕 · 观河、解结、听钟</p><p>分别取材于卷二、卷五、卷四。选中画卷后点「经文」，可以查看相应的节选。</p>'+link('回看原文','book'))
}
function contents(){
  modal('缘起 · 初识楞严',chapters.map((title,i)=>'<button class="item" data-do="jump'+i+'" '+(currentChapter()===i?'aria-current="step"':'')+'><span>第'+numerals[i]+'幕</span>'+title+'</button>').join('')+
    '<p class="fine">选花和思考都可以跳过。用方向键 ← → 回看或继续。自动播放时也可以随时停下。</p>'+link('底本与讲解依据','sources'))
}
function ideas(){
  auto=false;
  modal('你刚才想到的是……',musings.map(([label],i)=>'<button class="item" aria-pressed="false" data-do="idea'+i+'">'+label+'</button>').join('')+
    '<p class="feedback" aria-live="polite">这些都是日常的想法。你也可以把答案留在心里。</p>'+link('听听阿难怎么说','next'))
}
function handle(cmd){
  if(cmd==='next'){auto=auto&&scene!=='scrolls';next()}
  else if(cmd==='ideas')ideas();
  else if(cmd.startsWith('idea')){
    const n=Number(cmd.at(-1));$('info').querySelectorAll('.item').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
    panel.querySelector('.feedback').textContent=musings[n][1]
  }else if(cmd.startsWith('card')){
    auto=false;showCard(Number(cmd.at(-1)))
  }else if(cmd.startsWith('jump')){
    auto=false;go(chaptersStart[Number(cmd.at(-1))])
  }else if(cmd==='near'||cmd==='far'){
    auto=false;schedule();
    document.body.classList.remove('near','far');document.body.classList.add(cmd);
    stage.querySelectorAll('.spot').forEach(b=>b.setAttribute('aria-pressed',b.dataset.do===cmd));
    $('words').textContent=cmd==='near'?'眼前坐着佛陀，身边还有听法的人。抬起头，从两根柱子之间望出去呢？':'两根柱子之间，日光落在树叶上。从林间收回目光，你看见堂里的谁？';
  }else if(cmd==='cover')go('cover');
  else if(cmd==='sources')sources();
  else if(cmd==='book')passage()
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-do]');
  if(button)handle(button.dataset.do)
});
$('book').onclick=passage;$('contents').onclick=contents;
$('brand').onclick=()=>go('cover');$('prev').onclick=back;
$('close').onclick=()=>panel.close();
panel.onclose=()=>{schedule();mix()};
panel.onclick=e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()
};
$('auto').onclick=()=>{auto=!auto;schedule()};
document.addEventListener('keydown',e=>{
  if(panel.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  if(e.key==='Tab' && document.activeElement===stage && scene==='choose' && !e.shiftKey){
    e.preventDefault();$('flowers').firstElementChild.focus();return
  }
  if(e.key==='ArrowRight'){e.preventDefault();handle('next')}
  if(e.key==='ArrowLeft'){e.preventDefault();back()}
});
document.addEventListener('visibilitychange',()=>{mix();schedule()});
go('cover');

// Independent glints on the water and drifting dust in the hall. The paintings stay still.
function light(){
  const canvas=$('dust'),ctx=canvas.getContext('2d');
  const particles=Array.from({length:174},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  let frame,w,h,last=0;
  function size(){
    const ratio=Math.min(2,window.devicePixelRatio);
    w=canvas.clientWidth;h=canvas.clientHeight;
    canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio)
  }
  function tick(now){
    frame=requestAnimationFrame(tick);
    if(now-last<42)return;
    last=now;ctx.clearRect(0,0,w,h);
    if(scene==='scrolls')return;
    const pond=currentChapter()!==2,t=now*.001;
    const pw=Math.max(w,h*1.777);
    const center=pw*.80+(w-pw)*(w<=600?.84:.5);
    particles.forEach(([x,y,z,a],i)=>{
      const intensity=Math.sin(t*(.45+1.3*a)+i*1.64)**2;
      ctx.beginPath();
      if(pond&&i<116){
        const depth=(y+.03)*.5;
        const X=(i%4?x*w:center+(x-.5)*w*.23)+Math.sin(t*.46+a*6)*10;
        const Y=h*(.45+depth)+Math.sin(t*1.3+x*7)*2;
        ctx.ellipse(X,Y,2+z*depth*29,.42+z*.62,0,0,Math.PI*2);
        ctx.fillStyle='rgba(255,237,181,'+intensity*(i%4?.33:.64)+')'
      }else{
        const X=(x*w+Math.sin(y*12+t*.34)*13+t*(a*3+2))%w;
        const Y=((y*h+t*(1+3*z))%h)*.78;
        ctx.arc(X,Y,.45+1.38*a,0,Math.PI*2);ctx.fillStyle='rgba(255,239,173,'+intensity*.77+')'
      }
      ctx.fill()
    })
  }
  function start(){
    cancelAnimationFrame(frame);size();
    if(!still.matches&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  window.addEventListener('resize',size);document.addEventListener('visibilitychange',start);
  still.addEventListener('change',start);start()
}
light();

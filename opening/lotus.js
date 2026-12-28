// Each bloom is projected from concentric rings of individually shaded petals.
function paintLotus(canvas,index,open) {
  const g=canvas.getContext("2d");
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,600,420);
  g.translate(300,301);
  let seed=4731+index;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const tau=Math.PI*2;
  function line(x,y,X,Y,col,w=1){
    g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
  }
  // Pads, stem, then the petals farthest from the viewer.
  for(let i=0;i<2;i++){
    g.save();g.translate(i?60:-63,42+i*11);g.rotate(i?-.049:.05);g.scale(1,.227);
    const grd=g.createRadialGradient(0,0,10,0,0,210);
    grd.addColorStop(0,'#3e5130');grd.addColorStop(.72,'#42755a');grd.addColorStop(1,'#759460');
    g.beginPath();g.moveTo(0,0);
    for(let j=0;j<=156;j++){
      const a=j/156*5.85+1.6+i*2, r=(i?206:181)+4*Math.cos(a*9)+3*Math.sin(a*13);
      g.lineTo(r*Math.cos(a),r*Math.sin(a))
    }
    g.closePath();g.fillStyle=grd;g.fill();g.strokeStyle='#d7c774aa';g.lineWidth=2.4;g.stroke();for(let j=0;j<25;j++){let a=j*tau/25;line(0,0,Math.cos(a)*174,Math.sin(a)*174,"#e1d58766",1.6)}g.restore()
  }
  line(0,-17,3,51,'#686630',10);
  const palette=[
    ['#fffefa','#fffce5','#efe2c0','#b49371','#ac7045'],
    ['#ff9da3','#fff1de','#ffc5c2','#eb818d','#ad3647'],
    ['#ffa58b','#ffb09c','#ec7275','#c33349','#8c2437']
  ][index];
  function petal(a,k) {
    const depth=Math.sin(a), side=Math.cos(a), length=1+rand()*.16;
    const radius=[208,154,99][k]*(.87+.21*open)*(index===2?.9:1)*length;
    const x=radius*side, y=radius*.28*depth+Math.max(depth,0)*[8,57,103][k]*(.65+.35*open)-([68,144,206][k]*(1.08-.18*open)+20*rand())*length;
    const L=Math.hypot(x,y);const w=(k===2?50:63)*(1+rand()*.24);
    g.save();g.translate(side*28,depth*14);g.rotate(Math.atan2(x,-y));
    const curve=9*side,tip=curve+5*rand();
    const path=new Path2D();path.moveTo(0,0);
    path.bezierCurveTo(-w*.68,-L*.10,-w*1.3,-L*.52,tip,-L);
    path.bezierCurveTo(w*1.18,-L*.55,w*.87,-L*.23,0,0);
    let grd=g.createLinearGradient(0,0,0,-L);
    [0,.33,.64,.84,1].forEach((s,i)=>grd.addColorStop(s,palette[4-i]));
    g.fillStyle=grd;g.fill(path);g.strokeStyle='#fff2bcbb';g.lineWidth=1.6;g.stroke(path);
    g.clip(path);
    const sheen=g.createLinearGradient(-w,0,w,0);
    sheen.addColorStop(0,'#fff8da90');sheen.addColorStop(.43,'#fff5d528');sheen.addColorStop(.53,'#6b112914');sheen.addColorStop(1,'#69213164');
    g.fillStyle=sheen;g.fill(path);
    for(let j=0;j<24;j++){
      const b=w*(rand()*2-1);
      g.beginPath();g.moveTo(0,2);g.bezierCurveTo(b*.8,-L*.18,b*1.3,-L*.51,tip,-L);
      g.strokeStyle=j%2?'#fff9dd44':'#9a344720';g.lineWidth=.8;g.stroke()
    }
    g.restore()
  }
  const rings=[10,9,7].map((n,k)=>Array.from({length:n},(_,j)=>tau*j/n+.14+k*.47).sort((a,b)=>Math.sin(a)-Math.sin(b)));
  function layer(k,front){for(let a of rings[k])if((Math.sin(a)>0)===front)petal(a,k)}
  [0,1,2].forEach(k=>layer(k,false));
  for(let j=0;j<74;j++){
    let x=rand()*115-58,y=-124-35*rand()+x*x*.008;line(0,-17,x,y,'#ffc744',3);
    g.beginPath();g.arc(x,y,2+rand()*3,0,tau);g.fillStyle='#fff79a';g.fill()
  }
  [2,1,0].forEach(k=>layer(k,true));
}

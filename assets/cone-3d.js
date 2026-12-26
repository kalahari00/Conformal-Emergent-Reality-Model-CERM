// The colored polygons are the actual section of the four six-ray cells
// at h = 1. Joining them to the origin gives a bounded 3D window in the cone.
(() => {
  'use strict'
  const el = id => document.getElementById(id)
  const root = el('cone-explorer')
  const canvas = el('cone-model')
  if (!root || !canvas || !window.PointerEvent) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // In ray order e1,...,e5,A,B,C. The determinant weights all equal one.
  // Vertices are in (u,v) coordinates, going around each cell in order.
  const pieces = [
    {color:'#9ce8d1', vertices:[[0,.5],[.5,.5],[.5,1.5],[0,1.5]],
     omit:[1,3], term:'t₂t₄', factors:'1 × 1', value:1,
     heading:'Piece 1 adds 1',
     story:'The green patch belongs to a piece that uses six of the eight rays. The two missing rays, e₂ and e₄, are highlighted below.',
     rule:'The labels for e₂ and e₄ are t₂ and t₄. Multiply them. At the midpoint, both equal 1.'},
    {color:'#ffcf83', vertices:[[1,1],[1.5,1],[1.5,1.5],[1,1.5]],
     omit:[5,7], term:'AC', factors:'3 × 4', value:12,
     heading:'Piece 2 adds 12',
     story:'The smallest patch gives the largest contribution. Its piece leaves out A and C. Their labels are sums of three and four inputs.',
     rule:'A = t₀ + t₄ + t₅ = 3 and C = t₀ + t₁ + t₃ + t₅ = 4 at the midpoint. Their product is 12.'},
    {color:'#9acfff', vertices:[[.5,.5],[1,1],[1,1.5],[.5,1.5]],
     omit:[1,7], term:'t₂C', factors:'1 × 4', value:4,
     heading:'Piece 3 adds 4',
     story:'The blue patch belongs to a piece that leaves out e₂ and C. Their labels are t₂ and the four-input sum C.',
     rule:'At the midpoint, t₂ = 1 and C = 4. Their product adds 4 to the running total.'},
    {color:'#d1bafd', vertices:[[.5,.5],[1.5,.5],[1.5,1],[1,1]],
     omit:[2,7], term:'t₃C', factors:'1 × 4', value:4,
     heading:'Piece 4 adds 4',
     story:'Across the diagonal, the purple piece leaves out e₃ and C. Compared with piece 3, one label changes from t₂ to t₃.',
     rule:'At the midpoint t₃ also equals 1, so this product adds another 4. All four pieces are now in the sum.'}
  ]
  const stepButtons = Array.from(el('cone-steps').querySelectorAll('button'))
  const rays = Array.from(el('ray-strip').children)
  const heightInput = el('slice-height')
  const topButton = el('plan-view')
  const prev = el('previous-piece')
  const next = el('next-piece')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const start = {yaw:-27, pitch:36, height:84}
  let yaw = start.yaw, pitch = start.pitch, stage = 0
  let frame = 0, animation = 0, pointer = null, hover = -1
  let targets = [], labels = []
  const rad = Math.PI / 180
  const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v))
  const wrap = degrees => ((degrees + 180) % 360 + 360) % 360 - 180
  const outline = [[0,.5],[1.5,.5],[1.5,1.5],[0,1.5]]

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function setStage(index) {
    stage = index
    const piece = pieces[index-1]
    const count = Math.min(4,index)
    const final = index === 5
    stepButtons.forEach((button,i) => button.setAttribute('aria-pressed',String(i === index)))
    prev.disabled = index === 0
    next.textContent = ['Start with piece 1 →','Add piece 2 →','Add piece 3 →','Add piece 4 →','See the sum →','Start again ↻'][index]
    el('step-info').style.setProperty('--active', piece ? piece.color : '#9ce8d1')
    el('ray-strip').hidden = !piece
    const key=el('ray-key')
    if (key) {
      key.hidden = !piece
      key.textContent = piece ? 'Two missing rays · piece ' + index : ''
    }
    rays.forEach((ray,i) => {
      const omitted = piece && piece.omit.includes(i)
      ray.classList.toggle('left-out',Boolean(omitted))
      ray.title = !piece ? '' : omitted ? 'Left out' : 'Used in this piece'
    })
    el('step-heading').textContent = piece ? piece.heading :
      final ? 'How 21 becomes 19.5' : 'Why do the colors matter?'
    el('step-story').textContent = piece ? piece.story : final
      ? 'At the midpoint each input equals 1, so the four terms give 1 + 12 + 4 + 4 = 21. The test calls for one more step.'
      : 'A ray is a direction from the tip. The original six-dimensional cone has eight defining rays. Each color represents a piece that uses six of them. The other two give us the numbers to multiply.'
    el('step-rule').textContent = piece ? piece.rule : final
      ? 'Halve the coefficients of the three square terms t₀², t₃² and t₅². This subtracts ½ three times. The result falls below the required 19.695.'
      : 'Start with piece 1 or choose the gold patch to see why the smallest region adds 12. The size of the patch has no effect on the calculation.'
    el('sum-label').textContent = !index ? 'Each color adds one term' : final ? 'Before normalization' :
      index === 4 ? 'Complete numerator' : 'Running sum · ' + index + ' of 4'
    const sum = el('running-sum')
    sum.textContent = ''
    function add(text, color) {
      const part = document.createElement('span')
      part.textContent = text
      if (color) {
        part.className = 'term'
        part.style.setProperty('--tone', color)
      }
      sum.appendChild(part)
    }
    if (index) add(count === 4 ? 'R =' : 'Sum =')
    pieces.slice(0,count || 4).forEach((p,i) => {
      if (i) add('+')
      add(!index ? String(p.value) : p.term, !piece || i === index-1 ? p.color : '')
      if (!index) sum.lastChild.classList.add('numeral')
    })
    if (!index) add('= 21')
    const before = pieces.slice(0,Math.max(0,count-1)).reduce((n,p) => n+p.value,0)
    el('unit-value').textContent = !index
      ? 'Halving three square terms gives 21 − 1.5 = 19.5, the midpoint of the graph.'
      : final ? '21 − 3 × ½ = 19.5, the midpoint in the opening graph.'
      : 'With each t = 1, ' + (before ? before + ' + ' : '') + piece.factors + ' = ' + (before + piece.value) + '.'
    hover = -1
    schedule()
  }

  // Map h(1,1,u,v,1/2,1) to an apex-centered chart. The shear puts
  // the axis through the center of the rectangle. The world z axis is up.
  // Rotate the camera in 3D, then apply the perspective divide.
  function projector(width,height) {
    const c = Math.cos(yaw*rad), s = Math.sin(yaw*rad)
    const cp = Math.cos(pitch*rad), sp = Math.sin(pitch*rad)
    function camera(uv,h) {
      const x = (uv[0]-.75)*2*h, y = (uv[1]-1)*2*h, z = 2.55*(.5-h)
      const across = c*x-s*y, away = s*x+c*y
      const depth = cp*away-sp*z
      const perspective = 10 / (10+depth)
      return [across*perspective, -(cp*z+sp*away)*perspective, depth]
    }
    const bounds = outline.map(p => camera(p,1)).concat([camera([0,0],0)])
    const xs=bounds.map(p=>p[0]), ys=bounds.map(p=>p[1])
    const xmin=Math.min(...xs), xmax=Math.max(...xs)
    const ymin=Math.min(...ys), ymax=Math.max(...ys)
    const scale=Math.min((width-38)/(xmax-xmin),(height-46)/(ymax-ymin))
    return (point,h) => {
      const q=camera(point,h)
      return [width/2+(q[0]-(xmin+xmax)/2)*scale,
              height/2+(q[1]-(ymin+ymax)/2)*scale,q[2]]
    }
  }
  function path(points) {
    ctx.beginPath()
    points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
    if (points.length>2) ctx.closePath()
  }
  function fill(points,color,alpha=1) {
    path(points)
    ctx.fillStyle=color
    ctx.globalAlpha=alpha
    ctx.fill()
    ctx.globalAlpha=1
  }
  function line(points,color,thickness=1,dash=[]) {
    path(points)
    ctx.lineWidth=thickness
    ctx.strokeStyle=color
    ctx.setLineDash(dash)
    ctx.stroke()
    ctx.setLineDash([])
  }
  function dot(point,radius,color) {
    ctx.beginPath()
    ctx.arc(point[0],point[1],radius,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
  }
  function center(points) {
    return points.reduce((a,p)=>[a[0]+p[0]/points.length,a[1]+p[1]/points.length],[0,0])
  }
  function draw() {
    frame=0
    const width=canvas.clientWidth, height=canvas.clientHeight
    if (!width || !height) return
    const dpr=Math.min(window.devicePixelRatio || 1,3)
    const w=Math.round(width*dpr), h=Math.round(height*dpr)
    if (canvas.width!==w || canvas.height!==h) {
      canvas.width=w
      canvas.height=h
    }
    ctx.setTransform(w/width,0,0,h/height,0,0)
    ctx.clearRect(0,0,width,height)
    ctx.lineJoin=ctx.lineCap='round'
    const project=projector(width,height)
    const t=Number(heightInput.value)/100
    const tip=project([0,0],0)
    const base=outline.map(p=>project(p,1))
    const cut=outline.map(p=>project(p,t))
    const active=stage>=1 && stage<=4 ? stage-1 : -1
    const overhead=pitch>85
    const raysFade=clamp((90-pitch)/14,0,1)
    targets=pieces.map(p=>p.vertices.map(v=>project(v,t)))
    labels=[]

    // The dark wireframe marks the fixed h=1 boundary, beyond the cut.
    // The window has a far frame for reference. The beam continues beyond it.
    if (!overhead) outline.forEach((p,i)=>{
      const far=project(p,1.23)
      const mid=project(p,1.02)
      const gradient=ctx.createLinearGradient(mid[0],mid[1],far[0],far[1])
      gradient.addColorStop(0,'#bfdfed')
      gradient.addColorStop(1,'#bfdfed00')
      line([base[i],far],gradient,1.55,[4,4])
    })
    fill(base,'#254a68',.19)
    for (let k=1;k<12;k++) {
      const u=1.5*k/12
      line([project([u,.5],1),project([u,1.5],1)],'#31516b',.8)
    }
    for (let k=1;k<8;k++) {
      const v=.5+k/8
      line([project([0,v],1),project([1.5,v],1)],'#31516b',.8)
    }
    line(base,'#82a6bf',1.2,[5,5])
    base.forEach((p,i)=>line([cut[i],p],'#aac3d8',1.2,[4,5]))

    // Back-to-front transparent facets let the cut remain visible.
    const faces=[]
    const sides=active<0 ? outline : pieces[active].vertices
    const shell=sides.map(v=>project(v,t))
    shell.forEach((a,i)=>{
      const b=shell[(i+1)%shell.length]
      faces.push({a,b,depth:a[2]+b[2]})
    })
    faces.sort((a,b)=>b.depth-a.depth)
    const tone=active<0?'#9edfff':pieces[active].color
    faces.forEach(({a,b},i)=>{
      const mid=center([a,b])
      const shade=ctx.createLinearGradient(tip[0],tip[1],mid[0],mid[1])
      shade.addColorStop(0,tone)
      shade.addColorStop(1,tone+'30')
      fill([tip,a,b],shade,(active < 0 ? .18 : .32)*raysFade*(.6+i*.22))
    })
    if (!overhead) {
      cut.forEach(p=>line([tip,p],active<0?'#bad6edaa':'#597994',1.35))
      if (active>=0) shell.forEach(p=>line([tip,p],tone,1.85))
    }

    // The four cells share one plane. Its projected polygons are also
    // the hit regions, so tap selection follows every camera movement.
    targets.forEach((points,i)=>{
      const color=pieces[i].color
      const shade=ctx.createLinearGradient(0,0,width,height)
      shade.addColorStop(0,'#fcfeff')
      shade.addColorStop(.46,color)
      shade.addColorStop(1,color+'ad')
      const alpha=(active<0 || active===i || hover===i) ? .98 : .39
      fill(points,shade,alpha)
      line(points,'#08192b',2)
    })
    line(cut,'#d4f2ff',1.2)
    if (active>=0) line(targets[active], '#ffffff',2.7)
    if (hover>=0 && hover!==active) line(targets[hover],pieces[hover].color,2.5)
    if (!overhead) {
      // Draw just the near edge of the translucent shell over the cut.
      const front=shell.reduce((a,b)=>a[2]<b[2]?a:b)
      if (tip[2]<front[2]+1.5) line([tip,front],'#ffffff99',1.4)
      dot(tip,9,'#fff5c133')
      dot(tip,4.6,'#fff4cf')
    }
    if (Math.abs(pitch)<60 && t>.52) {
      ctx.fillStyle='#d6ebf6'
      ctx.font='500 13px system-ui, sans-serif'
      ctx.textAlign='left'
      ctx.textBaseline='middle'
      ctx.fillText('Tip',tip[0]+13,tip[1])
    }
    if (t>.45) cut.forEach(p=>dot(p,2.7,'white'))
    // Point to the actual cross-section without covering the selectable areas.
    if (pitch>17 && pitch<60 && t>.5) {
      const edge=cut.reduce((a,b)=>a[0]>b[0]?a:b)
      if (width-edge[0]>73 && edge[1]>34) {
        const x=edge[0]+20,y=edge[1]-18
        line([edge,[x,y]],'#c3e2ee',1.2)
        ctx.fillStyle='#e6f7ff'
        ctx.textAlign='left'
        ctx.textBaseline='middle'
        ctx.font='500 13px system-ui, sans-serif'
        ctx.fillText('Slice',x+5,y)
      }
    }
    const mids=targets.map(center)
    const sep=Math.min(...mids.flatMap((a,i)=>mids.slice(i+1).map(b=>Math.hypot(a[0]-b[0],a[1]-b[1]))))
    const r=Math.min(width<360?12:15,sep*.41)
    mids.forEach((p,i)=>{
      if (r<8 && i!==active) return
      const size=Math.max(r,10)
      labels.push({p,i,size})
      if (i===active) dot(p,size+3,'#ffffff')
      dot(p,size, '#0b2036')
      ctx.textBaseline='middle'
      ctx.textAlign='center'
      ctx.font='bold '+Math.round(size*1.12)+'px system-ui, sans-serif'
      ctx.fillStyle=pieces[i].color
      ctx.fillText(String(i+1),p[0],p[1]+.25)
    })
    topButton.setAttribute('aria-pressed',String(pitch===90 && yaw===0))
  }
  function pointAt(event) {
    const rect=canvas.getBoundingClientRect()
    return [event.clientX-rect.left,event.clientY-rect.top]
  }
  function hit(x,y) {
    const badge=labels.find(item=>Math.hypot(item.p[0]-x,item.p[1]-y)<=item.size+2)
    if (badge) return badge.i
    // Convex polygon test in CSS pixels, valid for either winding.
    return targets.findIndex(points=>{
      const cross=points.map((a,i)=>{
        const b=points[(i+1)%points.length]
        return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])
      })
      return cross.every(n=>n>=0) || cross.every(n=>n<=0)
    })
  }
  function stopMotion() {
    cancelAnimationFrame(animation)
    animation=0
  }
  function view(azimuth,altitude) {
    stopMotion()
    const a=yaw, b=pitch, turn=wrap(azimuth-a)
    const startTime=performance.now()
    function change(time) {
      const progress=reducedMotion.matches ? 1 : clamp((time-startTime)/320,0,1)
      const fraction=progress*progress*(3-2*progress)
      yaw=progress===1 ? wrap(azimuth) : a+fraction*turn
      pitch=progress===1 ? altitude : b+fraction*(altitude-b)
      schedule()
      animation=progress===1 ? 0 : requestAnimationFrame(change)
    }
    change(startTime)
  }
  function changeHeight() {
    el('slice-percent').textContent=heightInput.value+'%'
    heightInput.setAttribute('aria-valuetext',heightInput.value+' percent of the distance to the frame')
    schedule()
  }
  function reset() {
    heightInput.value=start.height
    changeHeight()
    view(start.yaw,start.pitch)
  }
  canvas.addEventListener('pointerdown',e=>{
    if (pointer || e.button!==0 || !e.isPrimary) return
    stopMotion()
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor='grabbing'
    hover=-1
    schedule()
  })
  canvas.addEventListener('pointermove',e=>{
    if (!pointer) {
      if (e.pointerType!=='mouse') return
      const i=hit(...pointAt(e))
      if (i!==hover) {
        hover=i
        canvas.style.cursor=i<0?'grab':'pointer'
        schedule()
      }
      return
    }
    if (e.pointerId!==pointer.id) return
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
    if (!pointer.moved && Math.hypot(dx,dy)<5) return
    pointer.moved=true
    yaw=wrap(pointer.yaw+dx*245/canvas.clientWidth)
    pitch=clamp(pointer.pitch+dy*155/canvas.clientHeight,-78,90)
    schedule()
  })
  function release(e) {
    if (!pointer || e.pointerId!==pointer.id) return
    const tap=e.type==='pointerup' && !pointer.moved
    pointer=null
    canvas.style.cursor='grab'
    if (tap) {
      const i=hit(...pointAt(e))
      if (i>=0) setStage(i+1)
    }
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,release)
  canvas.addEventListener('pointerleave',()=>{
    if (!pointer) {
      hover=-1
      canvas.style.cursor='grab'
      schedule()
    }
  })
  canvas.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const key=event.key
    if (/^[0-5]$/.test(key)) setStage(Number(key))
    else if (key==='Home') reset()
    else if (['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(key)) {
      stopMotion()
      const delta=event.shiftKey?3:12
      yaw=wrap(yaw+(key==='ArrowRight'?delta:key==='ArrowLeft'?-delta:0))
      pitch=clamp(pitch+(key==='ArrowUp'?delta:key==='ArrowDown'?-delta:0),-78,90)
      schedule()
    } else return
    event.preventDefault()
  })
  el('turn-left').addEventListener('click',()=>view(yaw-35,pitch))
  el('turn-right').addEventListener('click',()=>view(yaw+35,pitch))
  topButton.addEventListener('click',()=>{
    if (pitch===90 && yaw===0) view(start.yaw,start.pitch)
    else view(0,90)
  })
  el('home-view').addEventListener('click',reset)
  heightInput.addEventListener('input',changeHeight)
  stepButtons.forEach((button,i)=>{
    if (pieces[i-1]) button.style.setProperty('--tone',pieces[i-1].color)
    button.addEventListener('click',()=>setStage(i))
  })
  prev.addEventListener('click',()=>setStage(Math.max(0,stage-1)))
  next.addEventListener('click',()=>setStage((stage+1)%6))

  // Keep the original flat example fully usable if the viewer cannot load.
  window.addEventListener('resize',schedule)
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(canvas)
  setStage(0)
  changeHeight()
  el('slice').classList.add('has-model')
  el('flat-guide').open=false
  root.hidden=false
  schedule()
})()

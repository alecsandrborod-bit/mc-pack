// Cottage Witch • Wisp 3.3 | kubejs/client_scripts/wisp_lodestone.js
// Совместим с сервером 3.2. Состояние и цвет задаёт сервер.
;(function () {
  var DEBUG = false
  var RENDER = 'auto'  // auto | sheet | native | server
  var clock = 0, until = 0, value = 0, current = null, live = true
  var AFK = 300, path = '', failed = {}, irisStatus = 'unknown'
  var root = 'team.lodestar.lodestone.', lib = root+'systems.particle.'
  var B, Registry, G, C, Spin, Blend, Iris, types, baseType
  var Opt, Particle, Sheets, Id, sheet, soft, glint, engine, rod
  var enqueue, createRod, lifeKey, colorKey, scaleKey
  var wisp = 'wisp', star = 'star', sparkle = 'sparkle', twinkle = 'twinkle'

  try { Iris = Java.loadClass('net.irisshaders.iris.api.v0.IrisApi') }
  catch (ignored) { Iris = null }

  function shaders() {
    if (Iris) {
      try {
        var a = String(Iris.getInstance().isShaderPackInUse())
        if (a === 'true' || a === 'false') return a
      } catch (ignored) {}
    }
    // Даже если API недоступен, выбираем стандартный проход Minecraft.
    return 'unknown'
  }

  function field(obj,name,srg) {
    try { var v = obj[name]; if (v != null) return v } catch (ignored) {}
    var raw = obj[srg]
    if (raw == null) throw 'Нет поля '+name+' / '+srg
    return raw
  }

  // Выбираем имя до вызова. Повторный вызов после ошибки мог бы удвоить частицы.
  function method(obj,name,srg) {
    try { if (obj[name] != null) return name } catch (ignored) {}
    if (obj[srg] == null) throw 'Нет метода '+name+' / '+srg
    return srg
  }

  function sprite(id) {
    var ss = Sheets.getSpriteSet(new Id('minecraft',id))
    if (!ss) throw 'Нет набора спрайтов minecraft:'+id
    // Проверяем первый кадр до передачи в очередь рендера.
    var first = ss[method(ss,'get','m_5819_')](0,1)
    if (!first) throw 'Пустой набор minecraft:'+id
    return ss
  }

  function prepare(kind) {
    if (kind !== 'additive') engine = field(Client,'particleEngine','f_91061_')
    if (kind === 'native') {
      rod = field(Java.loadClass('net.minecraft.core.particles.ParticleTypes'),'END_ROD','f_123810_')
      createRod = method(engine,'createParticle','m_107370_')
      lifeKey = null
      return
    }
    Registry = Java.loadClass(root+'registry.common.particle.LodestoneParticleRegistry')
    G = Java.loadClass(lib+'data.GenericParticleData')
    C = Java.loadClass(lib+'data.ColorParticleData')
    Spin = Java.loadClass(lib+'data.SpinParticleData')
    baseType = Registry.WISP_PARTICLE.get()
    if (!baseType) throw 'Нет WISP_PARTICLE'
    if (kind === 'sheet') {
      Opt = Java.loadClass(lib+'world.WorldParticleOptions')
      Particle = Java.loadClass(lib+'world.GenericParticle')
      Sheets = Java.loadClass(root+'registry.common.particle.LodestoneScreenParticleRegistry')
      Id = Java.loadClass('net.minecraft.resources.ResourceLocation')
      var P = Java.loadClass('net.minecraft.client.particle.ParticleRenderType')
      sheet = field(P,'PARTICLE_SHEET_TRANSLUCENT','f_107431_')
      // Только спрайты из локального атласа. Вспышку фейерверка не создаём.
      soft = sprite('flash')
      glint = sprite('electric_spark')
      enqueue = method(engine,'add','m_107344_')
      return
    }
    B = Java.loadClass(lib+'WorldParticleBuilder')
    Blend = Java.loadClass(lib+'world.LodestoneWorldParticleRenderType')
    types = {wisp:baseType, sparkle:Registry.SPARKLE_PARTICLE.get(),
      twinkle:Registry.TWINKLE_PARTICLE.get(), star:Registry.STAR_PARTICLE.get()}
  }

  function release(p,reason) {
    if (!live) return
    live = false
    current = null
    until = value = 0
    path = 'server'
    if (DEBUG) console.info('[wisp-client] path=server particles=0 reason='+reason)
    try { p.sendData('cw_wisp_vanilla_3',{v:3}) }
    catch (err) { console.error('[wisp-client] Ждём истечения аренды на сервере. '+err) }
  }

  function disable(kind,err) {
    if (!failed[kind]) console.error('[wisp-client] path='+kind+' отключён до переподключения. '+err)
    failed[kind] = true
    path = ''
  }

  function choose(p) {
    var sh = shaders()
    var prefer = RENDER === 'auto' && sh === 'false'
    var modes = RENDER === 'server' ? [] : RENDER === 'native' ? ['native'] :
      (prefer ? ['additive','sheet','native'] : ['sheet','native'])
    for (var i = 0; i < modes.length; i++) {
      var kind = modes[i]
      if (failed[kind]) continue
      try {
        if (kind !== path) prepare(kind)
        if (DEBUG && (kind !== path || irisStatus !== sh))
          console.info('[wisp-client] shaders='+sh+' path='+kind+' setting='+RENDER)
        path = kind
        irisStatus = sh
        return
      } catch (err) { disable(kind,err) }
    }
    release(p,RENDER === 'server' ? 'forced' : 'no-local-path')
  }

  NetworkEvents.dataReceived('cw_wisp_state_3',function (e) {
    if (!live || !until) return
    try {
      var v = Number(e.data.getInt('value'))
      if (!(v >= 0 && v <= 9 && v === Math.floor(v))) return
      if (DEBUG && v !== value) console.info('[wisp-client] sync='+v+' path='+path)
      if (!v || !value) current = null
      value = v
      until = clock+105
    } catch (err) {
      console.error('[wisp-client] state: '+err)
      until = -1
    }
  })

  ClientEvents.loggedOut(function () {
    current = engine = soft = glint = null
    value = clock = until = 0
    live = true
    path = ''
    failed = {}
    irisStatus = 'unknown'
  })

  var PI = 3.141592653589793, TAU = 2 * PI, RAD = PI / 180
  // Порядок соответствует старому wisp_color.
  var colors = [
    ['золотой', '#FFC84D', [255, 159, 41]],
    ['лунный', '#DDE6FF', [149, 173, 255]],
    ['небесный', '#73CCFF', [51, 160, 255]],
    ['бирюзовый', '#4DFFD9', [31, 222, 193]],
    ['изумрудный', '#80FF66', [66, 211, 91]],
    ['розовый', '#FF8CCC', [255, 95, 180]],
    ['аметистовый', '#BF80FF', [162, 83, 255]],
    ['рубиновый', '#FF594D', [241, 48, 54]],
    ['радужный', '#FF9CF0', null]
  ]
  var shows = ['heart','smile','star','pop','spiral','eight','flower','firefly','ring','sleepy']

  function rand(n) { return Math.floor(Math.random() * n) }
  function sign(x) { return x < 0 ? -1 : 1 }
  function wrap(a) { return a - TAU * Math.floor((a + PI) / TAU) }
  function add(a,b,k) { return [a[0]+k*b[0], a[1]+k*b[1], a[2]+k*b[2]] }
  function dot(a,b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2] }
  // Все смещения от глаз в мировых осях. Перспектива нужна только для визитов и АФК.
  function view(f,d,x,y) {
    var z = d*f.cp + y*f.sp, k = f.scale
    return [(-f.sy*z-f.cy*x)*k, (y*f.cp-d*f.sp)*k, (f.cy*z-f.sy*x)*k]
  }

  // Все цвета для Lodestone лежат в диапазоне 0..1.
  function palette(s) {
    var v = colors[s.c][2], a = s.t*0.026+s.phase
    if (!v) v = [157+98*Math.cos(a),157+98*Math.cos(a-TAU/3),157+98*Math.cos(a+TAU/3)]
    function rgb(weight,base) {
      var r = v[0]/255, g = v[1]/255, b = v[2]/255
      return [base+r*r*weight,base+g*g*weight,base+b*b*weight]
    }
    var hue = rgb(1,0), hot = rgb(0.45,0.55), pale = rgb(0.15,0.85)
    function shade(x,y) { return path === 'native' ? x : C.create(x[0],x[1],x[2],y[0],y[1],y[2]).build() }
    return {body:shade(hot,hue),glow:shade(hue,hue),light:shade(pale,hot),ink:shade(hue,hot)}
  }

  var still = [0,0,0]
  function fx(f,q,type,col,size,end,alpha,life,motion,spin) {
    if (f.count >= 24 || dot(q,q) < 0.09) return
    var v = motion || still, p = add(f.eye,q,1)
    if (path === 'native') {
      // У end_rod нет мягкой альфы. Большое пятно заменять крупным крестом не нужно.
      if (alpha < 0.2) return
      var spark = engine[createRod](rod,p[0],p[1],p[2],v[0],v[1],v[2])
      if (!spark) throw 'END_ROD не создан'
      f.count++ // createParticle уже добавил искру в очередь
      if (!lifeKey) {
        lifeKey = method(spark,'setLifetime','m_107257_')
        colorKey = method(spark,'setColor','m_107253_')
        scaleKey = method(spark,'scale','m_6569_')
      }
      spark[lifeKey](life)
      spark[colorKey](col[0],col[1],col[2])
      spark[scaleKey](Math.max(0.12,Math.min(1.05,size*7.4)))
      return
    }
    if (path === 'sheet') {
      var o = new Opt(baseType)
      o.renderType = sheet
      o.noClip = true
      o.colorData = col
      o.scaleData = G.create(size,end).build()
      o.transparencyData = G.create(alpha,0).build()
      o.lifetime = life
      if (spin) o.spinData = Spin.create(spin).build()
      var frames = type === wisp ? soft : glint
      var part = new Particle(f.level,o,frames,p[0],p[1],p[2],v[0],v[1],v[2])
      engine[enqueue](part)
    } else {
      var b = B.create(types[type]).setRenderType(Blend.ADDITIVE).setColorData(col)
        .setScaleData(G.create(size,end).build())
        .setTransparencyData(G.create(alpha,0).build())
        .setLifetime(life).enableNoClip().setMotion(v[0],v[1],v[2])
      if (spin) b.setSpinData(Spin.create(spin).build())
      b.spawn(f.level,p[0],p[1],p[2])
    }
    f.count++
  }

  function burst(f,q) {
    fx(f,q,wisp,f.c.glow,0.09,0.44,0.68,7)
    fx(f,q,star,f.c.light,0.21,0.04,0.95,7,null,0.14)
    for (var i = 0; i < 12; i++) {
      var a = TAU*i/12, r = 0.015+Math.random()*0.026
      var v = view(f,0.005*Math.cos(3*a),r*Math.cos(a),r*Math.sin(a))
      fx(f,q,i%3 ? wisp : sparkle,i%2 ? f.c.glow : f.c.body,0.038,0.005,0.94,10+rand(5),v,0.13)
    }
  }

  function schedule(s) {
    s.wait = 305 + rand(101)
    s.len = Math.round(s.wait*3/17)+6  // включая подлёт из-за плеча
    s.visit = 0
  }

  function reset(s,yaw) {
    s.dir = rand(2)*2-1
    s.a = yaw + s.dir*2.12
    s.speed = 0
    s.trick = ''
    s.rest = 50 + rand(90)
    s.q = s.prev = null
    s.idle = 0
    s.anim = ''
    s.anchor = null
    schedule(s)
  }

  // Угол орбиты хранится в мире. На границе обзора огонёк разворачивается.
  function roam(s,f) {
    var t = s.t, a = t*0.048+s.phase, b = t*0.083-s.phase
    if (s.visit > 0 || --s.wait <= 0) {
      // 3.1: напоминание закреплено в мире у верхнего края кадра, а не на камере:
      // если повернуться к огоньку, он не уезжает вместе со взглядом.
      if (!s.visit) {
        s.side = sign(Math.sin(s.a-f.yaw))
        s.visit = s.len
        s.trick = ''
        s.va = f.yaw + s.side*0.62
      }
      f.peek = true
      s.a = s.va + 0.05*Math.cos(b)
      s.dir = s.side
      s.speed = 0
      if (--s.visit === 0) { schedule(s); s.seen = 0; s.out = 0 }
      var pr = 1.45+0.08*Math.sin(a)
      return [-Math.sin(s.a)*pr,0.45+0.07*Math.sin(t*0.22)+f.lift,Math.cos(s.a)*pr]
    }
    if (!s.trick && --s.rest <= 0) {
      s.trick = ['loop','dart','perch','bounce','twirl'][rand(5)]
      s.n = 0
      s.duration = s.trick === 'perch' ? 85 : 38 + rand(19)
      s.rest = 90 + rand(130)
      if (rand(3) === 0) s.dir *= -1
    }
    var r = 1.12+0.15*Math.sin(b), y = 0.09+0.23*Math.sin(a)+0.07*Math.cos(2*b)
    var speed = 0.037+0.014*Math.sin(a*0.73)
    if (s.trick) {
      var u = ++s.n/s.duration, w = Math.sin(PI*u), h = TAU*u
      if (s.trick === 'loop') { r += 0.31*Math.sin(h); y += 0.36*(1-Math.cos(h)) }
      if (s.trick === 'dart') speed *= 1+3*w
      if (s.trick === 'perch') { r += (0.62-r)*w; y += (-0.10-y)*w; speed *= 1-w }
      if (s.trick === 'bounce') y += 0.48*w*Math.abs(Math.sin(1.5*h))
      if (s.trick === 'twirl') { r += 0.26*w*Math.cos(2*h); y += 0.26*w*Math.sin(2*h) }
      if (s.n >= s.duration) s.trick = ''
    }
    // 3.1: орбита живёт в мире. Если игрок сам повернулся к огоньку, тот
    // задерживается (~5 с), даёт себя разглядеть и потом мягко уходит вбок.
    // Сам по себе в центр кадра не залетает: у края обзора плавно разворачивается.
    var rel = wrap(s.a-f.yaw), ar = Math.abs(rel)
    if (ar < 0.75) {
      if ((s.out || 0) > 20) s.seen = 0
      s.out = 0
      if (ar < 0.45 && (s.seen || 0) < 110) { s.seen = (s.seen || 0)+1; speed *= 0.08; s.speed *= 0.85 }
      else { s.dir = sign(rel); if (s.seen >= 110) speed *= 1.4 }
    } else {
      s.out = (s.out || 0)+1
      if (s.out > 20 && ar < 1.25 && s.dir === -sign(rel)) s.dir = sign(rel)
    }
    s.speed += (s.dir*speed-s.speed)*0.08
    s.a = wrap(s.a+s.speed)
    return [-Math.sin(s.a)*r,y+f.lift,Math.cos(s.a)*r]
  }

  // 30 точек, обновление за пять тиков. Улыбка подмигивает.
  function point(name,i,k) {
    var a = TAU*i/30, v = Math.sin(a)
    if (name === 'heart') return [0.36*v*v*v,0.05+0.022*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]
    if (name === 'smile') {
      if (i < 18) return [0.37*Math.cos(TAU*i/18),0.37*Math.sin(TAU*i/18)]
      if (i < 20) return [-0.14,0.08+0.06*(i-18)]
      if (i < 22) return k > 55 && k < 70 ? [0.11+0.06*(i-20),0.1] : [0.14,0.08+0.06*(i-20)]
      a = PI*(i-22)/7
      return [-0.19*Math.cos(a),-0.06-0.13*Math.sin(a)]
    }
    function tip(j) {
      var r = j%2 ? 0.18 : 0.41
      return [r*Math.sin(j*PI/5),r*Math.cos(j*PI/5)]
    }
    var j = Math.floor(i/3), p = tip(j), q = tip(j+1), m = (i%3)/3
    return [p[0]+(q[0]-p[0])*m,p[1]+(q[1]-p[1])*m]
  }

  function nextShow(s) {
    if (!s.deck.length) s.deck = shows.slice()
    var i = rand(s.deck.length)
    if (s.deck[i] === s.last && s.deck.length > 1) i = (i+1)%s.deck.length
    s.anim = s.last = s.deck.splice(i,1)[0]
    s.k = 0
    s.side = rand(2)*2-1
  }

  function play(s,f) {
    if (!s.anim && s.gap-- <= 0) nextShow(s)
    var n = s.anim, t = s.t
    if (!n) {
      if (s.idle < AFK+10) return view(f,0.26,s.side*1.34,0.38)
      return view(f,1.68+0.12*Math.cos(t*0.09),0.35*Math.sin(t*0.07),0.11*Math.cos(t*0.13))
    }
    var k = s.k++, a = TAU*k/100, x = s.side, r, i, p, b
    if (n === 'heart' || n === 'smile' || n === 'star') {
      var size = n === 'heart' ? 1+0.06*Math.sin(k*0.34) : 1
      if (k >= 14 && k < 90) {
        for (i = k%6; i < 30; i += 6) {
          p = point(n,i,k)
          fx(f,view(f,1.8,size*p[0],0.06+size*p[1]),wisp,f.c.ink,0.034*f.scale,0.017*f.scale,1,9)
          if (n !== 'smile' || i < 18 || (i >= 22 && i < 29)) {
            var other = point(n,n==='smile' && i===17 ? 0 : (i+1)%30,k)
            fx(f,view(f,1.8,size*(p[0]+other[0])/2,0.06+size*(p[1]+other[1])/2),wisp,f.c.glow,0.03*f.scale,0.018*f.scale,0.95,9)
          }
          if (n === 'star' && i%6===0) fx(f,view(f,1.8,p[0],0.06+p[1]),sparkle,f.c.light,0.056*f.scale,0.01,1,9,null,0.12)
        }
      }
      if (n === 'smile') return view(f,1.8,0.47*Math.cos(a),0.06+0.47*Math.sin(a))
      i = Math.floor(k*0.3)
      p = point(n,i,k)
      var next = point(n,(i+1)%30,k), m = k*0.3-i
      return view(f,1.8,(p[0]+(next[0]-p[0])*m)*size,0.06+(p[1]+(next[1]-p[1])*m)*size)
    }
    if (n === 'pop') {
      var j = Math.floor(k/25), u = k%25
      if (u === 19) burst(f,s.q)
      if (u >= 19) { s.prev = null; return null }
      p = view(f,1.71,x*(j%2 ? -1 : 1)*(0.47+0.08*Math.sin(k*0.3)),[0.24,-0.18,-0.26,0.30][j]+0.04*Math.sin(k*0.42))
      if (u === 0 && j > 0) { s.q = null; burst(f,p) }
      f.pulse = 0.38+0.62*Math.min(1,(u+1)/5,(19-u)/5)
      return p
    }
    if (n === 'sleepy') {
      var z = k%32
      if (z < 23) {
        var path = [[-1,1],[0,1],[1,1],[0.33,0.33],[-0.33,-0.33],[-1,-1],[0,-1],[1,-1]]
        for (i = z%3; i < path.length; i += 3) {
          r = 0.063+k*0.0005
          fx(f,view(f,1.75,0.23*x+z*0.009+path[i][0]*r,0.06+z*0.015+path[i][1]*r),wisp,f.c.body,0.029*f.scale,0.008,1,7,[0,0.01,0])
        }
      }
      return view(f,1.75,0.23*x+0.05*Math.cos(a),-0.19+0.055*Math.sin(2*a))
    }
    if (n === 'firefly') {
      if (k%20 === 0) s.fly = view(f,1.53+0.4*Math.random(),x*(k%40 ? -1 : 1)*(0.25+0.42*Math.random()),0.62*Math.random()-0.31)
      return s.fly
    }
    if (n === 'ring') {
      r = 0.08+0.014*(k%33)
      for (i = 0; i < 5; i++) {
        b = TAU*i/5+0.31*k
        fx(f,view(f,1.74,r*Math.cos(b),r*Math.sin(b)),i===0 ? sparkle : wisp,f.c.ink,0.039*f.scale,0.006,0.96,10)
      }
      return view(f,1.74,0,0.04*Math.sin(4*a))
    }
    if (n === 'eight') return view(f,1.76+0.14*Math.cos(2*a),x*0.61*Math.sin(2*a),0.23*Math.sin(4*a))
    r = n === 'flower' ? 0.47*Math.sin(2*a) : 0.50*Math.sin(a/2)
    b = n === 'flower' ? a : 3*a
    return view(f,1.76-0.18*Math.sin(a),x*r*Math.cos(b),r*Math.sin(b))
  }

  function draw(s,f,target) {
    if (!target) return
    // 3.1: огонёк живёт в мировых координатах и догоняет цель пружиной,
    // поэтому не прилипает к камере, отстаёт на бегу и плавно реагирует на присед.
    var tw = add(f.eye,target,1)
    if (!s.q || !s.w) { s.w = tw; s.v = [0,0,0] }
    else s.w = add(s.w,f.step,0.6)  // часть шага игрока сразу: на коне и элитрах не отстаёт
    var gap = add(tw,s.w,-1)
    if (dot(gap,gap) > 36) { s.w = tw; s.v = [0,0,0]; s.prev = null; gap = [0,0,0] }
    var tight = f.afk || f.peek
    s.v = add(add([0,0,0],s.v,tight ? 0.6 : 0.8),gap,tight ? 0.16 : 0.07)
    var vel = Math.sqrt(dot(s.v,s.v))
    if (vel > 0.85) s.v = add([0,0,0],s.v,0.85/vel)
    s.w = add(s.w,s.v,1)
    s.q = add(s.w,f.eye,-1)
    var q = s.q, c = f.c, a = s.t*0.19+s.phase
    var size = (1+0.06*Math.sin(a)+0.035*Math.sin(2.7*a))*f.pulse
    if (!f.afk && !f.peek) size *= 0.8
    if (f.peek || f.afk) size *= f.scale
    var pos = add(f.eye,q,1), back = s.prev ? add(s.prev,pos,-1) : still
    var dist = Math.sqrt(dot(back,back))
    if (dist > 0.79) { back = still; dist = 0 }
    var v = add(still,back,-0.74)
    // Белая сердцевина, цветное пламя и мягкое свечение.
    var before = f.count
    if (path === 'sheet') {
      // Альфа-смешивание. Сначала ореол, белое ядро чуть ближе к глазам.
      // Если при вспышке осталось мало мест, приоритет у ядра.
      if (dot(q,q) < 0.09) { s.prev = null; return }
      if (f.count < 21) fx(f,add(q,q,0.012),wisp,c.glow,0.216*size,0.25*size,0.25,3,v)
      if (f.count < 23) fx(f,add(q,q,0.007),wisp,c.glow,0.105*size,0.066*size,0.86,2,v)
      if (f.count < 23) fx(f,add(q,q,0.003),twinkle,c.body,0.092*size,0.038*size,0.47,2,v,0.13)
      fx(f,q,wisp,c.light,0.049*size,0.023*size,1,2,v)
      if (f.count === before) { s.prev = null; return }
    } else {
      fx(f,q,wisp,c.light,0.042*size,0.019*size,0.89,2,v)
      if (f.count === before) { s.prev = null; return }
      fx(f,q,wisp,c.glow,0.098*size,0.055*size,0.66,2,v)
      fx(f,q,wisp,c.glow,0.193*size,0.22*size,0.132,3,v)
      fx(f,q,twinkle,c.body,0.106*size,0.042*size,0.41,2,v,0.13)
    }

    // Выгорающий след. На остановке оставляем только короткий язычок.
    var steps = dist < 0.009 ? 0 : Math.min(5,1+Math.floor(dist/0.054))
    for (var i = 0; i < steps; i++) {
      var u = (i+0.5)/steps
      fx(f,add(q,back,u),wisp,c.glow,(0.066-0.021*u)*size,0.005,0.47,6,[0,0.004,0])
    }
    s.prev = pos
    // Две искры разного размера огибают ядро по наклонным орбитам.
    var angle = s.t*0.23+s.phase
    for (var j = 0; j < 2; j++) {
      var h = angle+j*PI, wide = j ? 0.118 : 0.149
      var dx = wide*Math.cos(h), dy = 0.076*Math.sin(h*2)+0.049*Math.cos(h)
      var off = view(f,0.065*Math.sin(h),dx,dy)
      var sat = add(q,off,f.pulse)
      fx(f,sat,j ? wisp : sparkle,j ? c.body : c.light,(j ? 0.021 : 0.038)*size,0.005,0.9,3,v,0.12)
    }
    if (s.t%4===0) {
      var lift = view(f,0.003,0.008*Math.sin(a*3),0.016)
      fx(f,add(q,view(f,0,0.04*Math.cos(a),0.05),1),sparkle,c.body,0.032*size,0.003,0.92,13,lift,0.19)
    }
  }

  function tick(p) {
    if (!current) current = {t:0,phase:Math.random()*TAU,deck:[],last:'',dim:null,wake:true}
    var s = current
    if (s.c !== value-1) { s.c = value-1; s.wake = true }
    var pos = [Number(p.x),Number(p.y),Number(p.z)], dim = String(p.level.dimension)
    var yaw = wrap(Number(p.yaw)*RAD), pitch = Number(p.pitch)*RAD
    if (!(dot(pos,pos) >= 0 && Math.abs(yaw)+Math.abs(pitch)<10 && dim.indexOf(':')>0)) throw 'Позиция или камера недоступны'
    s.t++
    var step = s.pos ? add(pos,s.pos,-1) : still
    if (s.dim !== dim || dot(step,step) > 9) reset(s,yaw)
    s.dim = dim
    s.pos = pos
    var eye = 1.62
    if (!s.noEye) {
      try {
        var actual = Number(p.eyeHeight)
        if (actual >= 0.15 && actual <= 5) eye = actual
        else s.noEye = true
      } catch (ignored) { s.noEye = true }
    }
    if (s.noEye && !s.noSneak) {
      try { if (p.shiftKeyDown === true) eye = 1.27 } catch (ignored) { s.noSneak = true }
    }
    if (s.eye !== eye) s.wake = true
    s.eye = eye
    // Плавная высота глаз: при приседании огонёк не дёргается вниз.
    s.eyeS = s.eyeS == null ? eye : s.eyeS+(eye-s.eyeS)*0.08

    // Дополнительный сигнал активности, если Rhino видит эти свойства.
    if (s.idle > 0 && !s.noHands) {
      try {
        if (p.swinging === true || p.usingItem === true) s.wake = true
      } catch (ignored) { s.noHands = true }
    }
    // Сравнение с началом покоя замечает и очень медленный поворот.
    var delta = s.anchor ? add(pos,s.anchor,-1) : [0,0,0]
    if (!s.anchor || s.wake || dot(delta,delta) > 0.0004 ||
        Math.abs(wrap(yaw-s.yaw))+Math.abs(pitch-s.pitch) > 0.35*RAD) {
      if (s.idle >= AFK) {
        s.a = yaw+s.side*1.65
        s.dir = s.side
        s.anim = ''
        s.prev = null
        schedule(s)
      }
      s.wake = false
      s.anchor = pos
      s.yaw = yaw
      s.pitch = pitch
      s.idle = 0
    } else s.idle++
    if (s.idle === AFK) {
      s.trick = s.anim = ''
      s.visit = 0
      s.side = sign(Math.sin(s.a-yaw))
      s.gap = 30
    }
    var cp = Math.cos(pitch), sp = Math.sin(pitch)
    var f = {
      level:p.level, c:palette(s), count:0,
      eye:[pos[0],pos[1]+s.eyeS,pos[2]], lift:1.62-s.eyeS, yaw:yaw, cy:Math.cos(yaw), sy:Math.sin(yaw),
      cp:cp, sp:sp, scale:Math.max(0.45,Math.min(1,(s.eyeS-0.12)/Math.max(0.1,2.04*sp+0.56*cp))),
      afk:s.idle >= AFK, peek:false, pulse:1, step:dot(step,step) > 9 ? [0,0,0] : step
    }
    var target = f.afk ? play(s,f) : roam(s,f)
    draw(s,f,target)
    if (DEBUG && (s.t%100 === 0 || s.t===1 || s.lastPath !== path || (s.anim && s.k===1))) {
      var mode = f.afk ? 'afk/'+(s.anim || 'hover') : (f.peek ? 'peek' : 'roam/'+(s.trick || 'orbit'))
      console.info('[wisp-client] path='+path+' shaders='+irisStatus+' tick='+s.t+
        ' idle='+s.idle+' mode='+mode+' c='+s.c+' particles='+f.count)
      s.lastPath = path
    }

    if (s.anim && s.k>=100) { s.anim = ''; s.gap = 26+rand(29) }
  }

  ClientEvents.tick(function (e) {
    if (!live) return
    var p
    try {
      p = e.player
      if (!p) return
      clock++
      // Сервер долго не отвечал (лаг, загрузка мира): не рисуем, но и не сдаёмся до перезахода.
      // Готовность продолжает уходить раз в 60 тиков, ответ сервера снова включит отрисовку.
      if (until && clock >= until) {
        current = null
        value = until = 0
        if (DEBUG) console.info('[wisp-client] path='+path+' state-timeout, ждём ответ сервера')
      }
      if (!path || clock%20 === 1) choose(p)
      if (!live) return
      // Без ответа на ready перестаём продлевать аренду, даже если sendData не бросал ошибку.
      if (!until) until = clock+105
      if (clock%60 === 1) p.sendData('cw_wisp_ready_3',{v:3})
      if (!value) {
        if (DEBUG && clock%100 === 0) console.info('[wisp-client] path='+path+' inactive particles=0')
        return
      }
    } catch (err) {
      console.error('[wisp-client] sync: '+err)
      release(p,'sync-error')
      return
    }
    try { tick(p) } catch (err) {
      // Не рисуем второй комплект в том же тике, даже при частичном успехе.
      disable(path,err)
      if (failed.native) release(p,'native-error')
    }
  })
})()

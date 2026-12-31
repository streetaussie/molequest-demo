// The opening screen and its molecular illustration.
(() => {
  const modes = [
    { id: "classic", name: "Classic", description: "Build molecules and race for points." },
    { id: "stages", name: "Stage Challenge", description: "Complete five levels with element objectives." },
    { id: "discovery", name: "Discovery Missions", description: "Match missions and discover new species for bonuses." }
  ];
  const rules = [
    "Choose players and a game mode.",
    "Deal up to 5 physical cards to each player. The remaining cards form a shared pool. The game does not track private hands.",
    "On your turn, place cards on the reader to build a molecule. A valid molecule appears on screen.",
    "<b>Classic</b> awards points for any valid molecule. The first player to reach the target wins.",
    "<b>Stage Challenge</b> gives each player five levels. Level 1 accepts any molecule. Levels 2–5 require Hydrogen, Oxygen, Carbon, then Nitrogen.",
    "<b>Discovery Missions</b> gives players an element objective. Matching claims earn 2 points. The first claim of each species earns 2 discovery points.",
    "After claiming, return the cards to the pool and clear the reader. To skip, clear the reader and take 2 cards."
  ];

  const unit = a => {
    const n = Math.hypot(...a) || 1;
    return a.map(v => v / n);
  };
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const mul = (a, n) => a.map(v => v * n);
  const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];

  function cyclohexene() {
    // A puckered six-carbon ring with a double bond between carbons 0 and 1.
    const ring = [[-.7,1.2,0],[.7,1.2,0],[1.42,0,-.15],[.7,-1.2,.42],[-.7,-1.2,.42],[-1.42,0,-.15]];
    const atoms = ring.map(p => ({ el: "C", p }));
    const bonds = ring.map((_, i) => [i, (i + 1) % 6, i === 0 ? 2 : 1]);
    ring.forEach((p, i) => {
      const u = unit(sub(ring[(i+5)%6], p)), v = unit(sub(ring[(i+1)%6], p));
      const b = unit(add(u, v));
      const directions = i < 2 ? [mul(b, -1)] : (() => {
        const normal = unit(cross(u, v));
        const a = Math.min(.9, (1/3) / Math.max(.2, dot(b, u)));
        const side = Math.sqrt(1-a*a);
        return [add(mul(b,-a),mul(normal,side)), add(mul(b,-a),mul(normal,-side))];
      })();
      directions.forEach(d => {
        bonds.push([i, atoms.length, 1]);
        atoms.push({ el: "H", p: add(p, mul(d, 1.06)) });
      });
    });
    return { atoms, bonds };
  }
  const oxygen = { atoms: [{el:"O",p:[-.6,0,0]},{el:"O",p:[.6,0,0]}], bonds:[[0,1,2]] };
  const carbonDioxide = { atoms: [{el:"C",p:[0,0,0]},{el:"O",p:[-1.25,0,0]},{el:"O",p:[1.25,0,0]}], bonds:[[0,1,2],[0,2,2]] };
  const water = { atoms: [{el:"O",p:[0,0,0]},{el:"H",p:[-.76,-.59,0]},{el:"H",p:[.76,-.59,0]}], bonds:[[0,1,1],[0,2,1]] };
  const ring = cyclohexene();
  const colors = {
    C: ["#839bb5", "#3d526c", "#17273e", "#ffffff", .34],
    H: ["#ffffff", "#d6e5f5", "#8297ac", "#263c53", .23],
    O: ["#ff9b9f", "#e64c59", "#942333", "#ffffff", .34]
  };

  function createVisual(canvas) {
    const ctx = canvas.getContext("2d");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const title = document.getElementById("reactionTitle");
    const description = document.getElementById("reactionDescription");
    const equation = document.getElementById("reactionEquation");
    let visible = false, raf = 0, started = null, phase = "";
    const clamp = x => Math.max(0, Math.min(1, x));
    const smooth = x => { x = clamp(x); return x*x*(3-2*x); };

    function caption(next) {
      if (phase === next) return;
      phase = next;
      if (next === "idle") {
        title.textContent = "Cyclohexene · C₆H₁₀";
        description.textContent = "Choose a mode to preview a reaction.";
        equation.hidden = true;
      } else if (next === "reactants") {
        title.textContent = "Reactants";
        description.textContent = "Cyclohexene and oxygen approach.";
        equation.hidden = false;
      } else if (next === "flash") {
        title.textContent = "Combustion";
        description.textContent = "An ignition effect starts the illustration.";
      } else {
        title.textContent = "Products · CO₂ + H₂O";
        description.textContent = "Complete combustion forms carbon dioxide and water.";
        equation.hidden = false;
      }
    }

    function molecule(model, cx, cy, scale, yaw, pitch, alpha) {
      if (alpha <= .01) return;
      const sy = Math.sin(yaw), cyaw = Math.cos(yaw), sx = Math.sin(pitch), cp = Math.cos(pitch);
      const rotate = p => {
        const x = p[0]*cyaw + p[2]*sy, z = -p[0]*sy + p[2]*cyaw;
        return [x, p[1]*cp-z*sx, p[1]*sx+z*cp];
      };
      const points = model.atoms.map(a => {
        const p = rotate(a.p), k = 10/(10-p[2]);
        return { x: cx+p[0]*scale*k, y: cy-p[1]*scale*k, z:p[2], k, el:a.el };
      });
      const items = [];
      model.bonds.forEach(([i,j,order]) => {
        const a=points[i], b=points[j], dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1;
        const nx=-dy/len, ny=dx/len;
        for (let q=0;q<order;q++) {
          const offset=(q-(order-1)/2)*scale*.18;
          for (let s=0;s<8;s++) {
            const f=s/8, g=(s+1)/8;
            const x1=a.x+dx*f+nx*offset, y1=a.y+dy*f+ny*offset;
            const x2=a.x+dx*g+nx*offset, y2=a.y+dy*g+ny*offset;
            items.push({z:a.z+(b.z-a.z)*(f+g)/2, draw:() => {
              ctx.lineCap="round"; ctx.lineWidth=Math.max(1.5,scale*.095);
              ctx.strokeStyle="#9bb8d3"; ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
              ctx.lineWidth=Math.max(.7,scale*.025);ctx.strokeStyle="#e3f3ff";ctx.stroke();
            }});
          }
        }
      });
      points.forEach(p => items.push({z:p.z,draw:() => {
        const c=colors[p.el], r=scale*c[4]*p.k;
        const gradient=ctx.createRadialGradient(p.x-r*.38,p.y-r*.4,r*.04,p.x,p.y,r);
        gradient.addColorStop(0,c[0]);gradient.addColorStop(.55,c[1]);gradient.addColorStop(1,c[2]);
        ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
        if (r>9) {
          ctx.fillStyle=c[3];ctx.font="700 "+Math.max(9,r*.8)+"px system-ui";
          ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(p.el,p.x,p.y);
        }
      }}));
      ctx.save();ctx.globalAlpha=alpha;
      items.sort((a,b)=>a.z-b.z).forEach(item=>item.draw());
      ctx.restore();
    }

    function draw(now) {
      if (!visible) return;
      const w=canvas.clientWidth, h=canvas.clientHeight, d=Math.min(devicePixelRatio||1,2);
      if (!w || !h) { if (!motion.matches) raf=requestAnimationFrame(draw); return; }
      if (canvas.width!==Math.round(w*d) || canvas.height!==Math.round(h*d)) {
        canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      }
      ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
      const t=started===null ? -1 : motion.matches ? 1 : clamp((now-started)/4700);
      const yaw=motion.matches ? .55 : now*.00048, pitch=.28+Math.sin(yaw*.7)*.12;
      const scale=Math.min(w/5.4,h/5.1);
      if (t<0) {
        caption("idle");
        molecule(ring,w*.5,h*.49,scale,yaw,pitch,1);
      } else if (t<.52) {
        caption("reactants");
        const move=smooth(t/.52), x=w*(.41-.06*move);
        molecule(ring,x,h*.49,scale*.74,yaw,pitch,1);
        molecule(oxygen,w*(.92-.20*move),h*.47,scale*.63,-yaw,pitch,.35+.65*move);
        ctx.fillStyle="#b9dcff";ctx.font="600 12px system-ui";ctx.textAlign="center";
        ctx.fillText("×2",x,h*.82);ctx.fillText("×17",w*(.92-.20*move),h*.70);
      } else if (t<.68) {
        caption("flash");
        const f=(t-.52)/.16, glow=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.48);
        glow.addColorStop(0,"rgba(255,235,174,"+(1-f)+")");glow.addColorStop(1,"rgba(255,120,30,0)");
        ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
      } else {
        caption("products");
        const f=smooth((t-.68)/.22), s=Math.min(w/7.4,h/4.7);
        molecule(carbonDioxide,w*.30,h*.47,s*1.12,yaw,pitch,f);
        molecule(water,w*.72,h*.48,s*1.1,-yaw,pitch,f);
        ctx.fillStyle="#b9dcff";ctx.font="600 13px system-ui";ctx.textAlign="center";
        ctx.fillText("CO₂ ×12",w*.30,h*.76);ctx.fillText("H₂O ×10",w*.72,h*.76);
      }
      if (!motion.matches) raf=requestAnimationFrame(draw);
    }
    function show() {
      visible=true;started=null;phase="";
      cancelAnimationFrame(raf);raf=requestAnimationFrame(draw);
    }
    function hide() { visible=false;cancelAnimationFrame(raf); }
    function react() {
      started=performance.now();phase="";
      if (motion.matches) { cancelAnimationFrame(raf);raf=requestAnimationFrame(draw); }
    }
    const resize=new ResizeObserver(() => {
      if (visible && motion.matches) { cancelAnimationFrame(raf);raf=requestAnimationFrame(draw); }
    });
    resize.observe(canvas);
    motion.addEventListener("change",() => {
      cancelAnimationFrame(raf);
      if (visible) raf=requestAnimationFrame(draw);
    });
    return { show, hide, react };
  }

  function create({ showModal, hideModal, refreshReader, showGuide, elements }) {
    const $ = id => document.getElementById(id);
    const shell=$("launchMenu"), visual=createVisual($("menuCanvas"));
    let draft=null;
    function render() {
      const mode=modes.find(m=>m.id===draft?.mode);
      $("launchStart").disabled=!mode;
      $("launchMode").textContent=mode ? mode.name+" selected" : "Choose a mode to enable Start Game";
      $("launchMode").classList.toggle("selected",!!mode);
    }
    function open(initial) {
      draft=initial && Array.isArray(initial.names) ? initial : null;
      shell.hidden=false;render();visual.show();
      if (draft) visual.react();
    }
    function hide() { shell.hidden=true;visual.hide(); }
    function chooseMode() {
      const prior=draft||{};
      const modeCards=modes.map(m=>'<label class="mode-card"><input type="radio" name="launchModeChoice" value="'+m.id+'"><span><b>'+m.name+'</b><small>'+m.description+'</small></span></label>').join("");
      const options='<option value="random">Random element each round</option>'+Object.keys(elements)
        .sort((a,b)=>elements[a].z-elements[b].z).map(e=>'<option value="'+e+'">'+elements[e].n+' ('+e+')</option>').join("");
      showModal('<div class="launch-dialog"><h2>Choose a mode</h2><div class="mode-cards">'+modeCards+'</div>'+
        '<div class="setup-options"><p><label>Players <select id="np"><option>2</option><option>3</option><option>4</option></select></label></p>'+
        '<div id="names"></div><p id="lengthChoice"><label>Game length <select id="tg"><option value="20">Short — 20 points</option><option value="40">Moderate — 40 points</option><option value="80">Long — 80 points</option></select></label></p>'+
        '<p id="missionChoice"><label>Mission objective <select id="missionTarget">'+options+'</select></label></p></div>'+
        '<details class="menu-reader"><summary>Reader setup</summary><div class="reader-tools">'+
        '<button class="btn" type="button" data-reader-connect>Connect Reader</button><button class="btn" type="button" data-reader-import>Load card list</button>'+
        '<button class="btn" type="button" data-reader-share>Copy play link</button><span data-reader-status></span><strong data-reader-preview></strong>'+
        '<details class="reader-diagnostics"><summary>Reader details</summary><label>Reading mode <select data-reader-mode><option value="auto">Automatic</option><option value="multi">Multiple cards</option><option value="single">Single card</option></select></label><span data-reader-diagnostics></span></details></div></details>'+
        '<div class="launch-actions"><button class="btn" id="modeBack">Back</button><button class="btn go" id="modeConfirm">Use this mode</button></div></div>');
      const radios=[...document.querySelectorAll('input[name="launchModeChoice"]')];
      radios.forEach(r=>{r.checked=r.value===prior.mode});
      $("np").value=String(prior.names?.length||2);
      function names() {
        const old=[...document.querySelectorAll(".nm")].map(x=>x.value);
        $("names").innerHTML=Array.from({length:+$("np").value},(_,i)=>'<input class="nm" aria-label="Player '+(i+1)+' name" placeholder="Player '+(i+1)+'">').join("");
        [...document.querySelectorAll(".nm")].forEach((x,i)=>{x.value=old[i]||prior.names?.[i]||""});
      }
      names();$("np").onchange=names;
      $("tg").value=String(prior.target||20);$("missionTarget").value=prior.missionTarget||"random";
      function sync() {
        const mode=radios.find(r=>r.checked)?.value;
        $("lengthChoice").style.display=mode==="stages"?"none":"block";
        $("missionChoice").style.display=mode==="discovery"?"block":"none";
        $("modeConfirm").disabled=!mode;
      }
      radios.forEach(r=>r.onchange=sync);sync();refreshReader();
      $("modeBack").onclick=hideModal;
      $("modeConfirm").onclick=()=>{
        const mode=radios.find(r=>r.checked)?.value;
        if (!mode) return;
        draft={mode,names:[...document.querySelectorAll(".nm")].map((x,i)=>x.value.trim()||"Player "+(i+1)),
          target:+$("tg").value||20,missionTarget:$("missionTarget").value};
        render();hideModal();visual.react();
      };
    }
    function showRules() {
      showModal('<div class="launch-dialog"><h2>How to play</h2><ol class="menu-rules">'+rules.map(r=>'<li>'+r+'</li>').join("")+
        '</ol><div class="launch-actions"><button class="btn go" id="rulesBack">Back to menu</button></div></div>');
      $("rulesBack").onclick=hideModal;
    }
    $("launchChoose").onclick=chooseMode;
    $("launchRules").onclick=showRules;
    $("launchStart").onclick=()=>{if(draft)showGuide(draft)};
    return { open, hide };
  }
  window.MoleQuestMenu={create};
})();

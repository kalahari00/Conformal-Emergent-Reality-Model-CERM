"use strict";
(() => {
  const el = id => document.getElementById(id);
  const text = (id, value) => { el(id).textContent = value; };
  const pos = (id, key, value) => el(id).setAttribute(key, value);
  if (el("phase")) {
    const dial = el("phase");
    const modes = {
      clear: [1, 0, "Turn the dial through a full cycle. At one setting all 800 particles are expected at this output. Half a turn later the expected count is zero."],
      shift: [1, 90, "The peak moves a quarter turn to 90°. The brightest and darkest counts stay 800 and 0. Now leave a path record and compare."],
      record: [0.375, 90, "At 90° the record reduces the peak from 800 to 550. At 270° it raises the minimum from 0 to 250. The peaks stay in place."]
    };
    function fringe() {
      const mode = document.querySelector('input[name="trial"]:checked').value;
      const [visibility, offset, note] = modes[mode];
      const angle = Number(dial.value);
      const count = a => 400 * (1 + visibility * Math.cos((a - offset) * Math.PI / 180));
      const x = a => 56 + a * 1.3, y = a => 222 - count(a) * 0.24;
      const points = Array.from({length:181}, (_,i) => x(i*2).toFixed(1)+","+y(i*2).toFixed(2)).join(" ");
      pos("fringe", "points", points);
      pos("marker", "cx", x(angle)); pos("marker", "cy", y(angle));
      pos("locator", "d", "M"+x(angle)+" 222V"+y(angle));
      text("angle", angle+"°");
      pos("phase","aria-valuetext",angle+" degrees");
      text("clicks", Math.round(count(angle)));
      text("contrast", (visibility*100)+"% visibility · Range "+(400-400*visibility)+" to "+(400+400*visibility));
      text("qm-note",note);
    }
    el("modes").disabled = false;
    dial.disabled = false;
    el("modes").addEventListener("change", fringe);
    dial.addEventListener("input",fringe);
    fringe();
  }
  if (el("start")) {
    const dial = el("start"), square = el("square");
    function journey() {
      const s = Number(dial.value)/100;
      // The block at rate 3 always lasts half of the unit interval.
      const phase = Math.log1p(s) + Math.log((5.5+s)/(1+s))/9 + Math.log(6/(5.5+s));
      const halfway = 5.5 - 8*s;
      const x = t => 50 + 470*t, y = chi => 241 - 31*(chi-1);
      pos("fast","x",x(s));
      pos("fast-label","x",x(s+.25));
      pos("chrono","points",[[0,1],[s,1+s],[s+.5,5.5+s],[1,6]].map(([t,c])=>x(t)+","+y(c)).join(" "));
      pos("half","cy",y(halfway));
      const start = s===0 ? "At departure" : dial.value+"% in";
      text("start-value",start);
      pos("start","aria-valuetext",start);
      text("flashes",Math.round(1000*Math.sin(phase/2)**2));
      text("phase-reading","Phase "+phase.toFixed(3)+" rad · Chronos at halfway "+Number(halfway.toFixed(2)));
    }
    function cap() {
      const v = Number(square.value)-4;
      const mid=8+6*v, r=v*(1-v);
      text("square-value", Number(square.value).toFixed(2));
      el("span-width").style.left=((mid-r-8)*100/6)+"%";
      el("span-width").style.width=(2*r*100/6)+"%";
      text("width-reading",r===0 ? "Only "+mid+" · Width 0" :
        (mid-r).toFixed(2)+" to "+(mid+r).toFixed(2)+" · Width "+(2*r).toFixed(2));
    }
    dial.disabled = square.disabled = false;
    document.querySelector(".controls").hidden = false;
    for(const button of document.querySelectorAll("[data-start]")) {
      button.addEventListener("click", () => { dial.value=button.dataset.start;journey(); });
    }
    dial.addEventListener("input",journey);
    square.addEventListener("input",cap);
    journey();cap();
  }
  const copy = el("copy");
  if (copy && navigator.clipboard && window.isSecureContext) {
    copy.hidden = false;
    copy.addEventListener("click",async () => {
      try {
        await navigator.clipboard.writeText(el("ref").textContent.trim());
        text("copied","Citation copied.");
      } catch {
        const range=document.createRange();
        range.selectNodeContents(el("ref"));
        const selection=window.getSelection();
        selection.removeAllRanges();selection.addRange(range);
        text("copied","Citation selected. Use your device’s Copy command.");
      }
    });
  }
})();

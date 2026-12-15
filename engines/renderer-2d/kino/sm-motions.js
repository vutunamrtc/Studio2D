/*!
 * Stickman Kino - reusable motion macros, character presets, scale reference & scene templates
 *   SM.presets.scale · SM.presets.characters · sc.cast(id, o)
 *   sc.act.pickUp / placeDown / handOff / slipRecover / enterFrom / exitTo / rainWalk / compareChoices / showConcept
 *   sc.tpl.street / dialogue / explainBoard
 */
(function (root) {
  "use strict";
  const SM = root.SM; if (!SM) throw new Error("load sm-core.js first");

  SM.presets = {
    scale: {
      adult: 300, kid: 220, wallet: 65, phone: 60, cup: 60,
      briefcase: 110, toolbox: 115, car: 260, tree: 400, house: 540, building: 680
    },
    characters: {
      chu_tu: { size: 300, face: "dots", hat: "cap", hatColor: "a2", shirt: "a2" },
      anh_minh: { character: "exec", size: 300, face: "dots" },
      nha_khoa_hoc: { character: "scientist", size: 300, face: "dots" },
      nhan_vien: { character: "office", size: 300, face: "dots" },
      hoc_sinh: { character: "kid", size: 220, face: "dots" },
      robot: { character: "robot", size: 290, face: "dots" }
    }
  };

  SM.Scene.prototype.cast = function (id, o) {
    o = o || {};
    const p = SM.presets.characters[id] || {};
    const isPortrait = this.H > this.W;
    const baseSize = p.size || SM.presets.scale.adult;
    const opts = Object.assign({}, p, { size: isPortrait ? Math.round(baseSize * 1.35) : baseSize }, o);
    if (opts.character) {
      const ch = opts.character; delete opts.character;
      return this.character(ch, opts);
    }
    return this.figure(opts);
  };

  class Act {
    constructor(sc) { this.sc = sc; }

    pickUp(fig, prop, t, o) {
      o = o || {};
      const sc = this.sc, dir = prop.x >= (fig.x || 0) ? 1 : -1;
      const stopX = prop.x - dir * (o.offset || 105) * sc.u;
      const tWalk = Math.abs((fig.x || 0) - stopX) > 20 ? fig.walkTo(stopX, t, { d: o.walkD || 1.4 }) : t;
      fig.kneel(tWalk);
      fig.reach(prop.x, prop.y, tWalk + 0.15, 0.3, dir > 0 ? "R" : "L");
      prop.moveTo(stopX + dir * 45 * sc.u, sc.groundY - 165 * sc.u, tWalk + 0.55, 0.35);
      fig.standUp(tWalk + 0.55);
      if (o.emote) fig.emote(o.emote, tWalk + 0.95);
      return tWalk + 1.05;
    }

    placeDown(fig, prop, x, y, t, o) {
      o = o || {};
      const sc = this.sc, dir = x >= (fig.x || 0) ? 1 : -1;
      const stopX = x - dir * (o.offset || 105) * sc.u;
      const tWalk = Math.abs((fig.x || 0) - stopX) > 20 ? fig.walkTo(stopX, t, { d: o.walkD || 1.2 }) : t;
      fig.kneel(tWalk);
      fig.reach(x, y, tWalk + 0.15, 0.3, dir > 0 ? "R" : "L");
      prop.moveTo(x, y, tWalk + 0.4, 0.3);
      fig.standUp(tWalk + 0.65);
      return tWalk + 1.0;
    }

    handOff(giver, receiver, prop, t, o) {
      o = o || {};
      giver.present(t);
      const gx = giver.x || 0, rx = receiver.x || 0;
      const midX = (gx + rx) / 2, handY = this.sc.groundY - 210 * this.sc.u;
      prop.at(gx + (rx >= gx ? 80 : -80) * this.sc.u, handY).pop(t + 0.1);
      prop.moveTo(rx + (gx >= rx ? 70 : -70) * this.sc.u, handY, t + 0.45, 0.4);
      receiver.present(t + 0.5);
      if (o.emote) receiver.emote(o.emote, t + 0.6);
      return t + 1.1;
    }

    slipRecover(fig, t, o) {
      o = o || {};
      fig.pose("stumble", t, 0.25);
      this.sc.camera.shake(t + 0.1, 0.3, o.amp || 10);
      fig.fall(t + 0.3);
      fig.getUp(t + 1.1);
      return t + 1.7;
    }

    enterFrom(fig, side, toX, t, o) {
      o = o || {};
      const startX = side === "right" ? this.sc.W + 140 * this.sc.u : -140 * this.sc.u;
      fig.x = startX;
      if (fig.el) gsap.set(fig.el, { x: startX });
      return fig.walkTo(toX, t, { d: o.d || 1.8 });
    }

    exitTo(fig, side, t, o) {
      o = o || {};
      const endX = side === "left" ? -160 * this.sc.u : this.sc.W + 160 * this.sc.u;
      return fig.walkTo(endX, t, { d: o.d || 1.8, end: false });
    }

    rainWalk(fig, toX, t0, t1, o) {
      o = o || {};
      if (o.umbrella !== false) {
        const umb = fig.hold("umbrella", null, { size: 190 * this.sc.u, hand: "R", dx: 20, dy: -160, accent: o.umbrellaColor || "a1" });
        umb.show();
      }
      this.sc.fx.weatherRain(t0, t1, Object.assign({ wind: 0.15, density: 1.3, splash: true }, o.rain || {}));
      return fig.walkTo(toX, t0, { d: Math.max(0.5, t1 - t0) });
    }

    compareChoices(leftName, rightName, t, o) {
      o = o || {};
      const sc = this.sc, cy = o.y || sc.H * 0.28;
      const scale = sc.prop("scale", { x: sc.cx, y: cy, size: 200 * sc.u, accent: "ink", hidden: true });
      const left = sc.prop(leftName, { x: sc.cx - 240 * sc.u, y: cy + 40 * sc.u, size: 140 * sc.u, accent: "a2", hidden: true });
      const right = sc.prop(rightName, { x: sc.cx + 240 * sc.u, y: cy + 40 * sc.u, size: 140 * sc.u, accent: "a3", hidden: true });
      scale.pop(t); left.pop(t + 0.2); right.pop(t + 0.4);
      scale.wobble(t + 0.5, 2.0, 12);
      return { scale, left, right, end: t + 2.5 };
    }

    showConcept(title, propName, t, o) {
      o = o || {};
      const sc = this.sc;
      const tx = sc.text(title, { x: o.x || sc.cx, y: o.y || sc.H * 0.16, size: o.size || 72, accent: o.accent || "a2" }).in(t, "words");
      const pr = propName ? sc.prop(propName, { x: o.propX || sc.cx, y: (o.y || sc.H * 0.16) + 160 * sc.u, size: o.propSize || 150 * sc.u, accent: o.accent || "a2", hidden: true }) : null;
      if (pr) pr.pop(t + 0.25);
      return { text: tx, prop: pr, end: t + 0.8 };
    }

    peekAround(fig, t, o) {
      o = o || {};
      const d = o.step || 0.45, orig = fig.facing || 1;
      fig.face(-orig, t);
      fig.face(orig, t + d);
      fig.face(-orig, t + d * 2);
      fig.face(orig, t + d * 3);
      return t + d * 3.5;
    }

    tugOfWar(figA, figB, prop, t0, t1, o) {
      o = o || {};
      const sc = this.sc, span = Math.max(0.8, t1 - t0), amp = (o.amp || 70) * sc.u;
      const midX = ((figA.x || sc.W * 0.3) + (figB.x || sc.W * 0.7)) / 2;
      const y = o.y || sc.groundY - 210 * sc.u;
      figA.face(1, t0); figB.face(-1, t0);
      figA.reach(midX - 20 * sc.u, y, t0, 0.25, "R");
      figB.reach(midX + 20 * sc.u, y, t0, 0.25, "L");
      const cycles = Math.max(2, Math.round(span / 0.7));
      const dt = span / cycles;
      for (let i = 0; i < cycles; i++) {
        const tx = midX + (i % 2 === 0 ? -amp : amp);
        prop.moveTo(tx, y, t0 + i * dt, dt * 0.85, "sine.inOut");
        figA.reach(tx, y, t0 + i * dt, dt * 0.85, "R");
        figB.reach(tx, y, t0 + i * dt, dt * 0.85, "L");
      }
      return t1;
    }

    freezeReaction(figs, t, o) {
      o = o || {};
      const list = Array.isArray(figs) ? figs : [figs];
      list.forEach(f => { f.emote(o.emote || "surprised", t); f.surprise(t + 0.05); });
      return t + (o.hold || 0.8);
    }

    lookAtEachOther(figA, figB, t) {
      const ax = figA.x || 0, bx = figB.x || 0;
      const y = this.sc.groundY - 300 * this.sc.u;
      figA.face(bx >= ax ? 1 : -1, t);
      figB.face(ax >= bx ? 1 : -1, t);
      figA.lookAt(bx, y, t + 0.05);
      figB.lookAt(ax, y, t + 0.05);
      return t + 0.4;
    }

    sneakWalk(fig, toX, t, o) {
      o = o || {};
      return fig.sneakTo(toX, t, { d: o.d || 1.6 });
    }
  }

  class Templates {
    constructor(sc) { this.sc = sc; }

    street(o) {
      o = o || {};
      const sc = this.sc;
      const x1 = o.wide ? sc.W * 3 : sc.W;
      if (o.night) sc.env.night({ wide: !!o.wide, x0: o.x0, x1 });
      if (o.city !== false) sc.env.city({ y: sc.groundY, x0: o.x0, x1: o.wide ? x1 : undefined, height: o.cityHeight || 360, opacity: o.cityOpacity == null ? 0.75 : o.cityOpacity });
      if (o.trees) sc.env.trees({ n: o.trees, x0: 120, x1: x1 - 120, size: SM.presets.scale.tree, layer: "world" });
      if (o.road !== false) sc.env.road({ y: sc.groundY, wide: !!o.wide, h: 90 });
      sc.ground({ x0: o.x0, x1: o.wide ? x1 : undefined });
      return sc;
    }

    dialogue(leftId, rightId, o) {
      o = o || {};
      const sc = this.sc;
      sc.ground();
      const left = typeof leftId === "string" ? sc.cast(leftId, { x: sc.W * (o.leftX || 0.32), facing: 1 }) : leftId;
      const right = typeof rightId === "string" ? sc.cast(rightId, { x: sc.W * (o.rightX || 0.68), facing: -1 }) : rightId;
      return { left, right };
    }

    explainBoard(title, o) {
      o = o || {};
      const sc = this.sc;
      sc.ground();
      const speaker = sc.cast(o.speaker || "nha_khoa_hoc", { x: sc.W * 0.24, facing: 1 });
      const heading = title ? sc.text(title, { x: sc.cx, y: sc.H * 0.14, size: 74, accent: o.accent || "a2" }).in(0.2, "words") : null;
      return { speaker, heading };
    }

    kitchen(o) {
      this.sc.ground();
      return this.sc.env.kitchen(o);
    }

    openingTitleCard(title, o) {
      o = o || {};
      const sc = this.sc, u = sc.u;
      if (o.bg) sc.rect(sc.cx, sc.cy, sc.W + 40, sc.H + 40, { fill: o.bg, color: "none", layer: "ui" });
      if (o.kicker) sc.text(o.kicker, { x: sc.cx, y: sc.H * 0.33, size: 34, color: o.kickerColor || "a2", layer: "ui" }).in(0.15, "fade");
      if (o.prop) sc.prop(o.prop, { x: sc.cx, y: sc.H * 0.21, size: 150 * u, accent: o.accent || "a3", layer: "ui", hidden: true }).pop(0.1);
      const tx = sc.text(title, { x: sc.cx, y: sc.H * 0.46, size: o.size || 74, color: o.color || "ink", accent: o.accent || "a1", width: sc.W * 0.86, layer: "ui" });
      tx.in(0.3, "words");
      if (o.subtitle) sc.text(o.subtitle, { x: sc.cx, y: sc.H * 0.6, size: 40, color: o.subtitleColor || "muted", width: sc.W * 0.84, layer: "ui" }).in(0.7, "fade");
      return tx;
    }

    endingTitleCard(title, o) {
      o = o || {};
      const sc = this.sc;
      if (o.bg) sc.rect(sc.cx, sc.cy, sc.W + 40, sc.H + 40, { fill: o.bg, color: "none", layer: "ui" });
      const tx = sc.text(title, { x: sc.cx, y: sc.H * 0.38, size: o.size || 72, color: o.color || "ink", accent: o.accent || "a1", width: sc.W * 0.86, layer: "ui" });
      tx.in(0.25, "rise");
      if (o.message) sc.text(o.message, { x: sc.cx, y: sc.H * 0.56, size: 42, color: o.messageColor || "muted", width: sc.W * 0.84, layer: "ui" }).in(0.75, "fade");
      return tx;
    }
  }

  Object.defineProperty(SM.Scene.prototype, "act", { get() { if (!this._act) this._act = new Act(this); return this._act; } });
  Object.defineProperty(SM.Scene.prototype, "tpl", { get() { if (!this._tpl) this._tpl = new Templates(this); return this._tpl; } });
})(typeof window !== "undefined" ? window : globalThis);

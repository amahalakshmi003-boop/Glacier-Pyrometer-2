/**
 * HTML5 Canvas 2D renderer for the 5-level alpine logic puzzle environment:
 * alpine icefield background, snow-covered platforms, deep crevasses,
 * ice bridges, kiln stations, crevasse-bridge pyrometer assemblies,
 * fragile glowing cores, explorer sprite, and tactical puzzle HUD.
 */
(function (global) {
  "use strict";

  const CBP = (global.CBP = global.CBP || {});

  if (global.CanvasRenderingContext2D && !global.CanvasRenderingContext2D.prototype.roundRect) {
    global.CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const radius = Math.min(r || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
      this.moveTo(x + radius, y);
      this.arcTo(x + w, y, x + w, y + h, radius);
      this.arcTo(x + w, y + h, x, y + h, radius);
      this.arcTo(x, y + h, x, y, radius);
      this.arcTo(x, y, x + w, y, radius);
      this.closePath();
      return this;
    };
  }

  class AlpineRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.snowflakes = [];
      this.stars = [];
      this._initAtmosphere();
    }

    _initAtmosphere() {
      const cfg = CBP.CONFIG;
      this._skyGrad = null;
      this._haloGrad = null;
      this._mountainLayers = [
        { speed: 0.12, baseY: cfg.LOGICAL_HEIGHT * 0.62, amp: 145, step: 175, color: "#0a2540", ridge: "#28689c" },
        { speed: 0.24, baseY: cfg.LOGICAL_HEIGHT * 0.70, amp: 112, step: 145, color: "#0f3458", ridge: "#428ec4" },
        { speed: 0.38, baseY: cfg.LOGICAL_HEIGHT * 0.78, amp: 82, step: 120, color: "#144572", ridge: "#68bdf0" }
      ];
      this.snowflakes = [];
      for (let i = 0; i < 110; i++) {
        const layer = i % 3; // 0 = far mist, 1 = mid drift, 2 = crisp foreground
        this.snowflakes.push({
          x: Math.random() * cfg.LOGICAL_WIDTH,
          y: Math.random() * cfg.LOGICAL_HEIGHT,
          layer: layer,
          r: layer === 0 ? 0.9 + Math.random() * 0.9 : layer === 1 ? 1.4 + Math.random() * 1.3 : 2.1 + Math.random() * 1.4,
          vx: -10 - layer * 10 - Math.random() * 18,
          vy: 18 + layer * 14 + Math.random() * 22,
          swayAmp: 6 + layer * 7,
          swayFreq: 1.1 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          alpha: layer === 0 ? 0.18 + Math.random() * 0.2 : layer === 1 ? 0.34 + Math.random() * 0.26 : 0.52 + Math.random() * 0.32
        });
      }

      this.stars = [];
      for (let i = 0; i < 36; i++) {
        this.stars.push({
          x: Math.random() * cfg.LOGICAL_WIDTH,
          y: Math.random() * (cfg.LOGICAL_HEIGHT * 0.42),
          r: 0.8 + Math.random() * 1.3,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    updateSnow(dt, windIntensity) {
      const cfg = CBP.CONFIG;
      const windMul = 1 + CBP.clamp(windIntensity || 0, 0, 1) * 1.35;
      for (let i = 0; i < this.snowflakes.length; i++) {
        const s = this.snowflakes[i];
        s.phase += s.swayFreq * dt;
        const swayVx = Math.cos(s.phase) * s.swayAmp;
        s.x += (s.vx * windMul + swayVx) * dt;
        s.y += s.vy * (0.9 + windMul * 0.12) * dt;
        if (s.x < -14) s.x = cfg.LOGICAL_WIDTH + 14;
        else if (s.x > cfg.LOGICAL_WIDTH + 14) s.x = -14;
        if (s.y > cfg.LOGICAL_HEIGHT + 12) {
          s.y = -10;
          s.x = Math.random() * cfg.LOGICAL_WIDTH;
        }
      }
    }

    render(state) {
      const ctx = this.ctx;
      const cfg = CBP.CONFIG;
      const W = cfg.LOGICAL_WIDTH;
      const H = cfg.LOGICAL_HEIGHT;

      ctx.save();
      if (this.scaleX && this.scaleY) {
        ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
      }
      ctx.clearRect(0, 0, W, H);

      const levelOffset = state.level ? state.level.index * 180 : 0;
      const bgDrift = state.mode === "TITLE" || state.mode === "INSTRUCTIONS" || state.mode === "EXIT"
        ? state.time * 16
        : levelOffset + (state.player ? state.player.x * 0.04 : 0);

      this._drawAlpineSky(ctx, W, H, state.time);
      this._drawMountainRanges(ctx, W, H, bgDrift);

      if (state.level && state.mode !== "TITLE" && state.mode !== "INSTRUCTIONS" && state.mode !== "EXIT") {
        this._drawLevelEnvironment(ctx, state, W, H);
      } else {
        this._drawShowcaseDiorama(ctx, state, W, H);
      }

      this._drawSnow(ctx, state.time);

      if (state.mode === "PLAYING" || state.mode === "PAUSED") {
        this._drawPuzzleHud(ctx, state, W);
        if (state.levelIntro && state.levelIntro.remaining > 0) {
          this._drawLevelIntro(ctx, state, W, H);
        }
      } else if (state.mode === "FINALE") {
        this._drawFinaleOverlay(ctx, state, W, H);
      }

      ctx.restore();
    }

    _drawAlpineSky(ctx, W, H, time) {
      const p = CBP.CONFIG.PALETTE;
      if (!this._skyGrad) {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, p.skyTop);
        grad.addColorStop(0.55, p.skyMid);
        grad.addColorStop(1, p.skyHorizon);
        this._skyGrad = grad;
      }
      ctx.fillStyle = this._skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle high-altitude stars
      for (let i = 0; i < this.stars.length; i++) {
        const st = this.stars[i];
        const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.8 + st.phase));
        ctx.fillStyle = "rgba(220, 246, 255, " + alpha.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glacial aurora ribbons
      for (let band = 0; band < 2; band++) {
        ctx.beginPath();
        const baseY = 92 + band * 48;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= W; x += 40) {
          const wave = Math.sin(x * 0.0055 + time * (0.4 + band * 0.18) + band) * 22;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(W, baseY + 125);
        ctx.lineTo(0, baseY + 125);
        ctx.closePath();

        const aurGrad = ctx.createLinearGradient(0, baseY - 25, 0, baseY + 125);
        aurGrad.addColorStop(0, "rgba(86, 204, 242, 0)");
        aurGrad.addColorStop(0.45, band === 0 ? p.auroraA : p.auroraB);
        aurGrad.addColorStop(1, "rgba(86, 204, 242, 0)");
        ctx.fillStyle = aurGrad;
        ctx.fill();
      }

      // Polar sun / moon halo (cached gradient)
      const sunX = W * 0.8;
      const sunY = H * 0.19;
      if (!this._haloGrad) {
        const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 145);
        halo.addColorStop(0, "rgba(224, 248, 255, 0.72)");
        halo.addColorStop(0.26, "rgba(118, 214, 255, 0.22)");
        halo.addColorStop(1, "rgba(118, 214, 255, 0)");
        this._haloGrad = halo;
      }
      ctx.fillStyle = this._haloGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 145, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawMountainRanges(ctx, W, H, camOffset) {
      const layers = this._mountainLayers;
      for (let idx = 0; idx < layers.length; idx++) {
        const layer = layers[idx];
        const shift = (camOffset * layer.speed) % layer.step;
        ctx.beginPath();
        ctx.moveTo(-layer.step, H);

        for (let x = -layer.step; x <= W + layer.step * 2; x += layer.step) {
          const worldIdx = Math.floor((x + camOffset * layer.speed) / layer.step);
          const hNoise = Math.abs(Math.sin(worldIdx * 1.73 + idx * 2.1));
          const peakY = layer.baseY - hNoise * layer.amp;
          const drawX = x - shift;
          ctx.lineTo(drawX, peakY);
          ctx.lineTo(drawX + layer.step * 0.5, layer.baseY + 24 - hNoise * 32);
        }

        ctx.lineTo(W + layer.step, H);
        ctx.closePath();
        ctx.fillStyle = layer.color;
        ctx.fill();

        ctx.strokeStyle = layer.ridge;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    _drawShowcaseDiorama(ctx, state, W, H) {
      // Unified showcase behind Title / Instructions / Exit displaying all core environment props
      const p1 = { x: 110, y: 530, width: 340, height: 220, grounded: true };
      const p2 = { x: 830, y: 515, width: 340, height: 235, grounded: true };

      const demoKiln = { id: "K1", label: "K1", x: 245, y: 530, targetColor: "blue", status: "REGULATED", tempC: 22, displayTempC: 22, overheatRisk: 0 };
      const demoPa = { id: "PA1", x: 416, y: 530, bridgeId: "DEMO", connectedKilnId: "K1", filamentColor: "blue", lockedColor: false, scanPhase: 0, calibrationFlash: 0, errorFlash: 0 };

      this._drawCrevasse(ctx, { x: 450, leftY: 530, rightY: 515, width: 380 }, state.time, H);
      this._drawFilamentLink(ctx, demoPa, demoKiln, state.time, true);

      this._drawSnowPlatform(ctx, p1);
      this._drawSnowPlatform(ctx, p2);

      const demoBridge = {
        id: "DEMO",
        x: 454,
        y: 520,
        width: 372,
        height: 22,
        tempC: -6.5 + Math.sin(state.time * 0.75) * 4.8,
        displayTempC: -6.5 + Math.sin(state.time * 0.75) * 4.8,
        integrity: 88,
        cryoFlash: 0,
        loadSag: 0,
        shakeOffset: 0,
        collapsed: false,
        fallY: 0
      };
      this._drawIceBridge(ctx, demoBridge, state.time);
      this._drawKilnStation(ctx, demoKiln, state.time, 1);
      this._drawPyrometerAssembly(ctx, demoPa, demoBridge, state.time, true);
      this._drawFragileCore(ctx, { x: 990, y: 465, radius: 15, bobPhase: 0.4, meltProgress: 0 }, demoKiln, state.time);
    }

    _drawLevelEnvironment(ctx, state, W, H) {
      const level = state.level;

      // 1. Deep crevasses between grounded platforms
      for (let i = 0; i < level.crevasses.length; i++) {
        this._drawCrevasse(ctx, level.crevasses[i], state.time, H);
      }

      // 2. Dynamic Pyrometer-to-Kiln filament conduits (drawn behind platforms/props)
      for (let i = 0; i < level.pyrometers.length; i++) {
        const pa = level.pyrometers[i];
        const kiln = level.kilnMap[pa.connectedKilnId];
        if (kiln) {
          this._drawFilamentLink(ctx, pa, kiln, state.time, state.selectedPyrometerId === pa.id);
        }
      }

      // 3. Snow-covered platforms (grounded cliffs & floating shelves)
      for (let i = 0; i < level.platforms.length; i++) {
        this._drawSnowPlatform(ctx, level.platforms[i]);
      }

      // 4. Ice bridges connecting platforms
      for (let i = 0; i < level.bridges.length; i++) {
        this._drawIceBridge(ctx, level.bridges[i], state.time);
      }

      // 5. Ice gates & frost obstacles
      for (let i = 0; i < level.iceGates.length; i++) {
        this._drawIceGate(ctx, level.iceGates[i], state.time);
      }
      for (let i = 0; i < level.frostBlocks.length; i++) {
        this._drawFrostBlock(ctx, level.frostBlocks[i]);
      }
      if (level.iceHazards) {
        for (let i = 0; i < level.iceHazards.length; i++) {
          this._drawIceHazard(ctx, level.iceHazards[i], state.time);
        }
      }

      // 6. Kiln stations (target visibility can be obscured by drifting fog)
      for (let i = 0; i < level.kilns.length; i++) {
        const k = level.kilns[i];
        const vis = this._getKilnFogVisibility(state, k);
        this._drawKilnStation(ctx, k, state.time, vis);
      }

      // 7. Crevasse-bridge pyrometer assemblies
      const bridgeMap = {};
      level.bridges.forEach((b) => {
        bridgeMap[b.id] = b;
      });
      for (let i = 0; i < level.pyrometers.length; i++) {
        const pa = level.pyrometers[i];
        const isSelected = state.selectedPyrometerId === pa.id;
        this._drawPyrometerAssembly(ctx, pa, bridgeMap[pa.bridgeId], state.time, isSelected);
      }

      // 8. Exit survey beacon
      const allCoresCollected = level.cores.every((c) => c.collected);
      const allKilnsRegulated = level.kilns.every((k) => k.status === "REGULATED");
      this._drawExitBeacon(ctx, level.exitBeacon, allCoresCollected, allKilnsRegulated, state.time);

      // 9. Fragile glowing cores
      for (let i = 0; i < level.cores.length; i++) {
        const core = level.cores[i];
        if (!core.collected) {
          this._drawFragileCore(ctx, core, level.kilnMap[core.linkedKilnId], state.time);
        }
      }

      // 10. Particles & explorer character
      this._drawParticles(ctx, state.particles);
      if (state.player) {
        this._drawPlayer(ctx, state.player, state.pyrometerAim);
      }

      // 11. Active handheld pyrometer beam if scanning
      if (state.pyrometerAim && state.pyrometerAim.scanning) {
        const aim = state.pyrometerAim;
        const targetColor = aim.targetBridge
          ? CBP.getThermalInfo(aim.targetBridge.tempC).color
          : "#6be0ff";
        this._drawHandheldBeam(ctx, aim.originX, aim.originY, aim.hitX, aim.hitY, Boolean(aim.targetBridge), targetColor);
      }

      // 11.5 Drifting alpine fog hazard (gradually reduces target visibility)
      if (level.hasDriftingFog) {
        this._drawDriftingFog(ctx, state, W, H);
      }

      // 11.8 Subtle non-blocking Core Melt edge warning pulse
      const maxMelt = level.cores.reduce(
        (m, c) => (c.collected ? m : Math.max(m, c.meltProgress || 0)),
        0
      );
      if (maxMelt > 35 && state.mode === "PLAYING") {
        this._drawCoreMeltVignette(ctx, W, H, maxMelt, state.time);
      }

      // 12. Level 1 Tutorial Guide Overlay (fades in smoothly after intro banner clears)
      if (level.isTutorial && state.mode === "PLAYING") {
        const introRem = state.levelIntro ? state.levelIntro.remaining : 0;
        if (introRem < 0.65) {
          const guideAlpha = CBP.clamp((0.65 - introRem) / 0.55, 0, 1);
          this._drawTutorialGuide(ctx, level, W, state.time, guideAlpha);
        }
      }
    }

    _drawCrevasse(ctx, cr, time, H) {
      const topY = Math.min(cr.leftY, cr.rightY) + 12;
      ctx.save();

      // Deep abyssal chasm gradient
      const abyssGrad = ctx.createLinearGradient(0, topY, 0, H);
      abyssGrad.addColorStop(0, "rgba(7, 29, 52, 0.42)");
      abyssGrad.addColorStop(0.45, "rgba(4, 16, 32, 0.88)");
      abyssGrad.addColorStop(1, "rgba(1, 6, 14, 0.98)");
      ctx.fillStyle = abyssGrad;
      ctx.fillRect(cr.x - 4, topY, cr.width + 8, H - topY);

      // Jagged distant ice pillars in chasm background
      ctx.fillStyle = "rgba(16, 56, 94, 0.34)";
      const midX = cr.x + cr.width * 0.5;
      ctx.beginPath();
      ctx.moveTo(midX - cr.width * 0.24, H);
      ctx.lineTo(midX - cr.width * 0.12, topY + 68);
      ctx.lineTo(midX + cr.width * 0.04, topY + 95);
      ctx.lineTo(midX + cr.width * 0.22, H);
      ctx.closePath();
      ctx.fill();

      // Vertical glacial wall striations on left & right chasm walls
      ctx.strokeStyle = "rgba(105, 198, 245, 0.22)";
      ctx.lineWidth = 1.5;
      for (let y = topY + 26; y < H; y += 34) {
        ctx.beginPath();
        ctx.moveTo(cr.x + 1, y);
        ctx.lineTo(cr.x + 14, y + 10);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cr.x + cr.width - 1, y + 8);
        ctx.lineTo(cr.x + cr.width - 14, y + 18);
        ctx.stroke();
      }

      // Hanging crystalline icicles along ledge rims
      ctx.fillStyle = "rgba(166, 232, 255, 0.68)";
      const icicleOffsets = [6, 16, cr.width - 16, cr.width - 6];
      icicleOffsets.forEach((ox, idx) => {
        const baseY = idx < 2 ? cr.leftY + 14 : cr.rightY + 14;
        const len = 18 + (idx % 2) * 11;
        ctx.beginPath();
        ctx.moveTo(cr.x + ox - 4, baseY);
        ctx.lineTo(cr.x + ox + 4, baseY);
        ctx.lineTo(cr.x + ox, baseY + len);
        ctx.closePath();
        ctx.fill();
      });

      // Rising cold crevasse mist at bottom
      const mistShift = Math.sin(time * 0.9 + cr.x * 0.01) * 12;
      const mistGrad = ctx.createLinearGradient(0, H - 110, 0, H);
      mistGrad.addColorStop(0, "rgba(107, 214, 255, 0)");
      mistGrad.addColorStop(1, "rgba(86, 188, 240, 0.24)");
      ctx.fillStyle = mistGrad;
      ctx.fillRect(cr.x + mistShift * 0.2, H - 110, cr.width, 110);

      ctx.restore();
    }

    _drawSnowPlatform(ctx, plat) {
      ctx.save();
      const x = plat.x + (plat.shakeX || 0);
      const y = plat.y;
      const w = plat.width;
      const h = plat.height;

      if (plat.isCornice && !plat.corniceActive) {
        ctx.strokeStyle = "rgba(140, 224, 255, 0.34)";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "bold 9px Consolas, monospace";
        ctx.fillStyle = "rgba(156, 232, 255, 0.55)";
        ctx.textAlign = "center";
        ctx.fillText("CORNICE SHEARED", x + w * 0.5, y + 13);
        ctx.restore();
        return;
      }

      if (plat.grounded) {
        // Main glacial bedrock column
        const grad = ctx.createLinearGradient(x, y, x, y + 260);
        grad.addColorStop(0, "#3589bf");
        grad.addColorStop(0.24, "#17507e");
        grad.addColorStop(0.7, "#0a2a4a");
        grad.addColorStop(1, "#041222");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        // Crystalline ice facets
        ctx.fillStyle = "rgba(176, 235, 255, 0.11)";
        for (let fx = x + 18; fx < x + w - 34; fx += 64) {
          ctx.beginPath();
          ctx.moveTo(fx, y + 26);
          ctx.lineTo(fx + 26, y + 66);
          ctx.lineTo(fx + 8, y + 112);
          ctx.closePath();
          ctx.fill();
        }

        // Crisp cliff edge borders
        ctx.strokeStyle = "rgba(130, 218, 255, 0.35)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.lineTo(x, y + h);
        ctx.moveTo(x + w, y + 10);
        ctx.lineTo(x + w, y + h);
        ctx.stroke();
      } else {
        // Elevated floating frost-shelf with tapered icicle underside
        const shelfGrad = ctx.createLinearGradient(x, y, x, y + h);
        shelfGrad.addColorStop(0, "#4ba7dc");
        shelfGrad.addColorStop(1, "#144975");
        ctx.fillStyle = shelfGrad;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 7);
        ctx.fill();

        ctx.strokeStyle = "rgba(165, 233, 255, 0.5)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Thick sculpted snow cap with overhanging drifts
      ctx.fillStyle = "#eaf9ff";
      ctx.beginPath();
      ctx.roundRect(x - 2, y - 1, w + 4, 12, 5);
      ctx.fill();

      ctx.fillStyle = "#8ce0ff";
      ctx.fillRect(x, y + 10, w, 4);

      // Subtle snow drift scallops
      ctx.fillStyle = "#d9f4ff";
      for (let sx = x + 14; sx < x + w - 18; sx += 38) {
        ctx.beginPath();
        ctx.arc(sx, y + 12, 7, 0, Math.PI);
        ctx.fill();
      }

      if (plat.isCornice) {
        ctx.strokeStyle = plat.corniceWarning ? "#fde047" : "#9ce8ff";
        ctx.lineWidth = plat.corniceWarning ? 2 : 1.3;
        ctx.beginPath();
        ctx.roundRect(x - 2, y - 1, w + 4, h + 2, 6);
        ctx.stroke();
        if (plat.corniceWarning) {
          ctx.font = "bold 9px Consolas, monospace";
          ctx.fillStyle = "#fde047";
          ctx.textAlign = "center";
          ctx.fillText("SHEARING!", x + w * 0.5, y - 6);
        }
      }

      ctx.restore();
    }

    _drawFilamentLink(ctx, pa, kiln, time, isSelected) {
      const fColor = (CBP.CONFIG.FILAMENT_COLORS[pa.filamentColor] || CBP.CONFIG.FILAMENT_COLORS.blue).color;
      const isMatch = pa.filamentColor === kiln.targetColor;
      const startX = pa.x;
      const startY = pa.y - 26;
      const endX = kiln.x;
      const endY = kiln.y - 22;
      const laneOffset = (parseInt(pa.id.replace(/\D/g, ""), 10) || 1) * 14;
      const midY = Math.max(pa.y, kiln.y) + 34 + laneOffset;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Outer conduit sheath
      ctx.strokeStyle = isSelected ? "rgba(255, 255, 255, 0.36)" : "rgba(70, 134, 178, 0.32)";
      ctx.lineWidth = isSelected ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX, midY);
      ctx.lineTo(endX, midY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Outer glowing filament aura
      ctx.save();
      ctx.strokeStyle = fColor;
      ctx.globalAlpha = isSelected ? 0.28 : 0.14;
      ctx.lineWidth = isSelected ? 12 : 9;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX, midY);
      ctx.lineTo(endX, midY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.restore();

      // Inner colored filament transmission stream
      ctx.strokeStyle = fColor;
      ctx.lineWidth = isSelected ? 3 : 2.2;
      ctx.setLineDash(isMatch ? [14, 6] : [5, 7]);
      ctx.lineDashOffset = isMatch ? -time * 52 : -time * 24;
      ctx.stroke();
      ctx.setLineDash([]);

      // Traveling glowing filament energy pulse along the conduit
      const t = (time * (isMatch ? 0.72 : 0.4) + (laneOffset * 0.02)) % 1;
      const seg1 = Math.abs(midY - startY);
      const seg2 = Math.abs(endX - startX);
      const seg3 = Math.abs(endY - midY);
      const totalLen = seg1 + seg2 + seg3 || 1;
      let dist = t * totalLen;
      let px = startX;
      let py = startY;
      if (dist <= seg1) {
        py = startY + (midY - startY) * (dist / (seg1 || 1));
      } else if (dist <= seg1 + seg2) {
        dist -= seg1;
        px = startX + (endX - startX) * (dist / (seg2 || 1));
        py = midY;
      } else {
        dist -= seg1 + seg2;
        px = endX;
        py = midY + (endY - midY) * (dist / (seg3 || 1));
      }

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, isMatch ? 3.8 : 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fColor;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(px, py, isMatch ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawIceBridge(ctx, b, time) {
      const thermalTemp = b.displayTempC !== undefined ? b.displayTempC : b.tempC;
      const info = CBP.getThermalInfo(thermalTemp);
      const sag = b.collapsed ? 0 : (b.loadSag || 0);
      const drawX = b.x + b.shakeOffset;
      const drawY = b.y + b.fallY + sag * 0.65;

      ctx.save();

      // Abutment steel-and-ice brackets on platform lips
      ctx.fillStyle = "#1a4a73";
      ctx.strokeStyle = "#8ce0ff";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 4, b.y - 2, 8, b.height + 4);
      ctx.strokeRect(b.x - 4, b.y - 2, 8, b.height + 4);
      ctx.fillRect(b.x + b.width - 4, b.y - 2, 8, b.height + 4);
      ctx.strokeRect(b.x + b.width - 4, b.y - 2, 8, b.height + 4);

      if (info.melted) {
        // Melted bridge outline + rising thermal vapor
        ctx.strokeStyle = "rgba(251, 113, 133, 0.45)";
        ctx.setLineDash([7, 7]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(b.x + 6, b.y + 4, b.width - 12, b.height - 8, 5);
        ctx.stroke();
        ctx.setLineDash([]);

        // Rising vapor wisps
        for (let v = 0; v < 4; v++) {
          const phase = (time * 0.8 + v * 0.25) % 1;
          const vx = b.x + (b.width * (v + 1)) / 5 + Math.sin(time * 3.2 + v) * 9;
          const vy = b.y - phase * 38;
          ctx.fillStyle = "rgba(255, 166, 130, " + ((1 - phase) * 0.38).toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(vx, vy, 3.5 + phase * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return;
      }

      if (b.collapsed) {
        ctx.globalAlpha = Math.max(0, 1 - b.fallY / 210);
      }

      // Main frozen bridge arch / block span
      const grad = ctx.createLinearGradient(drawX, drawY, drawX, drawY + b.height);
      if (info.label === "SOLID ICE") {
        grad.addColorStop(0, "#dbf7ff");
        grad.addColorStop(0.45, "#69d4ff");
        grad.addColorStop(1, "#1e6fa6");
      } else if (info.label === "PACKED SNOW") {
        grad.addColorStop(0, "#effaff");
        grad.addColorStop(0.5, "#a7e3ff");
        grad.addColorStop(1, "#377fb0");
      } else {
        // Fragile slush
        grad.addColorStop(0, "#fef3c7");
        grad.addColorStop(0.48, "#fcd34d");
        grad.addColorStop(1, "#b45309");
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(drawX, drawY, b.width, b.height, 6);
      ctx.fill();

      // Animated crystalline frost sheen sweeping smoothly across solid/packed bridges
      if (!b.collapsed && info.label !== "FRAGILE SLUSH") {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(drawX, drawY, b.width, b.height, 6);
        ctx.clip();
        const sweep = ((time * 78 + b.x * 0.4) % (b.width + 80)) - 40;
        const sheen = ctx.createLinearGradient(drawX + sweep - 24, drawY, drawX + sweep + 24, drawY + b.height);
        sheen.addColorStop(0, "rgba(255, 255, 255, 0)");
        sheen.addColorStop(0.5, "rgba(225, 250, 255, 0.34)");
        sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = sheen;
        ctx.fillRect(drawX + sweep - 26, drawY, 52, b.height);
        ctx.restore();
      }

      // Segment joint facets along the ice bridge
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1.2;
      for (let sx = drawX + 26; sx < drawX + b.width - 18; sx += 30) {
        ctx.beginPath();
        ctx.moveTo(sx, drawY + 2);
        ctx.lineTo(sx - 6, drawY + b.height - 2);
        ctx.stroke();
      }

      // Animated melt droplets falling off warming Fragile Slush bridges
      if (!b.collapsed && info.label === "FRAGILE SLUSH") {
        ctx.fillStyle = "rgba(253, 224, 71, 0.65)";
        for (let d = 0; d < 3; d++) {
          const dropPhase = (time * 1.4 + d * 0.33 + (b.x % 7) * 0.1) % 1;
          const dx = drawX + b.width * (0.22 + d * 0.28);
          const dy = drawY + b.height + dropPhase * 22;
          ctx.globalAlpha = 1 - dropPhase;
          ctx.beginPath();
          ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = b.collapsed ? Math.max(0, 1 - b.fallY / 210) : 1;
      }

      // Cracks when integrity drops or when bridge is Fragile Slush
      if (b.integrity < 72 || info.label === "FRAGILE SLUSH") {
        ctx.strokeStyle = info.label === "FRAGILE SLUSH"
          ? "rgba(120, 38, 12, 0.72)"
          : "rgba(8, 38, 66, 0.72)";
        ctx.lineWidth = 1.7;
        const count = b.integrity < 35 ? 4 : 2;
        for (let c = 1; c <= count; c++) {
          const cx = drawX + (b.width / (count + 1)) * c;
          ctx.beginPath();
          ctx.moveTo(cx, drawY + 2);
          ctx.lineTo(cx - 5, drawY + 11);
          ctx.lineTo(cx + 4, drawY + b.height - 2);
          ctx.stroke();
        }
      }

      // Integrity micro-bar beneath bridge
      if (!b.collapsed && b.integrity < 99) {
        const ratio = CBP.clamp(b.integrity / 100, 0, 1);
        ctx.fillStyle = "rgba(4, 18, 34, 0.8)";
        ctx.fillRect(drawX + 12, drawY + b.height + 5, b.width - 24, 4);
        ctx.fillStyle = info.color;
        ctx.fillRect(drawX + 12, drawY + b.height + 5, (b.width - 24) * ratio, 4);
      }

      // Cryo-Pulse wave flash
      if (b.cryoFlash > 0) {
        const wave = 1 - b.cryoFlash;
        ctx.fillStyle = "rgba(180, 248, 255, " + (b.cryoFlash * 0.65).toFixed(2) + ")";
        ctx.beginPath();
        ctx.roundRect(drawX - 3, drawY - 3, b.width + 6, b.height + 6, 8);
        ctx.fill();
        ctx.strokeStyle = "rgba(107, 224, 255, " + (b.cryoFlash * 0.8).toFixed(2) + ")";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(drawX - wave * 12, drawY - wave * 8, b.width + wave * 24, b.height + wave * 16, 10);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawIceGate(ctx, g, time) {
      if (g.meltProgress >= 0.98) return;
      ctx.save();
      const visibleH = g.height * (1 - g.meltProgress);
      const topY = g.y + g.height - visibleH;

      const grad = ctx.createLinearGradient(g.x, topY, g.x + g.width, g.y + g.height);
      grad.addColorStop(0, "rgba(210, 247, 255, 0.92)");
      grad.addColorStop(0.5, "rgba(86, 204, 242, 0.82)");
      grad.addColorStop(1, "rgba(22, 92, 146, 0.92)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(g.x, topY, g.width, visibleH, 5);
      ctx.fill();

      ctx.strokeStyle = "#e6f8ff";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Crystalline lock emblem in center
      if (visibleH > 32) {
        const cy = topY + visibleH * 0.5;
        const pulse = 0.7 + 0.3 * Math.sin(time * 3);
        ctx.fillStyle = "rgba(230, 248, 255, " + pulse.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(g.x + g.width * 0.5, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFrostBlock(ctx, fb) {
      ctx.save();

      // Patrol track indicator for moving snow obstacles
      if (fb.vx) {
        ctx.strokeStyle = "rgba(140, 224, 255, 0.38)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(fb.minX, fb.y + fb.height + 2);
        ctx.lineTo(fb.maxX + fb.width, fb.y + fb.height + 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const grad = ctx.createLinearGradient(fb.x, fb.y, fb.x + fb.width, fb.y + fb.height);
      grad.addColorStop(0, fb.vx ? "#e6faff" : "#d4f6ff");
      grad.addColorStop(0.5, fb.vx ? "#38bdf8" : "#6acff5");
      grad.addColorStop(1, "#1e6394");
      ctx.fillStyle = grad;
      ctx.strokeStyle = fb.vx ? "#9ce8ff" : "#eaf9ff";
      ctx.lineWidth = fb.vx ? 1.8 : 1.5;

      ctx.beginPath();
      ctx.moveTo(fb.x + 2, fb.y + fb.height);
      ctx.lineTo(fb.x, fb.y + 8);
      ctx.lineTo(fb.x + fb.width * 0.45, fb.y);
      ctx.lineTo(fb.x + fb.width, fb.y + 7);
      ctx.lineTo(fb.x + fb.width - 2, fb.y + fb.height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Internal facet highlight
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(fb.x + fb.width * 0.45, fb.y + 2);
      ctx.lineTo(fb.x + fb.width * 0.55, fb.y + fb.height - 3);
      ctx.stroke();
      ctx.restore();
    }

    _drawIceHazard(ctx, ih, time) {
      ctx.save();

      // Patrol track along platform
      ctx.strokeStyle = "rgba(251, 113, 133, 0.38)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(ih.minX, ih.y + ih.height + 1);
      ctx.lineTo(ih.maxX + ih.width, ih.y + ih.height + 1);
      ctx.stroke();
      ctx.setLineDash([]);

      // Danger aura
      const pulse = 0.5 + 0.3 * Math.sin(time * 7);
      ctx.fillStyle = "rgba(251, 113, 133, " + (pulse * 0.3).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(ih.x + ih.width * 0.5, ih.y + ih.height * 0.5, 20, 0, Math.PI * 2);
      ctx.fill();

      // Twin sharp crystalline ice spikes
      const grad = ctx.createLinearGradient(ih.x, ih.y, ih.x, ih.y + ih.height);
      grad.addColorStop(0, "#ffe4e6");
      grad.addColorStop(0.55, "#fb7185");
      grad.addColorStop(1, "#881337");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#fff1f2";
      ctx.lineWidth = 1.4;

      ctx.beginPath();
      ctx.moveTo(ih.x, ih.y + ih.height);
      ctx.lineTo(ih.x + ih.width * 0.28, ih.y);
      ctx.lineTo(ih.x + ih.width * 0.5, ih.y + ih.height * 0.55);
      ctx.lineTo(ih.x + ih.width * 0.74, ih.y + 2);
      ctx.lineTo(ih.x + ih.width, ih.y + ih.height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    _getKilnFogVisibility(state, kiln) {
      if (!state.level || !state.level.hasDriftingFog) return 1;
      const density = CBP.clamp(state.fogDensity || 0, 0, 1);
      let vis = Math.max(0.14, 1 - density * 0.88);
      // Player proximity or active pyrometer scan pierces the fog locally
      if (state.player) {
        const px = state.player.x + state.player.width * 0.5;
        const py = state.player.y + state.player.height * 0.5;
        const distPlayer = Math.hypot(px - kiln.x, py - (kiln.y - 36));
        if (distPlayer < 135) {
          vis = Math.max(vis, 1 - (distPlayer / 135) * 0.45);
        }
      }
      if (state.pyrometerAim && state.pyrometerAim.scanning) {
        const distBeam = Math.hypot(state.pyrometerAim.hitX - kiln.x, state.pyrometerAim.hitY - (kiln.y - 36));
        if (distBeam < 145) {
          vis = 1;
        }
      }
      return CBP.clamp(vis, 0.14, 1);
    }

    _drawDriftingFog(ctx, state, W, H) {
      const density = CBP.clamp(state.fogDensity || 0, 0, 1);
      if (density <= 0.02) return;
      ctx.save();

      // Layered atmospheric icy haze wash with gentle horizontal shimmer
      const bandShift = Math.sin(state.time * 0.45) * 18;
      ctx.fillStyle = "rgba(186, 230, 253, " + (density * 0.2).toFixed(3) + ")";
      ctx.fillRect(0, 240, W, H - 240);

      // Counter-drifting fog banks across platforms & kiln zones
      for (let i = 0; i < 7; i++) {
        const dir = i % 2 === 0 ? 1 : -0.65;
        const speed = (24 + (i % 3) * 16) * dir;
        const bankW = 340 + (i % 2) * 150;
        const span = W + bankW * 1.4;
        const rawX = (state.time * speed + i * 215 + bandShift * (i % 2 === 0 ? 1 : -1)) % span;
        const bx = (rawX < 0 ? rawX + span : rawX) - bankW * 0.7;
        const by = 305 + (i % 4) * 76 + Math.sin(state.time * (0.7 + (i % 3) * 0.25) + i * 1.3) * 16;

        const grad = ctx.createRadialGradient(bx + bankW * 0.5, by, 18, bx + bankW * 0.5, by, bankW * 0.52);
        grad.addColorStop(0, "rgba(222, 246, 255, " + (density * 0.52).toFixed(3) + ")");
        grad.addColorStop(0.55, "rgba(165, 218, 245, " + (density * 0.26).toFixed(3) + ")");
        grad.addColorStop(1, "rgba(165, 218, 245, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(bx + bankW * 0.5, by, bankW * 0.52, 86, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fast translucent wind streaks gliding through heavy blizzard fog
      if (density > 0.25) {
        ctx.strokeStyle = "rgba(226, 247, 255, " + (density * 0.16).toFixed(3) + ")";
        ctx.lineWidth = 1.6;
        for (let s = 0; s < 5; s++) {
          const sx = ((state.time * (210 + s * 35) + s * 280) % (W + 260)) - 220;
          const sy = 290 + s * 82 + Math.sin(state.time * 1.8 + s) * 10;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 160, sy + 9);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawKilnStation(ctx, k, time, fogVisibility) {
      const targetVis = fogVisibility !== undefined ? fogVisibility : 1;
      ctx.save();
      const x = k.x;
      const y = k.y;
      const targetSpec = CBP.CONFIG.FILAMENT_COLORS[k.targetColor] || CBP.CONFIG.FILAMENT_COLORS.blue;
      const isRegulated = k.status === "REGULATED";
      const isMismatch = k.status === "MISMATCH";
      const isSeqLocked = k.status === "SEQ_LOCKED";
      const tempC = k.tempC !== undefined ? k.tempC : 24;
      const displayTempC = k.displayTempC !== undefined ? k.displayTempC : tempC;
      const tempState = CBP.getKilnTempState(tempC);
      const displayRatio = CBP.clamp(displayTempC / CBP.CONFIG.KILN_MAX_TEMP, 0, 1);
      const pulse = 0.5 + 0.5 * Math.sin(time * (tempState.isCritical ? 8.5 : isRegulated ? 2.6 : 4.6));

      // Glowing kiln thermal aura & platform light spill (lightweight radial halo)
      if (!isSeqLocked) {
        const glowColor = isRegulated
          ? "rgba(56, 189, 248, " + (0.2 + pulse * 0.14).toFixed(3) + ")"
          : tempState.isCritical
            ? "rgba(251, 113, 133, " + (0.34 + pulse * 0.24).toFixed(3) + ")"
            : "rgba(255, 168, 76, " + (0.24 + pulse * 0.16).toFixed(3) + ")";
        const aura = ctx.createRadialGradient(x, y - 22, 6, x, y - 22, 54 + pulse * 8);
        aura.addColorStop(0, glowColor);
        aura.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(x, y - 22, 62, 0, Math.PI * 2);
        ctx.fill();

        // Warm/cool reflection spill along snow deck beneath kiln
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.ellipse(x, y + 1, 34 + pulse * 6, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chimney exhaust stack
      ctx.fillStyle = "#1c354d";
      ctx.strokeStyle = "#76b0d6";
      ctx.lineWidth = 1.4;
      ctx.fillRect(x + 8, y - 66, 11, 24);
      ctx.strokeRect(x + 8, y - 66, 11, 24);

      // Heat shimmer / warning smoke or gentle cryo vapor from chimney
      if (!isSeqLocked) {
        for (let p = 0; p < 3; p++) {
          const offset = (time * (isRegulated ? 16 : 22 + displayRatio * 28) + p * 14) % 36;
          const puffAlpha = Math.max(0, (isRegulated ? 0.32 : 0.62) - offset / 40);
          ctx.fillStyle = isRegulated
            ? "rgba(156, 236, 255, " + puffAlpha.toFixed(2) + ")"
            : tempState.isCritical
              ? "rgba(255, 110, 110, " + puffAlpha.toFixed(2) + ")"
              : "rgba(255, 200, 130, " + puffAlpha.toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(x + 13.5 + Math.sin(time * 4 + p) * 3, y - 70 - offset, 3.6 + offset * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Heavy frost-steel kiln housing
      const bodyGrad = ctx.createLinearGradient(x - 25, y - 48, x + 25, y);
      bodyGrad.addColorStop(0, "#35587a");
      bodyGrad.addColorStop(1, "#18314a");
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = tempState.color;
      ctx.lineWidth = tempState.isCritical ? 2.4 : 2;
      ctx.beginPath();
      ctx.roundRect(x - 25, y - 48, 50, 48, 7);
      ctx.fill();
      ctx.stroke();

      // Insulated roof cap
      ctx.fillStyle = "#dff6ff";
      ctx.beginPath();
      ctx.roundRect(x - 27, y - 52, 54, 7, 4);
      ctx.fill();

      // Glowing inner furnace chamber with luminous core flicker
      const chamberGrad = ctx.createRadialGradient(x - 3, y - 13, 1, x - 3, y - 13, 14);
      if (isRegulated) {
        chamberGrad.addColorStop(0, "#e0f7ff");
        chamberGrad.addColorStop(0.55, "#38bdf8");
        chamberGrad.addColorStop(1, "#0c4a6e");
      } else if (tempState.isCritical) {
        chamberGrad.addColorStop(0, "#fff1f2");
        chamberGrad.addColorStop(0.55, "#fb7185");
        chamberGrad.addColorStop(1, "#881337");
      } else {
        chamberGrad.addColorStop(0, "#fef9c3");
        chamberGrad.addColorStop(0.55, "#ff9b42");
        chamberGrad.addColorStop(1, "#7c2d12");
      }
      ctx.fillStyle = chamberGrad;
      ctx.beginPath();
      ctx.arc(x - 3, y - 18, 10.5, Math.PI, 0);
      ctx.lineTo(x + 7.5, y - 5);
      ctx.lineTo(x - 13.5, y - 5);
      ctx.closePath();
      ctx.fill();

      // Target Color Jewel Emblem with subtle pulsing beacon ring (fades in fog)
      ctx.save();
      ctx.globalAlpha = targetVis;
      ctx.strokeStyle = targetSpec.color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x + 14, y - 22, 8.2 + pulse * 1.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = targetSpec.color;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + 14, y - 22, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Kiln Temperature bar beneath roof (uses smooth displayRatio) with Max Safe marker
      ctx.fillStyle = "rgba(4, 16, 30, 0.85)";
      ctx.fillRect(x - 19, y - 41, 38, 5);
      ctx.fillStyle = tempState.color;
      ctx.fillRect(x - 19, y - 41, 38 * displayRatio, 5);
      const safeX = x - 19 + 38 * (CBP.CONFIG.KILN_MAX_SAFE_TEMP / CBP.CONFIG.KILN_MAX_TEMP);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(safeX, y - 42, 1.5, 7);

      // Clear Target Color + Temperature State placard above Kiln (obscured gradually by fog)
      const badgeW = 104;
      const badgeH = 34;
      const badgeY = y - 92;
      ctx.fillStyle = "rgba(4, 18, 34, 0.92)";
      ctx.strokeStyle = tempState.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - badgeW * 0.5, badgeY, badgeW, badgeH, 7);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.font = "bold 10px Consolas, monospace";
      ctx.save();
      ctx.globalAlpha = targetVis;
      ctx.fillStyle = targetSpec.color;
      ctx.fillText(k.label + " • " + targetSpec.badge, x, badgeY + 11);
      ctx.restore();
      if (targetVis < 0.35) {
        ctx.fillStyle = "rgba(180, 224, 245, 0.72)";
        ctx.fillText(k.label + " • [FOG]", x, badgeY + 11);
      }

      ctx.font = "bold 9px Consolas, monospace";
      if (isSeqLocked) {
        ctx.fillStyle = "#9bc5de";
        ctx.fillText("LOCK: WAIT " + k.requiredPrevKilnId, x, badgeY + 25);
      } else {
        ctx.fillStyle = tempState.color;
        const matchIcon = isRegulated ? "✓ " : isMismatch ? "✕ " : "! ";
        ctx.fillText(matchIcon + Math.round(displayTempC) + "°C " + tempState.label, x, badgeY + 25);
      }

      ctx.restore();
    }

    _drawPyrometerAssembly(ctx, pa, bridge, time, isSelected) {
      if (!bridge) return;
      ctx.save();
      const x = pa.x;
      const y = pa.y;
      const info = CBP.getThermalInfo(bridge.tempC);
      const filament = CBP.CONFIG.FILAMENT_COLORS[pa.filamentColor || "blue"] || CBP.CONFIG.FILAMENT_COLORS.blue;

      // Selection halo
      if (isSelected) {
        const pulse = 0.65 + 0.35 * Math.sin(time * 5);
        ctx.strokeStyle = filament.color;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(x, y - 24, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (pa.calibrationFlash > 0) {
        ctx.strokeStyle = filament.color;
        ctx.globalAlpha = pa.calibrationFlash;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y - 28, 30 + (1 - pa.calibrationFlash) * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (pa.errorFlash > 0) {
        ctx.strokeStyle = "#fb7185";
        ctx.globalAlpha = pa.errorFlash;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y - 28, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Anchored tripod pedestal
      ctx.strokeStyle = isSelected ? "#d6f5ff" : "#82cbe8";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - 9, y);
      ctx.lineTo(x, y - 28);
      ctx.lineTo(x + 9, y);
      ctx.stroke();

      // Central sensor housing
      const headX = x;
      const headY = y - 32;
      const targetX = bridge.x + bridge.width * 0.5 + Math.sin(time * 1.4 + pa.scanPhase) * (bridge.width * 0.24);
      const targetY = bridge.y + 8;
      const angle = Math.atan2(targetY - headY, targetX - headX);

      // Sweeping optical IR laser onto the crevasse bridge using active filament color
      const beamGrad = ctx.createLinearGradient(headX, headY, targetX, targetY);
      beamGrad.addColorStop(0, filament.color);
      beamGrad.addColorStop(1, info.color);
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = isSelected ? 2.2 : 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Laser reticle spot on bridge
      ctx.fillStyle = info.color;
      ctx.beginPath();
      ctx.arc(targetX, targetY, isSelected ? 4.4 : 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Rotated optical pyrometer barrel with glowing internal filament window
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(angle);
      ctx.fillStyle = "#163d5e";
      ctx.strokeStyle = isSelected ? "#ffffff" : "#a5e8ff";
      ctx.lineWidth = isSelected ? 1.8 : 1.4;
      ctx.beginPath();
      ctx.roundRect(-8, -5, 22, 10, 3);
      ctx.fill();
      ctx.stroke();
      // Pulsing internal filament core inside barrel
      const filPulse = 0.7 + 0.3 * Math.sin(time * 6.5);
      ctx.fillStyle = filament.color;
      ctx.globalAlpha = filPulse;
      ctx.fillRect(-3, -2.2, 10, 4.4);
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(14, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Assembly ID + routed Kiln tag
      ctx.font = "bold 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = isSelected ? "#ffffff" : filament.color;
      const lockSuffix = pa.lockedColor ? " [FIXED]" : "";
      ctx.fillText(pa.id + "→" + pa.connectedKilnId + lockSuffix, x, y - 50);

      // Mounted live Pyrometer Telemetry Gauge above the bridge
      const cardX = bridge.x + bridge.width * 0.5;
      const cardY = bridge.y - 26;
      ctx.fillStyle = "rgba(4, 18, 34, 0.88)";
      ctx.strokeStyle = isSelected ? filament.color : info.color;
      ctx.lineWidth = isSelected ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.roundRect(cardX - 48, cardY - 22, 96, 28, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = info.color;
      ctx.font = "bold 11px Consolas, monospace";
      ctx.fillText(bridge.tempC.toFixed(1) + "°C", cardX, cardY - 10);
      ctx.font = "9px Consolas, monospace";
      ctx.fillStyle = "#d9f4ff";
      ctx.fillText(info.label, cardX, cardY + 1);

      ctx.restore();
    }

    _drawFragileCore(ctx, c, linkedKiln, time) {
      const melt = CBP.clamp(c.meltProgress || 0, 0, 100);
      const threatened = melt > 2 || (linkedKiln && linkedKiln.status !== "REGULATED");
      const shakeX = melt > 25 ? Math.sin(time * 52 + c.x) * 1.4 : 0;
      const bobY = c.y + Math.sin(time * 2.8 + c.bobPhase) * 5;
      ctx.save();

      // Outer protection / thermal stress aura
      const aura = ctx.createRadialGradient(c.x + shakeX, bobY, 3, c.x + shakeX, bobY, 32);
      if (melt > 35) {
        aura.addColorStop(0, "rgba(255, 168, 130, 0.85)");
        aura.addColorStop(0.55, "rgba(251, 113, 133, 0.34)");
        aura.addColorStop(1, "rgba(251, 113, 133, 0)");
      } else {
        aura.addColorStop(0, "rgba(184, 248, 255, 0.85)");
        aura.addColorStop(0.55, "rgba(86, 204, 242, 0.28)");
        aura.addColorStop(1, "rgba(86, 204, 242, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(c.x + shakeX, bobY, 32, 0, Math.PI * 2);
      ctx.fill();

      // Rotating fragile containment rings
      ctx.save();
      ctx.translate(c.x + shakeX, bobY);
      ctx.rotate(time * 0.9 + c.bobPhase);
      ctx.strokeStyle = melt > 35 ? "rgba(253, 164, 175, 0.85)" : "rgba(184, 245, 255, 0.72)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-time * 1.6);
      ctx.strokeStyle = melt > 35 ? "rgba(253, 224, 71, 0.75)" : "rgba(120, 224, 255, 0.55)";
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Melt meter progress arc + pulsing warning beacon ring
      if (melt > 1) {
        ctx.strokeStyle = melt > 60 ? "#fb7185" : "#fde047";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, 22, -Math.PI * 0.5, -Math.PI * 0.5 + (Math.PI * 2 * (melt / 100)));
        ctx.stroke();

        if (melt > 30) {
          const warnR = 24 + ((time * 26) % 16);
          const warnA = Math.max(0, 0.75 - ((warnR - 24) / 16) * 0.75);
          ctx.strokeStyle = "rgba(251, 113, 133, " + warnA.toFixed(2) + ")";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, warnR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Faceted crystalline glowing core
      ctx.fillStyle = melt > 50 ? "#ffd0b8" : "#c8f8ff";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hairline fracture glint
      ctx.strokeStyle = melt > 40 ? "#fb7185" : "#38bdf8";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-3, -4);
      ctx.lineTo(1, 0);
      ctx.lineTo(-2, 5);
      ctx.stroke();
      ctx.restore();

      // Protection / Melt threshold label above core
      const coreTemp = c.tempC !== undefined ? c.tempC : 20;
      ctx.font = "bold 9px Consolas, monospace";
      ctx.textAlign = "center";
      if (melt > 5) {
        const flash = melt > 45 ? 0.6 + 0.4 * Math.sin(time * 9) : 1;
        ctx.globalAlpha = flash;
        ctx.fillStyle = melt > 55 ? "#fb7185" : "#fde047";
        const warnTag = melt > 55 ? "MELT WARNING! " : "HEATING ";
        ctx.fillText(warnTag + Math.round(coreTemp) + "°C / " + CBP.CONFIG.CORE_MELT_THRESHOLD + "°C", c.x, bobY - 27);
      } else if (!threatened && linkedKiln) {
        ctx.fillStyle = "#6ee7b7";
        ctx.fillText("SHIELDED (" + linkedKiln.label + ")", c.x, bobY - 24);
      } else if (linkedKiln) {
        ctx.fillStyle = "#fde68a";
        ctx.fillText("LINK: " + linkedKiln.label, c.x, bobY - 24);
      }

      ctx.restore();
    }

    _drawExitBeacon(ctx, beacon, coresDone, kilnsDone, time) {
      const unlocked = coresDone && kilnsDone;
      ctx.save();
      const x = beacon.x;
      const y = beacon.y;

      // Skyward beacon column when unlocked
      if (unlocked) {
        const beam = ctx.createLinearGradient(0, y - 220, 0, y);
        beam.addColorStop(0, "rgba(107, 224, 255, 0)");
        beam.addColorStop(1, "rgba(107, 224, 255, 0.34)");
        ctx.fillStyle = beam;
        ctx.fillRect(x - 16, y - 220, 32, 220);
      }

      // Pedestal & mast
      ctx.fillStyle = "#17466e";
      ctx.strokeStyle = "#8ce0ff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x - 18, y - 14, 36, 14, 4);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#bfefff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x, y - 74);
      ctx.stroke();

      const orbColor = unlocked ? "#4de3ff" : "#5e86a6";
      const radius = unlocked ? 7 + Math.sin(time * 5) * 1.6 : 5.5;
      ctx.fillStyle = orbColor;
      ctx.beginPath();
      ctx.arc(x, y - 78, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "bold 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = unlocked ? "#e6f8ff" : "#8fb8d4";
      const label = unlocked ? "EXIT READY" : !kilnsDone ? "REGULATE KILNS" : "COLLECT CORES";
      ctx.fillText(label, x, y - 94);
      ctx.restore();
    }

    _drawTutorialGuide(ctx, level, W, time, alpha) {
      const kiln = level.kilns[0];
      const core = level.cores[0];
      const regulated = kiln && kiln.status === "REGULATED";
      const coreCollected = core && core.collected;

      let stepTitle = "";
      let stepLine = "";
      let accent = "#38bdf8";

      if (!regulated) {
        stepTitle = "STEP 1 OF 3  •  MATCH FILAMENT TO TARGET INDICATOR";
        stepLine = "Kiln K1 targets BLUE, but PA1 is set to RED. Click Blue [2] below (or press 2) to match and regulate temperature!";
        accent = "#fde047";
      } else if (!coreCollected) {
        stepTitle = "STEP 2 OF 3  •  KILN REGULATED — PROTECT & COLLECT CORE";
        stepLine = "Kiln K1 is SAFE (22°C)! Move right [D / →] across the ice bridge to collect Fragile Core C1.";
        accent = "#34d399";
      } else {
        stepTitle = "STEP 3 OF 3  •  REACH THE EXIT BEACON";
        stepLine = "Core C1 is safe and Kiln K1 is regulated! Step onto the glowing Exit Beacon to win Level 1.";
        accent = "#4de3ff";
      }

      ctx.save();
      ctx.globalAlpha = alpha !== undefined ? alpha : 1;
      const boxW = 720;
      const boxH = 58;
      const boxX = (W - boxW) * 0.5;
      const boxY = 104;

      ctx.fillStyle = "rgba(5, 22, 40, 0.86)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.font = "bold 11px Consolas, monospace";
      ctx.fillStyle = accent;
      ctx.fillText(stepTitle, W * 0.5, boxY + 21);

      ctx.font = "13px Segoe UI, sans-serif";
      ctx.fillStyle = "#e6f8ff";
      ctx.fillText(stepLine, W * 0.5, boxY + 43);

      // Gentle pulsing indicator pointing to Kiln K1 target placard during Step 1
      if (!regulated && kiln) {
        const bob = Math.sin(time * 4.5) * 4;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(kiln.x, kiln.y - 122 + bob);
        ctx.lineTo(kiln.x, kiln.y - 102 + bob);
        ctx.lineTo(kiln.x - 6, kiln.y - 109 + bob);
        ctx.moveTo(kiln.x, kiln.y - 102 + bob);
        ctx.lineTo(kiln.x + 6, kiln.y - 109 + bob);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawPlayer(ctx, p, pyro) {
      ctx.save();
      const centerX = p.x + p.width * 0.5;
      const bottomY = p.y + p.height;
      const h = p.smoothHeight || (p.crouching ? CBP.CONFIG.PLAYER_CROUCH_HEIGHT : CBP.CONFIG.PLAYER_HEIGHT);
      const sx = p.scaleX || 1;
      const sy = p.scaleY || 1;
      const breathBob = p.onGround && Math.abs(p.vx) <= 20 ? Math.sin(p.breathPhase || 0) * 1.1 : 0;

      // Ground contact shadow beneath boots
      if (p.onGround) {
        ctx.fillStyle = "rgba(2, 12, 24, 0.34)";
        ctx.beginPath();
        ctx.ellipse(centerX, bottomY + 1, 13 * sx, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Transform around feet pivot for squash/stretch and forward momentum lean
      ctx.translate(centerX, bottomY);
      ctx.rotate(p.tilt || 0);
      ctx.scale(sx, sy);

      const topY = -h + breathBob;

      // Flowing alpine scarf trailing behind backpack
      const scarfDir = p.facing >= 0 ? -1 : 1;
      const wave = Math.sin(p.scarfWave || 0) * (2.5 + Math.min(4.5, Math.abs(p.vx) * 0.02));
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(scarfDir * 4, topY + 14);
      ctx.quadraticCurveTo(scarfDir * 14, topY + 15 + wave * 0.6, scarfDir * 21, topY + 19 + wave);
      ctx.stroke();

      // Backpack cryo-tank with luminous fluid bar
      const packX = p.facing >= 0 ? -14 : 6;
      ctx.fillStyle = "#164e7a";
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(packX, topY + 12, 8, h - 22, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4de3ff";
      ctx.fillRect(packX + 2, topY + 15, 4, Math.max(4, h - 29));

      // Alpine parka torso
      ctx.fillStyle = p.crouching ? "#1c74b0" : "#2596de";
      ctx.strokeStyle = "#dff6ff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-10, topY + 12, 20, h - 18, 6);
      ctx.fill();
      ctx.stroke();

      // Hood & snow goggles with subtle visor glint
      ctx.fillStyle = "#eaf9ff";
      ctx.beginPath();
      ctx.arc(0, topY + 9, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#082947";
      const goggleX = p.facing >= 0 ? 1 : -9;
      ctx.beginPath();
      ctx.roundRect(goggleX, topY + 5, 8.5, 5, 2);
      ctx.fill();
      ctx.fillStyle = "rgba(156, 236, 255, 0.72)";
      ctx.fillRect(goggleX + (p.facing >= 0 ? 4.5 : 1.5), topY + 6, 2.5, 1.8);

      // Articulated boots (smooth run stride on ground, tucked jump pose in air)
      ctx.fillStyle = "#0a2540";
      const moving = Math.abs(p.vx) > 20;
      const stride = p.onGround && moving ? Math.sin(p.walkCycle) * 4.5 : 0;
      const liftA = p.onGround && moving ? Math.max(0, Math.cos(p.walkCycle)) * 2.5 : !p.onGround ? (p.vy < 0 ? 3 : 1.5) : 0;
      const liftB = p.onGround && moving ? Math.max(0, -Math.cos(p.walkCycle)) * 2.5 : !p.onGround ? (p.vy < 0 ? 1.5 : 3) : 0;
      ctx.beginPath();
      ctx.roundRect(-9 + stride, -7 - liftA, 7, 7, 2);
      ctx.roundRect(2 - stride, -7 - liftB, 7, 7, 2);
      ctx.fill();

      ctx.restore();

      // Handheld Pyrometer scanner (drawn in world coordinates matching aim raycast)
      if (pyro) {
        ctx.save();
        ctx.translate(pyro.originX, pyro.originY);
        ctx.rotate(pyro.aimAngle);
        ctx.fillStyle = "#0b2e4d";
        ctx.strokeStyle = "#8ce0ff";
        ctx.lineWidth = 1.4;
        ctx.fillRect(0, -3, 15, 6);
        ctx.strokeRect(0, -3, 15, 6);
        ctx.fillStyle = pyro.scanning ? "#6be0ff" : "#407ba3";
        ctx.fillRect(13, -1.8, 3.5, 3.6);
        ctx.restore();
      }
    }

    _drawHandheldBeam(ctx, x1, y1, x2, y2, hasHit, color) {
      ctx.save();
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, "rgba(156, 232, 255, 0.72)");
      grad.addColorStop(1, hasHit ? color : "rgba(107, 224, 255, 0.14)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = hasHit ? 2.6 : 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (hasHit) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x2, y2, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawCoreMeltVignette(ctx, W, H, maxMelt, time) {
      const intensity = CBP.clamp((maxMelt - 35) / 65, 0, 1);
      const pulse = 0.55 + 0.45 * Math.sin(time * 7);
      const alpha = intensity * pulse * 0.14;
      ctx.save();
      ctx.strokeStyle = "rgba(251, 113, 133, " + alpha.toFixed(3) + ")";
      ctx.lineWidth = 22;
      ctx.strokeRect(11, 11, W - 22, H - 22);
      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        ctx.save();
        ctx.globalAlpha = CBP.clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        if (pt.shape === "shard") {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot || 0);
          const s = pt.size * 0.7;
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.4);
          ctx.lineTo(s, 0);
          ctx.lineTo(0, s * 1.4);
          ctx.lineTo(-s, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawSnow(ctx, time) {
      ctx.save();
      ctx.fillStyle = "#e8f8ff";
      const t = time || 0;
      for (let i = 0; i < this.snowflakes.length; i++) {
        const s = this.snowflakes[i];
        const twinkle = s.layer === 2 ? 0.85 + 0.15 * Math.sin(t * 3 + s.phase) : 1;
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.layer === 2) {
          ctx.globalAlpha = s.alpha * 0.25;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawPuzzleHud(ctx, state, W) {
      const cfg = CBP.CONFIG;
      const level = state.level;
      const collected = level.cores.filter((c) => c.collected).length;
      const totalCores = level.cores.length;
      const regulatedCount = level.kilns.filter((k) => k.status === "REGULATED").length;
      const totalKilns = level.kilns.length;
      const peakTemp = level.kilns.reduce((max, k) => Math.max(max, k.displayTempC !== undefined ? k.displayTempC : (k.tempC || 0)), 0);
      const peakState = CBP.getKilnTempState(peakTemp);

      // Compute Core Health / Safety Status across remaining uncollected cores (smoothed)
      const activeCores = level.cores.filter((c) => !c.collected);
      const maxMelt = activeCores.reduce((max, c) => Math.max(max, c.displayMeltProgress !== undefined ? c.displayMeltProgress : (c.meltProgress || 0)), 0);
      const coreSafetyPct = Math.max(0, Math.round(100 - maxMelt));
      const coreSafetyLabel = activeCores.length === 0
        ? "SECURED"
        : coreSafetyPct >= 85
          ? "SAFE"
          : coreSafetyPct >= 45
            ? "WARMING"
            : "CRITICAL";
      const coreSafetyColor = activeCores.length === 0
        ? "#4de3ff"
        : coreSafetyPct >= 85
          ? "#34d399"
          : coreSafetyPct >= 45
            ? "#fde047"
            : "#fb7185";

      ctx.save();

      // 1. LEFT CARD (x: 16..352) — Current Level, Countdown Timer & Core Safety Status
      ctx.fillStyle = "rgba(5, 21, 39, 0.86)";
      ctx.strokeStyle = "rgba(135, 222, 255, 0.36)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(16, 12, 336, 80, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = "bold 11px Consolas, monospace";
      ctx.fillStyle = "#8ce0ff";
      ctx.textAlign = "left";
      ctx.fillText("LEVEL " + (level.index + 1) + "/" + cfg.TOTAL_LEVELS + " • " + (level.shortName || level.title), 30, 31);

      // Countdown Timer
      const secsLeft = Math.max(0, Math.ceil(state.timeRemainingSec || 0));
      const mins = Math.floor(secsLeft / 60);
      const rem = secsLeft % 60;
      const timeStr = mins + ":" + (rem < 10 ? "0" : "") + rem;
      ctx.font = "bold 13px Consolas, monospace";
      ctx.fillStyle = secsLeft <= 15 ? "#fb7185" : secsLeft <= 30 ? "#fde047" : "#e6f8ff";
      ctx.fillText("TIME " + timeStr, 30, 52);

      // Cores collected + Core Safety Status
      ctx.fillStyle = coreSafetyColor;
      ctx.fillText("CORE " + collected + "/" + totalCores + " • " + coreSafetyPct + "% " + coreSafetyLabel, 126, 52);

      // Core safety progress bar / extra hazard telemetry line
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.fillRect(30, 62, 118, 6);
      ctx.fillStyle = coreSafetyColor;
      ctx.fillRect(30, 62, 118 * (coreSafetyPct / 100), 6);

      ctx.font = "10px Consolas, monospace";
      if (level.maxMistakes) {
        const leftTries = Math.max(0, level.maxMistakes - (state.mistakesUsed || 0));
        ctx.fillStyle = leftTries <= 1 ? "#fb7185" : leftTries <= 2 ? "#fde047" : "#9ce8ff";
        ctx.fillText("TRIES: " + leftTries + "/" + level.maxMistakes + " • SEQ K1→K3", 158, 70);
      } else if (level.hasDriftingFog) {
        ctx.fillStyle = "#bae6fd";
        ctx.fillText("FOG: " + Math.round((state.fogDensity || 0) * 100) + "% • SAFE ≤" + cfg.KILN_MAX_SAFE_TEMP + "°C", 158, 70);
      } else {
        ctx.fillStyle = "#9bc5de";
        ctx.fillText("MELT LIMIT: " + cfg.CORE_MELT_THRESHOLD + "°C", 158, 70);
      }

      // 2. CENTER CARD (x: 364..856) — Kiln Temperature Meters & Target Indicators
      const count = level.kilns.length;
      const centerW = 492;
      const centerX = 364;
      ctx.fillStyle = "rgba(5, 21, 39, 0.86)";
      ctx.strokeStyle = peakState.isCritical ? "rgba(251, 113, 133, 0.72)" : "rgba(135, 222, 255, 0.36)";
      ctx.beginPath();
      ctx.roundRect(centerX, 12, centerW, 80, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.font = "bold 10px Consolas, monospace";
      ctx.fillStyle = "#8ce0ff";
      ctx.fillText("KILN TEMP METERS & TARGET INDICATORS", centerX + 14, 28);

      ctx.textAlign = "right";
      ctx.fillStyle = peakState.color;
      ctx.fillText("PEAK: " + Math.round(peakTemp) + "°C [" + peakState.label + "]", centerX + centerW - 14, 28);

      const slotGap = count >= 5 ? 8 : 12;
      const usableW = centerW - 28 - slotGap * (count - 1);
      const meterW = usableW / Math.max(1, count);

      level.kilns.forEach((k, idx) => {
        const mx = centerX + 14 + idx * (meterW + slotGap);
        const my = 36;
        const dispTemp = k.displayTempC !== undefined ? k.displayTempC : k.tempC;
        const tState = CBP.getKilnTempState(dispTemp);
        const tSpec = cfg.FILAMENT_COLORS[k.targetColor] || cfg.FILAMENT_COLORS.blue;
        const ratio = CBP.clamp(dispTemp / cfg.KILN_MAX_TEMP, 0, 1);
        const safeRatio = cfg.KILN_MAX_SAFE_TEMP / cfg.KILN_MAX_TEMP;
        const hudVis = this._getKilnFogVisibility(state, k);

        // Target indicator badge (fades in fog)
        ctx.save();
        ctx.globalAlpha = hudVis;
        ctx.fillStyle = tSpec.color;
        ctx.beginPath();
        ctx.arc(mx + 5, my + 7, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();

        ctx.textAlign = "left";
        ctx.font = count >= 5 ? "bold 9px Consolas, monospace" : "bold 10px Consolas, monospace";
        ctx.fillStyle = "#e6f8ff";
        const matchGlyph = k.status === "REGULATED" ? "✓" : k.status === "SEQ_LOCKED" ? "🔒" : "✕";
        ctx.fillText(k.label + matchGlyph, mx + 12, my + 10);

        ctx.textAlign = "right";
        ctx.fillStyle = tState.color;
        const stateShort = count >= 4
          ? (tState.label === "WARNING" ? "WARN" : tState.label === "CRITICAL" ? "CRIT" : "SAFE")
          : tState.label;
        ctx.fillText(Math.round(dispTemp) + "° " + stateShort, mx + meterW, my + 10);

        // Temperature bar with animated thermal sheen + Target color hint text below bar
        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        ctx.beginPath();
        ctx.roundRect(mx, my + 18, meterW, 7, 3.5);
        ctx.fill();
        const fillW = Math.max(0, meterW * ratio);
        if (fillW > 0) {
          ctx.fillStyle = tState.color;
          ctx.beginPath();
          ctx.roundRect(mx, my + 18, fillW, 7, 3.5);
          ctx.fill();
          if (tState.isCritical) {
            const flash = 0.25 + 0.25 * Math.sin(state.time * 9);
            ctx.fillStyle = "rgba(255, 255, 255, " + flash.toFixed(2) + ")";
            ctx.beginPath();
            ctx.roundRect(mx, my + 18, fillW, 7, 3.5);
            ctx.fill();
          }
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(mx + meterW * safeRatio, my + 16, 1.5, 11);

        ctx.save();
        ctx.globalAlpha = hudVis;
        ctx.textAlign = "center";
        ctx.font = "bold 9px Consolas, monospace";
        ctx.fillStyle = tSpec.color;
        ctx.fillText(hudVis < 0.35 ? "FOG" : tSpec.badge, mx + meterW * 0.5, my + 38);
        ctx.restore();
      });

      // 3. RIGHT-CENTER CARD (x: 868..1044) — Score, Correct Filament Matches & Cryo-Coolant
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(5, 21, 39, 0.86)";
      ctx.strokeStyle = "rgba(135, 222, 255, 0.36)";
      ctx.beginPath();
      ctx.roundRect(868, 12, 176, 80, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = "bold 11px Consolas, monospace";
      ctx.fillStyle = "#e6f8ff";
      ctx.fillText("SCORE: " + state.score, 882, 31);

      ctx.font = "bold 11px Consolas, monospace";
      ctx.fillStyle = regulatedCount === totalKilns ? "#34d399" : "#fde047";
      ctx.fillText("MATCHES: " + regulatedCount + " / " + totalKilns, 882, 49);

      ctx.font = "9px Consolas, monospace";
      ctx.fillStyle = "#8ce0ff";
      ctx.fillText("CRYO [Q]", 882, 68);

      for (let i = 0; i < cfg.MAX_CRYO_CHARGES; i++) {
        ctx.fillStyle = i < state.cryoCharges ? "#4de3ff" : "rgba(135, 222, 255, 0.18)";
        ctx.fillRect(934 + i * 24, 60, 19, 10);
      }

      ctx.restore();
    }

    _drawLevelIntro(ctx, state, W, H) {
      const intro = state.levelIntro;
      const level = state.level;
      if (!intro || !level || intro.remaining <= 0) return;

      const total = intro.duration || 2.35;
      const elapsed = total - intro.remaining;
      const rem = intro.remaining;

      // Smooth frost curtain fade at very start of level
      if (elapsed < 0.55) {
        const curtainAlpha = Math.pow(1 - elapsed / 0.55, 2) * 0.52;
        ctx.save();
        ctx.fillStyle = "rgba(7, 27, 48, " + curtainAlpha.toFixed(3) + ")";
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // Slide in -> hold -> glide out envelope
      const inT = CBP.clamp(elapsed / 0.38, 0, 1);
      const outT = CBP.clamp(rem / 0.42, 0, 1);
      const easeIn = 1 - Math.pow(1 - inT, 3);
      const alpha = Math.min(easeIn, outT);
      const slideY = (1 - easeIn) * -28 + (1 - outT) * -16;

      ctx.save();
      ctx.globalAlpha = alpha;
      const boxW = 540;
      const boxH = 88;
      const boxX = (W - boxW) * 0.5;
      const boxY = 112 + slideY;

      const bg = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
      bg.addColorStop(0, "rgba(10, 38, 66, 0.92)");
      bg.addColorStop(1, "rgba(4, 18, 34, 0.94)");
      ctx.fillStyle = bg;
      ctx.strokeStyle = "rgba(107, 224, 255, 0.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.font = "bold 11px Consolas, monospace";
      ctx.fillStyle = "#6be0ff";
      const diffText = (level.difficulty || "PUZZLE").toUpperCase();
      ctx.fillText("EXPEDITION SECTOR 0" + (level.index + 1) + "  •  " + diffText + " DIFFICULTY", W * 0.5, boxY + 23);

      ctx.font = "bold 22px Segoe UI, sans-serif";
      ctx.fillStyle = "#f0faff";
      ctx.fillText(level.shortName || level.title, W * 0.5, boxY + 50);

      ctx.font = "12px Consolas, monospace";
      ctx.fillStyle = "#9ce8ff";
      ctx.fillText(level.summary || "Regulate all Kiln Zones & protect Fragile Cores", W * 0.5, boxY + 71);

      // Sweeping accent bar beneath card
      const barW = (boxW - 48) * CBP.clamp(elapsed / total, 0, 1);
      ctx.fillStyle = "rgba(107, 224, 255, 0.2)";
      ctx.fillRect(boxX + 24, boxY + boxH - 6, boxW - 48, 2.5);
      ctx.fillStyle = "#4de3ff";
      ctx.fillRect(boxX + 24, boxY + boxH - 6, barW, 2.5);

      ctx.restore();
    }

    _drawFinaleOverlay(ctx, state, W, H) {
      const progress = CBP.clamp(1 - (state.finaleTimer || 0) / 2.8, 0, 1);
      const beacon = state.level.exitBeacon;
      ctx.save();

      // Radiant shockwave ring expanding from the Exit Beacon
      const radius = progress * 680;
      ctx.strokeStyle = "rgba(107, 224, 255, " + ((1 - progress) * 0.85).toFixed(2) + ")";
      ctx.lineWidth = 6 * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.arc(beacon.x, beacon.y - 50, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Celebrating aurora beam into sky
      const beam = ctx.createLinearGradient(0, 0, 0, beacon.y);
      beam.addColorStop(0, "rgba(156, 242, 255, 0)");
      beam.addColorStop(1, "rgba(107, 224, 255, 0.55)");
      ctx.fillStyle = beam;
      ctx.fillRect(beacon.x - 36, 0, 72, beacon.y);

      // Animated completion banner
      const alpha = Math.min(1, progress * 3);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(5, 22, 40, 0.88)";
      ctx.strokeStyle = "#4de3ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(W * 0.5 - 290, 140, 580, 74, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.font = "bold 12px Consolas, monospace";
      ctx.fillStyle = "#34d399";
      ctx.fillText("ALL 5 KILN ZONES REGULATED • ALL FRAGILE CORES SAFE", W * 0.5, 168);

      ctx.font = "bold 22px Segoe UI, sans-serif";
      ctx.fillStyle = "#f0faff";
      ctx.fillText("ULTIMATE PYROMETER MASTERED", W * 0.5, 198);

      ctx.restore();
    }
  }

  CBP.AlpineRenderer = AlpineRenderer;
})(window);

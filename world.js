/**
 * Handcrafted 5-level Crevasse-Bridge Pyrometer logic puzzles.
 * Each level pairs Kiln Zones (with target colors), Pyrometer Assemblies
 * (tunable or fixed-prism filament colors & rotatable Kiln connections),
 * Ice Bridges, Ice Gates, Frost Obstacles, and Fragile Glowing Cores.
 */
(function (global) {
  "use strict";

  const CBP = (global.CBP = global.CBP || {});

  CBP.LEVELS = [
    {
      index: 0,
      title: "01 // BASIC ALIGNMENT",
      shortName: "Basic Alignment",
      difficulty: "Tutorial",
      summary: "1 Kiln • 1 Core • 2 Colors",
      isTutorial: true,
      timeLimitSec: 120,
      availableFilaments: ["red", "blue"],
      hint: "Tutorial: Match PA1's filament to Kiln K1's BLUE target indicator [2], keep Core C1 safe, and reach the Exit Beacon.",
      spawn: { x: 115, y: 475 },
      platforms: [
        { id: "P1", x: 56, y: 475, width: 388, height: 275, grounded: true },
        { id: "P2", x: 704, y: 465, width: 516, height: 285, grounded: true }
      ],
      bridges: [
        { id: "B1", x: 448, y: 466, width: 252, coldTempC: -15.5, warmTempC: -5.2, linkedKilnId: "K1" }
      ],
      kilns: [
        { id: "K1", label: "K1", x: 250, y: 475, targetColor: "blue", initialTempC: 26, overheatRate: 1.6 }
      ],
      pyrometers: [
        { id: "PA1", x: 412, y: 475, bridgeId: "B1", connectedKilnId: "K1", filamentColor: "red", lockedColor: false }
      ],
      iceGates: [],
      frostBlocks: [],
      cores: [
        { id: "C1", x: 868, y: 422, linkedKilnId: "K1" }
      ],
      exitBeacon: { x: 1068, y: 465 }
    },
    {
      index: 1,
      title: "02 // DUAL TARGET CHALLENGE",
      shortName: "Dual Target Challenge",
      difficulty: "Easy",
      summary: "2 Kilns • 2 Cores • Drifting Fog",
      timeLimitSec: 80,
      hasDriftingFog: true,
      availableFilaments: ["red", "blue", "green"],
      hint: "Drifting fog hides Kiln targets! Match PA1 → K1 (GREEN) & PA2 → K2 (BLUE), cross the split ice lanes, and save both Cores before time runs out.",
      spawn: { x: 74, y: 505 },
      platforms: [
        { id: "P1", x: 34, y: 505, width: 226, height: 245, grounded: true },
        { id: "P1_STEP", x: 196, y: 428, width: 64, height: 20, grounded: false },
        { id: "P2_LO", x: 480, y: 505, width: 250, height: 245, grounded: true },
        { id: "P2_UP", x: 520, y: 418, width: 188, height: 22, grounded: false },
        { id: "P3", x: 945, y: 470, width: 300, height: 280, grounded: true }
      ],
      bridges: [
        { id: "B1_UP", x: 264, y: 420, width: 236, coldTempC: -15.2, warmTempC: -1.8, linkedKilnId: "K1" },
        { id: "B1_LO", x: 264, y: 502, width: 212, coldTempC: -15.2, warmTempC: 1.4, linkedKilnId: "K2" },
        { id: "B2_UP", x: 712, y: 420, width: 229, coldTempC: -15.0, warmTempC: -1.7, linkedKilnId: "K1" },
        { id: "B2_LO", x: 734, y: 490, width: 207, coldTempC: -14.8, warmTempC: 1.5, linkedKilnId: "K2" }
      ],
      kilns: [
        { id: "K1", label: "K1", x: 146, y: 505, targetColor: "green", initialTempC: 36, overheatRate: 3.1 },
        { id: "K2", label: "K2", x: 616, y: 505, targetColor: "blue", initialTempC: 38, overheatRate: 3.3 }
      ],
      pyrometers: [
        { id: "PA1", x: 234, y: 505, bridgeId: "B1_UP", connectedKilnId: "K1", filamentColor: "red", lockedColor: false },
        { id: "PA2", x: 696, y: 505, bridgeId: "B2_LO", connectedKilnId: "K2", filamentColor: "red", lockedColor: false }
      ],
      iceGates: [
        { id: "G1", x: 995, y: 388, width: 26, height: 82, linkedKilnId: "K2" }
      ],
      frostBlocks: [],
      cores: [
        { id: "C1", x: 604, y: 376, linkedKilnId: "K1" },
        { id: "C2", x: 1082, y: 428, linkedKilnId: "K2" }
      ],
      exitBeacon: { x: 1185, y: 470 }
    },
    {
      index: 2,
      title: "03 // FROZEN CROSSROADS",
      shortName: "Frozen Crossroads",
      difficulty: "Medium",
      summary: "3 Kilns • Sequence • 4 Attempts",
      timeLimitSec: 95,
      maxMistakes: 4,
      availableFilaments: ["red", "blue", "green", "yellow"],
      hint: "Solve Kilns in order (K1 → K2 → K3) with max 4 wrong attempts! Time jumps past moving snow blocks and cross the ice bridges.",
      spawn: { x: 72, y: 510 },
      platforms: [
        { id: "P1", x: 34, y: 510, width: 206, height: 240, grounded: true },
        { id: "P1_STEP", x: 184, y: 438, width: 58, height: 20, grounded: false },
        { id: "P2_LO", x: 420, y: 510, width: 260, height: 240, grounded: true },
        { id: "P2_HI", x: 452, y: 422, width: 196, height: 22, grounded: false },
        { id: "P3_LO", x: 845, y: 495, width: 400, height: 255, grounded: true },
        { id: "P3_HI", x: 864, y: 416, width: 156, height: 22, grounded: false }
      ],
      bridges: [
        { id: "B_MID_L", x: 244, y: 502, width: 172, coldTempC: -15.2, warmTempC: 1.5, linkedKilnId: "K1" },
        { id: "B_UP_L", x: 244, y: 432, width: 204, coldTempC: -15.0, warmTempC: -1.9, linkedKilnId: "K1" },
        { id: "B_LO_R", x: 684, y: 496, width: 157, coldTempC: -15.4, warmTempC: 1.6, linkedKilnId: "K2" },
        { id: "B_UP_R", x: 652, y: 422, width: 208, coldTempC: -15.0, warmTempC: -1.8, linkedKilnId: "K2" }
      ],
      kilns: [
        { id: "K1", label: "K1", x: 136, y: 510, targetColor: "yellow", requiredPrevKilnId: null, initialTempC: 34, overheatRate: 3.6 },
        { id: "K2", label: "K2", x: 525, y: 510, targetColor: "red", requiredPrevKilnId: "K1", initialTempC: 28, overheatRate: 3.9 },
        { id: "K3", label: "K3", x: 910, y: 495, targetColor: "green", requiredPrevKilnId: "K2", initialTempC: 28, overheatRate: 4.1 }
      ],
      pyrometers: [
        { id: "PA1", x: 212, y: 510, bridgeId: "B_MID_L", connectedKilnId: "K1", filamentColor: "blue", lockedColor: false },
        { id: "PA2", x: 648, y: 510, bridgeId: "B_LO_R", connectedKilnId: "K2", filamentColor: "green", lockedColor: false },
        { id: "PA3", x: 985, y: 495, bridgeId: "B_UP_R", connectedKilnId: "K3", filamentColor: "blue", lockedColor: false }
      ],
      iceGates: [
        { id: "G1", x: 1138, y: 413, width: 24, height: 82, linkedKilnId: "K3" }
      ],
      frostBlocks: [
        { id: "MS1", x: 446, y: 480, width: 28, height: 30, minX: 432, maxX: 590, vx: 68 },
        { id: "MS2", x: 1020, y: 465, width: 28, height: 30, minX: 1006, maxX: 1102, vx: -76 }
      ],
      cores: [
        { id: "C1", x: 550, y: 380, linkedKilnId: "K1" },
        { id: "C2", x: 942, y: 374, linkedKilnId: "K2" },
        { id: "C3", x: 1180, y: 453, linkedKilnId: "K3" }
      ],
      exitBeacon: { x: 1222, y: 495 }
    },
    {
      index: 3,
      title: "04 // BLIZZARD PRESSURE",
      shortName: "Blizzard Pressure",
      difficulty: "Hard",
      summary: "4 Kilns • Cornices • 70s Limit",
      timeLimitSec: 70,
      hasDriftingFog: true,
      hasPeriodicFog: true,
      availableFilaments: ["red", "blue", "green", "yellow"],
      hint: "Prioritize critical Kilns (K3 & K1 first)! Watch periodic fog, time jumps over moving ice hazards & cycling snow cornices.",
      spawn: { x: 64, y: 515 },
      platforms: [
        { id: "P1", x: 26, y: 515, width: 200, height: 235, grounded: true },
        { id: "P1_HI", x: 32, y: 428, width: 66, height: 20, grounded: false },
        { id: "P2", x: 350, y: 505, width: 220, height: 245, grounded: true },
        { id: "SC1", x: 454, y: 418, width: 108, height: 20, grounded: false, isCornice: true, cycleDuration: 6.4, activeDuration: 4.2, phaseOffset: 0 },
        { id: "P3", x: 694, y: 495, width: 230, height: 255, grounded: true },
        { id: "SC2", x: 798, y: 410, width: 108, height: 20, grounded: false, isCornice: true, cycleDuration: 6.4, activeDuration: 4.2, phaseOffset: 2.4 },
        { id: "P4", x: 1044, y: 480, width: 210, height: 270, grounded: true }
      ],
      bridges: [
        { id: "B1", x: 230, y: 505, width: 116, coldTempC: -15.5, warmTempC: -1.8, linkedKilnId: "K1" },
        { id: "B2", x: 574, y: 495, width: 116, coldTempC: -15.0, warmTempC: 1.5, linkedKilnId: "K2" },
        { id: "B3", x: 928, y: 482, width: 112, coldTempC: -15.2, warmTempC: 1.6, linkedKilnId: "K3" }
      ],
      kilns: [
        { id: "K1", label: "K1", x: 152, y: 515, targetColor: "blue", initialTempC: 46, overheatRate: 2.1 },
        { id: "K2", label: "K2", x: 394, y: 505, targetColor: "yellow", initialTempC: 32, overheatRate: 1.8 },
        { id: "K3", label: "K3", x: 738, y: 495, targetColor: "red", initialTempC: 50, overheatRate: 2.3 },
        { id: "K4", label: "K4", x: 1124, y: 480, targetColor: "green", initialTempC: 28, overheatRate: 1.7 }
      ],
      pyrometers: [
        { id: "PA1", x: 206, y: 515, bridgeId: "B1", connectedKilnId: "K1", filamentColor: "red", lockedColor: false },
        { id: "PA2", x: 548, y: 505, bridgeId: "B2", connectedKilnId: "K2", filamentColor: "green", lockedColor: false },
        { id: "PA3", x: 902, y: 495, bridgeId: "B3", connectedKilnId: "K3", filamentColor: "blue", lockedColor: false },
        { id: "PA4", x: 1068, y: 480, bridgeId: "B3", connectedKilnId: "K4", filamentColor: "yellow", lockedColor: false }
      ],
      iceGates: [],
      frostBlocks: [],
      iceHazards: [
        { id: "IH1", x: 420, y: 481, width: 26, height: 24, minX: 362, maxX: 506, vx: 86 },
        { id: "IH2", x: 790, y: 471, width: 26, height: 24, minX: 706, maxX: 858, vx: -94 }
      ],
      cores: [
        { id: "C1", x: 65, y: 386, linkedKilnId: "K1" },
        { id: "C2", x: 508, y: 376, linkedKilnId: "K2" },
        { id: "C3", x: 852, y: 368, linkedKilnId: "K3" },
        { id: "C4", x: 1178, y: 438, linkedKilnId: "K4" }
      ],
      exitBeacon: { x: 1226, y: 480 }
    },
    {
      index: 4,
      title: "05 // ULTIMATE PYROMETER",
      shortName: "Ultimate Pyrometer",
      difficulty: "Expert",
      summary: "5 Kilns • 5 Cores • Full Hazards",
      timeLimitSec: 115,
      hasDriftingFog: true,
      hasPeriodicFog: true,
      availableFilaments: ["red", "blue", "green", "yellow"],
      hint: "Regulate K1→K2→K3→K4→K5 in sequence! Route Fixed-Prisms (PA1→K1, PA2→K2, PA3→K3) & tune PA4/PA5 while surviving fog, cornices, and ice hazards.",
      spawn: { x: 52, y: 525 },
      platforms: [
        { id: "P1", x: 24, y: 525, width: 196, height: 225, grounded: true },
        { id: "P1_HI", x: 30, y: 440, width: 64, height: 18, grounded: false },
        { id: "P1_STEP", x: 168, y: 444, width: 50, height: 18, grounded: false },
        { id: "P2", x: 330, y: 505, width: 196, height: 245, grounded: true },
        { id: "SC1", x: 440, y: 418, width: 84, height: 20, grounded: false, isCornice: true, cycleDuration: 6.2, activeDuration: 4.0, phaseOffset: 0 },
        { id: "P3", x: 634, y: 500, width: 196, height: 250, grounded: true },
        { id: "SC2", x: 744, y: 414, width: 84, height: 20, grounded: false, isCornice: true, cycleDuration: 6.2, activeDuration: 4.0, phaseOffset: 2.2 },
        { id: "P4", x: 922, y: 490, width: 332, height: 260, grounded: true },
        { id: "P4_HI", x: 1166, y: 402, width: 80, height: 18, grounded: false }
      ],
      bridges: [
        { id: "B1_LO", x: 224, y: 512, width: 102, coldTempC: -15.5, warmTempC: -1.8, linkedKilnId: "K1" },
        { id: "B1_UP", x: 222, y: 428, width: 214, coldTempC: -15.0, warmTempC: -1.6, linkedKilnId: "K1" },
        { id: "B2_LO", x: 530, y: 502, width: 100, coldTempC: -15.4, warmTempC: 1.5, linkedKilnId: "K2" },
        { id: "B2_UP", x: 528, y: 418, width: 212, coldTempC: -15.0, warmTempC: -1.8, linkedKilnId: "K2" },
        { id: "B3_LO", x: 834, y: 494, width: 84, coldTempC: -15.2, warmTempC: 1.6, linkedKilnId: "K3" },
        { id: "B3_UP", x: 832, y: 426, width: 92, coldTempC: -15.0, warmTempC: -1.7, linkedKilnId: "K3" }
      ],
      kilns: [
        { id: "K1", label: "K1", x: 112, y: 525, targetColor: "green", requiredPrevKilnId: null, initialTempC: 42, overheatRate: 3.2 },
        { id: "K2", label: "K2", x: 382, y: 505, targetColor: "red", requiredPrevKilnId: "K1", initialTempC: 36, overheatRate: 3.3 },
        { id: "K3", label: "K3", x: 686, y: 500, targetColor: "yellow", requiredPrevKilnId: "K2", initialTempC: 38, overheatRate: 3.5 },
        { id: "K4", label: "K4", x: 994, y: 490, targetColor: "blue", requiredPrevKilnId: "K3", initialTempC: 40, overheatRate: 3.7 },
        { id: "K5", label: "K5", x: 1104, y: 490, targetColor: "red", requiredPrevKilnId: "K4", initialTempC: 42, overheatRate: 4.0 }
      ],
      pyrometers: [
        { id: "PA1", x: 196, y: 525, bridgeId: "B1_LO", connectedKilnId: "K2", filamentColor: "green", lockedColor: true },
        { id: "PA2", x: 504, y: 505, bridgeId: "B2_LO", connectedKilnId: "K1", filamentColor: "red", lockedColor: true },
        { id: "PA3", x: 808, y: 500, bridgeId: "B3_LO", connectedKilnId: "K4", filamentColor: "yellow", lockedColor: true },
        { id: "PA4", x: 942, y: 490, bridgeId: "B3_UP", connectedKilnId: "K3", filamentColor: "green", lockedColor: false },
        { id: "PA5", x: 1052, y: 490, bridgeId: "B2_UP", connectedKilnId: "K5", filamentColor: "blue", lockedColor: false }
      ],
      iceGates: [
        { id: "G1", x: 1142, y: 408, width: 20, height: 82, linkedKilnId: "K5" }
      ],
      frostBlocks: [],
      iceHazards: [
        { id: "IH1", x: 365, y: 481, width: 26, height: 24, minX: 340, maxX: 465, vx: 86 },
        { id: "IH2", x: 700, y: 476, width: 26, height: 24, minX: 646, maxX: 772, vx: -92 }
      ],
      cores: [
        { id: "C1", x: 62, y: 398, linkedKilnId: "K1" },
        { id: "C2", x: 482, y: 376, linkedKilnId: "K2" },
        { id: "C3", x: 786, y: 372, linkedKilnId: "K3" },
        { id: "C4", x: 1206, y: 360, linkedKilnId: "K4" },
        { id: "C5", x: 1184, y: 448, linkedKilnId: "K5" }
      ],
      exitBeacon: { x: 1232, y: 490 }
    }
  ];

  /**
   * Instantiates a live 2D logic puzzle level from a blueprint.
   * @param {number} levelIndex
   */
  CBP.createLevel = function createLevel(levelIndex) {
    const idx = CBP.clamp(levelIndex, 0, CBP.LEVELS.length - 1);
    const blueprint = CBP.LEVELS[idx];

    const platforms = blueprint.platforms.map((p) => ({
      ...p,
      corniceActive: true,
      corniceWarning: false,
      shakeX: 0
    }));
    const kilns = blueprint.kilns.map((k) => {
      const initTemp = k.initialTempC !== undefined ? k.initialTempC : 34;
      return {
        ...k,
        tempC: initTemp,
        displayTempC: initTemp,
        overheatRisk: 18,
        status: "MISMATCH", // REGULATED | MISMATCH | UNREGULATED
        connectedColors: []
      };
    });

    const kilnMap = {};
    kilns.forEach((k) => {
      kilnMap[k.id] = k;
    });

    const bridges = blueprint.bridges.map((b) => ({
      ...b,
      height: 22,
      tempC: b.coldTempC,
      displayTempC: b.coldTempC,
      targetTempC: b.coldTempC,
      integrity: 100,
      cryoBoost: 0,
      cryoFlash: 0,
      loadSag: 0,
      shakeOffset: 0,
      collapsed: false,
      fallY: 0,
      fallVy: 0
    }));

    const pyrometers = blueprint.pyrometers.map((pa) => ({
      ...pa,
      scanPhase: Math.random() * Math.PI * 2,
      calibrationFlash: 0,
      errorFlash: 0
    }));

    const iceGates = blueprint.iceGates.map((g) => ({
      ...g,
      meltProgress: 0,
      melted: false
    }));

    const frostBlocks = (blueprint.frostBlocks || []).map((fb) => ({
      ...fb,
      dx: 0
    }));

    const iceHazards = (blueprint.iceHazards || []).map((ih) => ({ ...ih }));

    const cores = blueprint.cores.map((c, i) => ({
      ...c,
      radius: 15,
      collected: false,
      tempC: 20,
      meltProgress: 0, // 0..100%; reaches 100% at CORE_MELT_THRESHOLD (95°C)
      displayMeltProgress: 0,
      bobPhase: i * 1.4
    }));

    // Build deep crevasse descriptors strictly between adjacent grounded platforms
    const grounded = platforms.filter((p) => p.grounded).sort((a, b) => a.x - b.x);
    const crevasses = [];
    for (let i = 0; i < grounded.length - 1; i++) {
      const left = grounded[i];
      const right = grounded[i + 1];
      const startX = left.x + left.width;
      const width = right.x - startX;
      if (width > 20) {
        crevasses.push({
          x: startX,
          topY: Math.min(left.y, right.y),
          leftY: left.y,
          rightY: right.y,
          width: width
        });
      }
    }

    return {
      index: idx,
      title: blueprint.title,
      shortName: blueprint.shortName,
      difficulty: blueprint.difficulty,
      summary: blueprint.summary,
      isTutorial: Boolean(blueprint.isTutorial),
      timeLimitSec: blueprint.timeLimitSec || 100,
      maxMistakes: blueprint.maxMistakes || null,
      hasDriftingFog: Boolean(blueprint.hasDriftingFog),
      hasPeriodicFog: Boolean(blueprint.hasPeriodicFog),
      hasCornices: platforms.some((p) => Boolean(p.isCornice)),
      hasSequenceLock: kilns.some((k) => Boolean(k.requiredPrevKilnId)),
      availableFilaments: blueprint.availableFilaments || CBP.CONFIG.FILAMENT_ORDER,
      hint: blueprint.hint,
      spawn: { ...blueprint.spawn },
      platforms: platforms,
      crevasses: crevasses,
      bridges: bridges,
      kilns: kilns,
      kilnMap: kilnMap,
      pyrometers: pyrometers,
      iceGates: iceGates,
      frostBlocks: frostBlocks,
      iceHazards: iceHazards,
      cores: cores,
      exitBeacon: { ...blueprint.exitBeacon }
    };
  };
})(window);

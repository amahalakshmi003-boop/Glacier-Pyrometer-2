/**
 * Global configuration, alpine color palette, 4-color filament spectrum,
 * kiln regulation tuning, and thermal utilities for Crevasse Bridge Pyrometer.
 */
(function (global) {
  "use strict";

  const CBP = (global.CBP = global.CBP || {});

  CBP.CONFIG = {
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    STORAGE_KEY_BEST: "cbp_highest_level",
    STORAGE_KEY_PROGRESS: "cbp_level_progress_v1",
    TOTAL_LEVELS: 5,

    // Player movement & platforming
    PLAYER_WIDTH: 28,
    PLAYER_HEIGHT: 50,
    PLAYER_CROUCH_HEIGHT: 32,
    GRAVITY: 1520,
    MAX_FALL_SPEED: 920,
    MOVE_SPEED: 275,
    CROUCH_SPEED_FACTOR: 0.58,
    GROUND_ACCEL: 2400,
    AIR_ACCEL: 1600,
    JUMP_VELOCITY: -580,
    COYOTE_TIME: 0.11,
    JUMP_BUFFER_TIME: 0.12,

    // Pyrometer, Kiln Temperature Management & Cryo-Pulse
    PYROMETER_RANGE: 440,
    CRYO_COOL_TEMP: 32,
    CRYO_COOLDOWN: 0.45,
    INITIAL_CRYO_CHARGES: 2,
    MAX_CRYO_CHARGES: 4,
    KILN_INTERACT_RADIUS: 88,

    KILN_MIN_TEMP: 15,
    KILN_SAFE_TARGET_TEMP: 22,
    KILN_WARNING_TEMP: 55,
    KILN_MAX_SAFE_TEMP: 75,
    KILN_MAX_TEMP: 110,
    CORE_MELT_THRESHOLD: 95,

    // 4-color optical pyrometer filament spectrum
    FILAMENT_ORDER: ["red", "blue", "green", "yellow"],
    FILAMENT_COLORS: {
      red: {
        id: "red",
        key: "1",
        name: "Red",
        color: "#ff5c7a",
        glow: "rgba(255, 92, 122, 0.45)",
        badge: "RED"
      },
      blue: {
        id: "blue",
        key: "2",
        name: "Blue",
        color: "#38bdf8",
        glow: "rgba(56, 189, 248, 0.45)",
        badge: "BLUE"
      },
      green: {
        id: "green",
        key: "3",
        name: "Green",
        color: "#34d399",
        glow: "rgba(52, 211, 153, 0.45)",
        badge: "GREEN"
      },
      yellow: {
        id: "yellow",
        key: "4",
        name: "Yellow",
        color: "#fde047",
        glow: "rgba(253, 224, 71, 0.45)",
        badge: "YELLOW"
      }
    },

    // Consistent alpine icy-blue palette across all 5 levels
    PALETTE: {
      skyTop: "#041324",
      skyMid: "#0a2b4c",
      skyHorizon: "#16507d",
      auroraA: "rgba(92, 225, 255, 0.16)",
      auroraB: "rgba(130, 198, 255, 0.11)",
      mountainFar: "#0b2744",
      mountainMid: "#10375e",
      mountainNear: "#154776",
      glacierTop: "#e6f8ff",
      glacierRim: "#8ce0ff"
    }
  };

  /**
   * Maps a bridge temperature in Celsius to its thermal classification,
   * HUD/pyrometer readout color, and structural stress multiplier.
   * @param {number} tempC
   */
  CBP.getThermalInfo = function getThermalInfo(tempC) {
    if (tempC >= 0) {
      return { label: "MELTED GAP", color: "#fb7185", stressFactor: 99, melted: true };
    }
    if (tempC <= -11) {
      return { label: "SOLID ICE", color: "#4de3ff", stressFactor: 0.25, melted: false };
    }
    if (tempC <= -4.5) {
      return { label: "PACKED SNOW", color: "#93e8ff", stressFactor: 0.65, melted: false };
    }
    return { label: "FRAGILE SLUSH", color: "#fde047", stressFactor: 2.35, melted: false };
  };

  CBP.getKilnTempState = function getKilnTempState(tempC) {
    const cfg = CBP.CONFIG;
    if (tempC >= cfg.KILN_MAX_SAFE_TEMP) {
      return { label: "CRITICAL", color: "#fb7185", isCritical: true };
    }
    if (tempC >= cfg.KILN_WARNING_TEMP) {
      return { label: "WARNING", color: "#fde047", isCritical: false };
    }
    return { label: "SAFE", color: "#34d399", isCritical: false };
  };

  CBP.clamp = function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  };
})(window);

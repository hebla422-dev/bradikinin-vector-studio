export interface Vec2 {
  x: number;
  y: number;
}

export interface StairStep {
  index: number;
  xStart: number;
  xEnd: number;
  treadY: number;
  riserX: number;
}

export const HOUSE_BIBLE = {
  // Global 16:9 cinema framing (inside letterbox 76..958)
  CEILING_Y: 76,
  FLOOR_Y: 888,
  WAINSCOT_Y: 632,
  CROWN_H: 26,
  BASEBOARD_H: 24,

  // Dual-temperature locked palette (Cold Moonlight vs. Dim Warm Tungsten)
  COLORS: {
    voidBlack: '#020305',
    deepSlate: '#090e14',
    wallDark: '#131c27',
    wallMid: '#1e2a38',
    wainscot: '#16202c',
    wainscotRim: '#3a4c60',
    moonRim: '#9cb7d4',
    moonGlow: '#7b96b4',
    tungstenBright: '#f3e6cf',
    tungstenMid: '#d1bc99',
    tungstenDim: '#a68d68',
    oakBase: '#0b0f14',
    oakPlank: '#151d26',
    oakHighlight: '#293646',
    brassCold: '#7e8fa3',
    brassWarm: '#c8a679',
    crimsonWash: '#991b1b',
    crimsonText: '#f87171',
  },

  // Consistent Bedroom architecture (Scenes 01, 02, 06, 07, 08, 11)
  BEDROOM: {
    floorY: 888,
    window: { x: 165, y: 205, w: 310, h: 375 },
    bed: { x: 240, y: 690, w: 460, h: 198, seatY: 694, pillowGrab: { x: 355, y: 678 } },
    nightstand: { x: 735, y: 718, w: 118, h: 170 },
    bedsideLamp: { x: 794, y: 642, switchGrab: { x: 792, y: 654 } },
    door: {
      x: 1455, y: 316, w: 235, h: 572,
      knobGrab: { x: 1488, y: 626 },
      deadboltGrab: { x: 1488, y: 582 },
    },
    ceilingFan: { cx: 1020, cy: 132, radius: 195 },
  },

  // Consistent Watertight Stairwell architecture (Scene 03 & cutaway refs)
  STAIRWELL: {
    upperFloorY: 292,
    lowerFloorY: 888,
    startX: 360,
    endX: 1480,
    stepCount: 10,
    get steps(): StairStep[] {
      const list: StairStep[] = [];
      const dx = (1480 - 360) / 10; // 112px tread
      const dy = (888 - 292) / 10;  // 59.6px riser
      for (let i = 0; i < 10; i++) {
        const xStart = 360 + i * dx;
        const treadY = 292 + (i + 1) * dy;
        list.push({
          index: i + 1,
          xStart,
          xEnd: xStart + dx,
          treadY,
          riserX: xStart,
        });
      }
      return list;
    },
    /** Single watertight closed SVG path for stairs from upper landing to lower floor and back underneath */
    get watertightPath(): string {
      const steps = this.steps;
      const pts: string[] = [];
      pts.push(`M 0 ${this.upperFloorY}`);
      pts.push(`L ${this.startX} ${this.upperFloorY}`);
      for (const st of steps) {
        pts.push(`L ${st.riserX.toFixed(1)} ${st.treadY.toFixed(1)}`);
        pts.push(`L ${st.xEnd.toFixed(1)} ${st.treadY.toFixed(1)}`);
      }
      // Overlap >= 4px into lower floor & bottom boundary for 100% watertight geometry
      pts.push(`L 1924 ${this.lowerFloorY}`);
      pts.push(`L 1924 964`);
      pts.push(`L -4 964`);
      pts.push(`L -4 ${this.upperFloorY}`);
      pts.push('Z');
      return pts.join(' ');
    },
  },

  // Consistent Kitchen & Basement Door architecture (Scenes 04, 05, 09, 10, 12, 13, 14)
  KITCHEN: {
    floorY: 888,
    basementDoor: {
      x: 112, y: 318, w: 204, h: 570,
      jambX: 316,
      handleGrab: { x: 284, y: 626 },
    },
    coatHook: { x: 374, y: 468 },
    counter: { x: 470, y: 634, w: 380, h: 254 },
    faucet: { x: 642, y: 586, spout: { x: 622, y: 618 }, grabPoint: { x: 642, y: 604 } },
    fridge: { x: 868, y: 332, w: 196, h: 556 },
    backWindow: { x: 1170, y: 218, w: 410, h: 325 },
    table: {
      x: 1110, y: 664, w: 460, topH: 22, legH: 224,
      decoyMugGrab: { x: 1472, y: 650 },
      breakfastMugPos: { x: 1230, y: 650 },
    },
    chair: {
      baseX: 1520,
      seatY: 742,
      backGrab: { x: 1568, y: 652 },
    },
    overheadLamp: { anchorX: 1335, anchorY: 76, cordLen: 162 },
  },

  // Character & Pet locked proportions (strictly preserved across all scenes)
  RIG: {
    thighLen: 88,
    shinLen: 86,
    upperArmLen: 60,
    forearmLen: 56,
    torsoLen: 108,
    dogBodyLen: 138,
    dogHeight: 62,
  },
} as const;

export const SCENE_BOUNDS = {
  floorY: HOUSE_BIBLE.FLOOR_Y,
  ceilingY: HOUSE_BIBLE.CEILING_Y,
  props: {
    bedsideSwitch: { grabPoint: HOUSE_BIBLE.BEDROOM.bedsideLamp.switchGrab },
    bedroomDeadbolt: { grabPoint: HOUSE_BIBLE.BEDROOM.door.deadboltGrab },
    bedroomKnob: { grabPoint: HOUSE_BIBLE.BEDROOM.door.knobGrab },
    pillow: { grabPoint: HOUSE_BIBLE.BEDROOM.bed.pillowGrab },
    kitchenTap: { grabPoint: HOUSE_BIBLE.KITCHEN.faucet.grabPoint },
    decoyMug: { grabPoint: HOUSE_BIBLE.KITCHEN.table.decoyMugGrab },
    kitchenChair: { grabPoint: HOUSE_BIBLE.KITCHEN.chair.backGrab },
    basementHandle: { grabPoint: HOUSE_BIBLE.KITCHEN.basementDoor.handleGrab },
  },
} as const;

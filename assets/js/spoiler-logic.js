// The controller from my Arduino code (aero_logic.h), line for line in JavaScript. tests/spoiler.test.mjs runs the same 18 checks.
export const C = { upDeg: 16.5, vUp: 120, vDown: 80, vBrakeMin: 95, vBrakeEnd: 50, hardDecel: 5, hardConfirm: .15, tUp: 1, tDown: 1.2 };

export class Logic {
  speedRule = false; brakeRule = false; hardT = 0;
  update(dt, i, hold) { // hold: undefined = automatic, false = hold lowered, true = hold raised
    if (!i.speedValid) { this.speedRule = this.brakeRule = false; this.hardT = 0; }
    else {
      if (i.speedKmh >= C.vUp) this.speedRule = true; else if (i.speedKmh < C.vDown) this.speedRule = false;
      const hard = i.brakeOn && i.decelValid && i.decel >= C.hardDecel;
      this.hardT = hard ? this.hardT + dt : 0;
      if (!this.brakeRule && this.hardT >= C.hardConfirm && i.speedKmh > C.vBrakeMin) this.brakeRule = true;
      if (this.brakeRule && (i.speedKmh < C.vBrakeEnd || !i.brakeOn)) this.brakeRule = false;
    }
    return hold ?? (this.speedRule || this.brakeRule);
  }
}

export class Motion {
  angle = 0; goal = 0; from = 0; t = 0; dur = 0;
  update(dt, high) {
    const goal = high ? C.upDeg : 0;
    if (goal !== this.goal) {
      this.goal = goal; this.from = this.angle; this.t = 0;
      this.dur = (goal > this.angle ? C.tUp : C.tDown) * Math.abs(goal - this.angle) / C.upDeg;
    } else if (this.angle !== goal) {
      this.t += dt; const x = this.dur > 0 ? this.t / this.dur : 1;
      this.angle = x >= 1 ? goal : this.from + (goal - this.from) * x * x * (3 - 2 * x);
    }
    return this.angle;
  }
}

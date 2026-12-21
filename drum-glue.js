// Drum bus macro. Each row is an auditioned point. The final column
// restores the study's listening level after saturation, in dB.
// Amount, threshold, ratio, attack ms, release ms, peak decay ms,
// pre-drive makeup dB, post-fader detector fraction, drive, output dB.
const drumGlueCurve = [
  [  0, -12,  1, 30, 160, 14, 0,   0,   0,    0],
  [ 25, -21,  3, 24, 125, 14, 3.8, 0,   1.12, 1.85],
  [ 50, -26,  5, 12,  62, 32, 7.5, .15, 1.32, 2.74],
  [100, -31, 10,  2,  44, 10, 9.8, .12, 2.50, 8.19]
];

function drumGlueSettings(amount, rate) {
  const i = amount <= 25 ? 0 : amount <= 50 ? 1 : 2;
  const a = drumGlueCurve[i], b = drumGlueCurve[i+1];
  const t = (amount - a[0]) / (b[0] - a[0]);
  const [,threshold,ratio,attack,release,decay,makeup,post,drive,trim] =
    a.map((v,j) => v + (b[j]-v)*t);
  const coefficient = ms => Math.exp(-1000 / (rate*ms));
  return {threshold, slope: 1-1/ratio, attack: 1-coefficient(attack),
    release: 1-coefficient(release), decay: coefficient(decay), post, drive,
    makeup: 10**(makeup/20), trim: 10**(trim/20), wet: Math.min(1, amount/25)};
}

class DrumGlue {
  constructor(rate, amount) {
    this.rate = rate;
    this.peak = this.reduction = 0;
    this.settings = drumGlueSettings(amount, rate);
    this.amount = amount;
    this.remaining = 0;
  }
  setAmount(amount) {
    if (this.amount === amount) return;
    this.amount = amount;
    this.target = drumGlueSettings(amount, this.rate);
    this.remaining = Math.round(.012*this.rate);
    this.fields = Object.keys(this.target);
  }
  process(input, output, key = input) {
    const p = this.settings;
    let peak = this.peak, reduction = this.reduction;
    for (let i=0; i<input.length; i++) {
      if (this.remaining) {
        for (const name of this.fields) p[name] += (this.target[name]-p[name])/this.remaining;
        this.remaining--;
      }
      if (!this.remaining && !this.amount) {
        if (input !== output) {
          if (i === 0) output.set(input);
          else for (; i<input.length; i++) output[i] = input[i];
        }
        this.peak = this.reduction = 0;
        return;
      }
      const sample = input[i];
      const detector = p.post*sample + (1-p.post)*key[i];
      peak = Math.max(Math.abs(detector), peak*p.decay);
      const over = 20*Math.log10(peak+1e-8) - p.threshold;
      const target = p.slope * (over <= -3 ? 0 : over >= 3 ? over : (over+3)**2/12);
      reduction += (target-reduction)*(target > reduction ? p.attack : p.release);
      const gain = 10**(-reduction/20) * p.makeup;
      // Base saturation on the louder of the detector and audible bus.
      // Turning down a fader should not undo the soft clipper's attenuation.
      const drive = Math.max(Math.abs(sample), Math.abs(detector)) * gain * p.drive;
      const shaped = sample * gain * (drive ? Math.tanh(drive)/drive : 1);
      // Protect only peaks beyond the calibrated range. Fade protection
      // out near bypass so the first slider tick stays close to dry.
      const y = shaped*p.trim;
      const limited = Math.abs(y) <= .96 ? y : Math.sign(y)*(.96 + .039*Math.tanh((Math.abs(y)-.96)/.039));
      output[i] = y + p.wet*(limited-y);
    }
    this.peak = peak;
    this.reduction = reduction;
  }
}

if (typeof AudioWorkletProcessor !== "undefined") {
  registerProcessor("dp-glue", class extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.compressor = new DrumGlue(sampleRate, options.processorOptions.amount);
      this.port.onmessage = ({data}) => {
        if (data === null) this.stopped = true;
        else this.compressor.setAmount(data);
      };
    }
    process(inputs, outputs) {
      if (this.stopped) return false;
      const out = outputs[0][0];
      this.compressor.process(inputs[0][0] || out, out, inputs[1][0] || out);
      return true;
    }
  });
}

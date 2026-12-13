// Coordinates use source pixels for the hero and contact arm, half-size for editorial scenes.
// Keep the lamps and bearings on their links as the elbow, wrist and thumb turn.
function assembleArm(model,[forearm,palm,thumb],signals) {
  const attachJoint = (parent,child) => {
    const bearing = model.children.find(node =>
      node.isMesh && node.position.x === child.position.x && node.position.y === child.position.y);
    if (bearing) parent.attach(bearing);
    parent.attach(child);
  };
  attachJoint(forearm,palm);
  attachJoint(palm,thumb);
  forearm.attach(signals[3]);
  palm.attach(signals[4]);
}

function reach(parts,rig,x,y,age) {
  const [forearm,palm,thumb] = parts.arms;
  const pulse = (delay,duration) => {
    const phase = Math.max(0,Math.min(1,(age-delay)/duration));
    return Math.sin(phase*Math.PI) ** 2;
  };
  const lift = pulse(0,860);
  const curl = pulse(125,620);
  parts.light.position.set(-2+3*x,4-2*y,4);
  forearm.rotation.set(.02*y,.035*x,.048*y-.061*lift);
  palm.rotation.set(.05*y,.065*x,-.022*y-.12*curl);
  thumb.rotation.set(.035*y,.06*x,.053*x+.16*curl);
  parts.signals.forEach((lamp,i) => {
    lamp.material.opacity = .14+.78*pulse(i*91,415);
  });
}

export const rigs = {
  contact: {
    width: 1024, transparent: true, focus: [5,342,888,271], heads: [],
    limbs: [
      { outline: [259,408,670,408,670,478,693,508,699,539,685,562,665,580,665,627,252,627,252,564,263,540,263,500,255,480], pivot: [661,532], depth: 58 },
      { outline: [0,412,126,412,175,441,190,461,236,480,246,452,255,480,263,500,263,540,252,564,252,600,0,600], pivot: [258,528], depth: 37 },
      { outline: [76,323,250,323,246,452,236,480,190,461,175,441,126,412,76,412], pivot: [216,453], depth: 22 }
    ],
    lights: [[950,473,27],[788,533,43],[662,531,24],[335,530,40],[190,486,47]],
    assemble: assembleArm, pose: reach
  },
  hero: {
    width: 512, mirrored: true, floating: true,
    heads: [
      { outline: [114,52,430,52,430,259,390,268,355,287,268,281,232,261,171,251,114,228],
        pivot: [267,244], eye: [313,216,39,41], depth: 117 }
    ],
    limbs: [
      { outline: [30,242,155,251,177,282,158,346,141,356,138,390,155,540,30,540], pivot: [157,294], depth: 36 },
      { outline: [360,343,392,343,471,432,466,522,393,521,314,393], pivot: [350,367], depth: 30 },
      { outline: [94,532,180,504,251,519,248,553,211,592,211,670,94,670], pivot: [217,538], depth: 43 },
      { outline: [229,577,269,524,365,513,371,668,227,668], pivot: [326,536], depth: 36 }
    ],
    focus: [52,69,404,590]
  },
  manifesto: {
    width: 768, focus: [0,40,534,447],
    heads: [
      { outline: [172,30,282,30,273,95,258,105,218,104,181,91], pivot: [229,97], eye: [245,84,13,14], depth: 32 },
      { outline: [56,118,157,118,151,177,139,188,98,189,59,178], pivot: [110,183], eye: [129,169,12,14], depth: 30 },
      { outline: [321,212,415,212,407,272,393,281,366,282,326,270], pivot: [365,275], eye: [388,262,12,13], depth: 27 },
      { outline: [0,230,65,230,92,254,88,289,75,298,41,301,0,289], pivot: [49,294], eye: [70,279,12,14], depth: 29 },
      { outline: [140,292,164,281,200,283,240,302,235,347,224,354,183,355,144,338], pivot: [188,345], eye: [216,330,12,15], depth: 32 },
      { outline: [452,275,540,275,537,333,524,341,490,343,456,327], pivot: [495,337], eye: [514,322,12,13], depth: 25 }
    ],
    lights: [[233,281,36],[266,391,17],[427,332,9]]
  },
  agents: {
    width: 768, floating: true, focus: [376,56,269,380],
    heads: [
      { outline: [443,49,593,49,592,132,563,153,522,173,479,175,455,153],
        pivot: [530,152], eye: [488,140,17,20], depth: 49 }
    ],
    lights: [[526,205,12],[562,111,9],[429,226,28]]
  },
  plugins: {
    width: 768, focus: [5,81,458,389],
    heads: [
      { outline: [15,78,181,78,181,165,157,193,102,198,25,174], pivot: [102,183], eye: [137,160,19,23], depth: 52 },
      { outline: [369,296,461,296,460,353,409,370,378,364], pivot: [413,358], eye: [392,346,12,14], depth: 27 }
    ],
    lights: [[236,221,20],[348,417,13],[290,182,18]]
  },
  products: {
    width: 768, focus: [342,126,405,305],
    heads: [
      { outline: [470,122,657,122,658,220,600,241,565,253,495,251,471,234],
        pivot: [563,237], eye: [521,205,24,28], depth: 57 }
    ],
    ring: { outline: [655,141,744,141,743,229,655,229], pivot: [699,188], depth: 9 },
    lights: [[407,265,14],[533,301,12],[700,189,32]]
  }
};

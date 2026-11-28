/* =====================================================================
   PROJECT DATA — edit this file to update the website content.
   ---------------------------------------------------------------------
   Values set to null are shown on the site as "To be added" so that no
   dimension, pin number or test result is ever invented. Replace null
   with your real measured / programmed value, e.g.  value: "150 mm".
   ===================================================================== */

window.PROJECT = {
  title: "Line Follower with Obstacle Avoiding Robot",
  student: "Shreyas Golesar",
  college: "Sanjivani University, Kopargaon",
  subject: "Makerspace",

  /* ---------- Laser-cut base plate (fill in measured values) ---------- */
  basePlate: [
    { label: "Material", value: "Acrylic sheet (transparent build); laser-cut sheet with protective film (second build)" },
    { label: "Overall length", value: null },
    { label: "Overall width", value: null },
    { label: "Sheet thickness", value: null },
    { label: "Mounting hole diameter", value: null },
    { label: "Number of chassis layers", value: null },
    { label: "Design software", value: null },
    { label: "Export format sent to laser cutter", value: null },
    { label: "Laser machine used", value: "SIL laser engraving & cutting machine (model marking “E1212SH” visible on machine)" },
    { label: "Laser power / speed settings", value: null }
  ],

  /* ---------- 3D-printed parts (add each part you printed) ---------- */
  printedParts: [
    { part: null, purpose: null, material: null, notes: null }
  ],
  printSettings: [
    { label: "Printer model", value: null },
    { label: "Filament material", value: null },
    { label: "Nozzle diameter", value: null },
    { label: "Layer height", value: null },
    { label: "Infill", value: null },
    { label: "Slicer software", value: null },
    { label: "Approx. print time", value: null }
  ],

  /* ---------- Pin map: replace null with the GPIO numbers from your code ---------- */
  pins: [
    { from: "ESP32 GPIO", gpio: null, to: "L298N IN1", purpose: "Left motor direction A" },
    { from: "ESP32 GPIO", gpio: null, to: "L298N IN2", purpose: "Left motor direction B" },
    { from: "ESP32 GPIO", gpio: null, to: "L298N IN3", purpose: "Right motor direction A" },
    { from: "ESP32 GPIO", gpio: null, to: "L298N IN4", purpose: "Right motor direction B" },
    { from: "ESP32 GPIO (PWM)", gpio: null, to: "L298N ENA", purpose: "Left motor speed (or jumper fitted = full speed)" },
    { from: "ESP32 GPIO (PWM)", gpio: null, to: "L298N ENB", purpose: "Right motor speed (or jumper fitted = full speed)" },
    { from: "ESP32 GPIO", gpio: null, to: "Left IR sensor OUT", purpose: "Line detection – left" },
    { from: "ESP32 GPIO", gpio: null, to: "Right IR sensor OUT", purpose: "Line detection – right" },
    { from: "ESP32 GPIO", gpio: null, to: "Ultrasonic TRIG", purpose: "Starts distance measurement" },
    { from: "ESP32 GPIO", gpio: null, to: "Ultrasonic ECHO", purpose: "Returns echo pulse (see 5 V → 3.3 V note)" },
    { from: "ESP32 GND", gpio: "GND", to: "L298N GND / sensor GND", purpose: "Common ground reference" }
  ],

  /* ---------- Performance observations (fill after testing) ---------- */
  performance: [
    { test: "Straight line tracking", observation: null },
    { test: "Curve / turn tracking", observation: null },
    { test: "Obstacle detection & stop", observation: null },
    { test: "Obstacle detection distance (threshold in code)", observation: null },
    { test: "Recovery after losing the line", observation: null },
    { test: "Battery running time", observation: null },
    { test: "Browser / Wi-Fi control response", observation: null }
  ],

  /* ---------- Gallery (real project photos only) ---------- */
  gallery: [
    { src: "assets/images/prototype-ultrasonic-build.jpg", caption: "Robot build with front ultrasonic sensor, L298N driver and laser-cut double-deck chassis", tag: "prototype" },
    { src: "assets/images/esp32-prototype-assembly.jpg", caption: "ESP32-S (NodeMCU) and L298N installed on the transparent laser-cut acrylic base plate", tag: "assembly" },
    { src: "assets/images/testing-web-control.jpg", caption: "Testing the robot from the laptop with a browser-based direction control page", tag: "testing" },
    { src: "assets/images/laser-cutting-machine.jpg", caption: "SIL laser cutting machine used to cut the base plate in the Makerspace", tag: "manufacturing" },
    { src: "assets/images/comp-esp32.jpg", caption: "Close-up: NodeMCU ESP-32S development board", tag: "electronics" },
    { src: "assets/images/comp-l298n.jpg", caption: "Close-up: L298N dual H-bridge motor driver with heat sink", tag: "electronics" },
    { src: "assets/images/comp-ultrasonic.jpg", caption: "Close-up: ultrasonic sensor on its front bracket", tag: "electronics" },
    { src: "assets/images/comp-gear-motor.jpg", caption: "Close-up: yellow DC gear motor mounted under the base plate", tag: "assembly" },
    { src: "assets/images/comp-wheel.jpg", caption: "Close-up: rubber-tyred wheel on the gear motor shaft", tag: "assembly" },
    { src: "assets/images/comp-battery.jpg", caption: "Close-up: battery placement next to the motor driver", tag: "electronics" },
    { src: "assets/images/comp-wires.jpg", caption: "Close-up: jumper-wire connections between the boards", tag: "electronics" },
    { src: "assets/images/web-control-interface.jpg", caption: "Browser-based direction control page used while testing", tag: "testing" }
  ]
};

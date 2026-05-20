// ============================================================
// Sushi Platformer: Moving Staircase Edition
// ============================================================

// --- Image Assets ---
let bgImg;
let sushiImg;

// ------------------------------------------------------------
// PLATFORMS ARRAY
// We use the Staircase Ascent layout. Platforms 2 and 3 have
// movement properties added to them.
// ------------------------------------------------------------
let platforms = [
  // { x, y, w, h, isMoving, speed, minX, maxX, triggered }
  { x: 0, y: 410, w: 800, h: 40 }, // 0: Ground floor (Static)
  { x: 60, y: 330, w: 140, h: 16 }, // 1: Step 1 (Static)

  // 2: This step moves between x: 200 and x: 400 once stepped on
  {
    x: 240,
    y: 270,
    w: 140,
    h: 16,
    isMoving: true,
    speed: 2,
    minX: 200,
    maxX: 400,
    triggered: false,
  },

  // 3: This step moves between x: 400 and x: 600 once stepped on
  {
    x: 440,
    y: 210,
    w: 140,
    h: 16,
    isMoving: true,
    speed: -2,
    minX: 400,
    maxX: 600,
    triggered: false,
  },

  { x: 620, y: 140, w: 140, h: 16 }, // 4: Step 4 (Static)
  { x: 340, y: 120, w: 100, h: 16 }, // 5: Secret high center island (Static)
];

// ------------------------------------------------------------
// PLAYER (SUSHI) OBJECT
// ------------------------------------------------------------
let player = {
  x: 100,
  y: 100,

  vx: 0, // horizontal velocity
  vy: 0, // vertical velocity

  r: 20, // hit-box radius (total width/height will be 40px)

  // Movement tuning variables
  speed: 0.55, // horizontal acceleration per frame
  maxSpeed: 4.5, // maximum horizontal speed
  jumpForce: -12, // upward velocity applied when jumping
  friction: 0.78, // horizontal slowdown when no key is pressed

  onGround: false, // tracks whether the player is standing on something
};

// ------------------------------------------------------------
// PHYSICS CONSTANTS & VISUAL CONFIG
// ------------------------------------------------------------
const GRAVITY = 0.6; // downward force added to vy every frame
const PLATFORM_COLOR = [255, 160, 50]; // warm orange

// ------------------------------------------------------------
// PRELOAD
// Runs once before setup() to ensure images are loaded.
// ------------------------------------------------------------
function preload() {
  bgImg = loadImage("assets/images/salmon_background_image.jpeg");
  sushiImg = loadImage("assets/images/sushi_icon_image.png");
}

// ============================================================
// setup()
// Runs once at the very start of the sketch.
// ============================================================
function setup() {
  createCanvas(800, 450);

  // Place player on top of the ground platform at the start
  player.y = platforms[0].y - player.r;
}

// ============================================================
// draw()
// Runs repeatedly in a loop (~60 frames per second).
// ============================================================
function draw() {
  // 1. Draw the custom salmon background image stretched to the canvas size
  image(bgImg, 0, 0, width, height);

  // 2. Process engine data, positions, and collisions
  handleInput();
  applyPhysics();
  updateMovingPlatforms();
  resolvePlatformCollisions();

  // 3. Draw the interactive game elements
  drawPlatforms();
  drawPlayer();
  drawHUD();
}

// ------------------------------------------------------------
// handleInput()
// Checks keyboard status and updates velocities.
// ------------------------------------------------------------
function handleInput() {
  // --- Horizontal movement ---
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) {
    // LEFT or A
    player.vx -= player.speed;
  }
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) {
    // RIGHT or D
    player.vx += player.speed;
  }

  // --- Clamp horizontal speed ---
  player.vx = constrain(player.vx, -player.maxSpeed, player.maxSpeed);

  // --- Apply friction when no horizontal key is pressed ---
  if (
    !keyIsDown(LEFT_ARROW) &&
    !keyIsDown(65) &&
    !keyIsDown(RIGHT_ARROW) &&
    !keyIsDown(68)
  ) {
    player.vx *= player.friction;
  }

  // --- Jump ---
  if ((keyIsDown(UP_ARROW) || keyIsDown(87)) && player.onGround) {
    // UP or W
    player.vy = player.jumpForce;
    player.onGround = false;
  }
}

// ------------------------------------------------------------
// applyPhysics()
// Applies gravitational acceleration and updates positions.
// ------------------------------------------------------------
function applyPhysics() {
  // Apply gravity pulling downward
  player.vy += GRAVITY;

  // Move player by current velocities
  player.x += player.vx;
  player.y += player.vy;

  // Keep player inside canvas borders horizontally
  player.x = constrain(player.x, player.r, width - player.r);

  // If player falls out of bounds below the canvas, reset to start position
  if (player.y > height + 100) {
    player.x = 100;
    player.y = platforms[0].y - player.r;
    player.vx = 0;
    player.vy = 0;
  }

  // Reset ground state assumption every frame
  player.onGround = false;
}

// ------------------------------------------------------------
// updateMovingPlatforms()
// Slides active moving platforms back and forth within their boundaries.
// ------------------------------------------------------------
function updateMovingPlatforms() {
  for (let i = 0; i < platforms.length; i++) {
    let p = platforms[i];

    // Only move if the platform handles movement AND the player has activated it
    if (p.isMoving && p.triggered) {
      p.x += p.speed;

      // Reverse direction if a boundary limit is passed
      if (p.x >= p.maxX || p.x <= p.minX) {
        p.speed *= -1;
      }
    }
  }
}

// ------------------------------------------------------------
// resolvePlatformCollisions()
// Resolves landing contacts and applies platform velocity to player.
// ------------------------------------------------------------
function resolvePlatformCollisions() {
  for (let i = 0; i < platforms.length; i++) {
    let p = platforms[i];

    // Player box edges
    let playerLeft = player.x - player.r;
    let playerRight = player.x + player.r;
    let playerBottom = player.y + player.r;

    // Platform block edges
    let platLeft = p.x;
    let platRight = p.x + p.w;
    let platTop = p.y;

    // 1. Check horizontal alignment
    let overlapsHorizontally = playerRight > platLeft && playerLeft < platRight;

    // 2 & 3. Check downward boundary landing alignment
    let landingOnTop =
      player.vy >= 0 && playerBottom >= platTop && playerBottom <= platTop + 20;

    if (overlapsHorizontally && landingOnTop) {
      player.y = platTop - player.r; // snap to platform surface
      player.vy = 0; // neutralize fall velocity
      player.onGround = true; // unlock jump trigger

      // Handle custom moving platform properties
      if (p.isMoving) {
        p.triggered = true; // Turn on the engine for this platform

        // Match player position updates to moving platform speed so they stay on top
        player.x += p.speed;
        player.x = constrain(player.x, player.r, width - player.r);
      }
    }
  }
}

// ------------------------------------------------------------
// drawPlatforms()
// Loops through the platforms array data and prints them out.
// ------------------------------------------------------------
function drawPlatforms() {
  fill(PLATFORM_COLOR[0], PLATFORM_COLOR[1], PLATFORM_COLOR[2]);
  noStroke();

  for (let i = 0; i < platforms.length; i++) {
    let p = platforms[i];
    rect(p.x, p.y, p.w, p.h, 6); // 6px rounded corners
  }
}

// ------------------------------------------------------------
// drawPlayer()
// Draws your custom sushi image asset right over the player position.
// ------------------------------------------------------------
function drawPlayer() {
  push();
  // imageMode(CENTER) ensures the physics coordinate aligns with the middle of the PNG
  imageMode(CENTER);

  // Draws the sushi image at player coordinates scaled to hit-box width/height (40x40)
  image(sushiImg, player.x, player.y, player.r * 2, player.r * 2);
  pop();
}

// ------------------------------------------------------------
// drawHUD()
// Displays user interaction controls text.
// ------------------------------------------------------------
function drawHUD() {
  fill(255); // White color text to ensure visibility on image background
  noStroke();
  textSize(13);
  textAlign(LEFT);
  text("Move: Arrow Keys or WASD   Jump: W or Up Arrow", 16, 24);
}

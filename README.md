# Wildlense Rangeeli - Bike Game

A 2D bike racing game built with PixiJS and Node.js.

## Features

- **Bike Controls:**
  - Right Arrow (→): Accelerate forward
  - Left Arrow (←): Move backward
  - Up Arrow (↑): Jump
  - Down Arrow (↓): Brake

- **Dynamic Bridges:** Bridges appear on the platform at timed intervals
- **Sound Effects:** 
  - Accelerate sound when accelerating
  - Brake sound when braking
  - Background game music
  - Animal sounds when bridges appear

## Setup Instructions

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Add Audio Files:**
   Place the following audio files in the `assets` folder:
   - `accelerate.mp3` - Sound for bike acceleration
   - `brake.mp3` - Sound for bike braking
   - `game-music.mp3` - Background music (loops continuously)
   - `animal.mp3` - Sound for animals (plays when bridges appear)

3. **Start the Server:**
   ```bash
   npm start
   ```

4. **Play the Game:**
   Open your browser and navigate to `http://localhost:3000`

## Game Mechanics

- The bike accelerates smoothly when you hold the right arrow key
- Press up arrow to make the bike jump
- Use left arrow to move backward
- Hold down arrow to brake and slow down
- Bridges spawn automatically:
  - First bridge appears after 1 minute
  - Second bridge appears 1 minute after the first
- The game includes physics with gravity and momentum
- The camera follows the bike as it moves forward

## Assets

The game uses the following assets from the `assets` folder:
- `bike.png` - The bike sprite
- `platform.jpg` - The ground platform
- `bridge.png` - First bridge type
- `bridge-2.png` - Second bridge type

## Technologies Used

- **PixiJS** - 2D WebGL renderer for graphics
- **Node.js** - Server runtime
- **Express** - Web server framework
- **HTML5 Audio API** - Sound effects and music

## Browser Compatibility

Works best in modern browsers that support:
- WebGL
- HTML5 Audio API
- ES6 JavaScript

Enjoy the game!

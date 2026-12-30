# Motion Lab — 2D Physics & Collision Simulator

A browser-based physics sandbox built with HTML, CSS, Canvas, and vanilla JavaScript. Change gravity and mass, switch collision modes, and experiment by dragging or adding objects.

## Features

- Real-time 2D motion with gravity and solid chamber walls.
- Circle-to-circle collision detection and impulse response.
- Elastic and inelastic presets plus a custom restitution slider.
- Mass control for the selected ball and the default mass for new balls.
- Drag to move and throw objects; click empty canvas space or use **Add a ball**.
- Pause, resume, and reset controls.
- Live object count, collision count, and kinetic-energy readout.
- Responsive layout and keyboard shortcuts: **Space** pauses/resumes, **A** adds a ball.
- Unit tests for the physics engine using Node's built-in test runner.

## Run it

You need Python 3 installed. From the project folder, start a local web server:

```powershell
python -m http.server 8000
```

Then open <http://localhost:8000> in your browser. Leave the terminal running while using the page; press `Ctrl+C` to stop the server. If `python` is not on PATH, try `py -m http.server 8000`.

## Run the tests

With Node.js installed, run:

```powershell
node --test
```

No `npm install` is needed; tests use Node's built-in test runner.

## How to use it

- **Drag a ball** to move it. Its release direction and speed become its velocity.
- **Click empty space** to add a ball at that point.
- **Selected mass** changes the selected ball. If no ball is selected, the value becomes the default for new balls.
- **Gravity** controls downward acceleration.
- **Elastic** sets restitution to 1, preserving relative normal speed during an impact.
- **Inelastic** sets restitution to 0.55, reducing relative speed after impact.
- **Restitution** lets you tune the bounce from 0 (no bounce) to 1 (elastic).

## Physics model

The simulation uses circular rigid bodies, a fixed time step, gravity, and an impulse-based collision response. Position correction reduces overlap after impacts. Walls use the same restitution coefficient. Kinetic energy is `½mv²` summed across balls; it does not include gravitational potential energy. The educational model omits rotational motion, friction, angular momentum, and continuous collision detection.

## Project structure

```text
index.html             App layout and controls
styles.css             Responsive visual design
src/main.js            Canvas rendering, interaction, and animation loop
src/physics.js         Motion and collision calculations
tests/physics.test.js  Automated physics checks
README.md              Run instructions and physics notes
```



# Cybersecurity Parkour

Andrew Gole, CTO of Xceltek, has a print job to collect, a meeting to start and a runaway robot to catch. He could take the aisle. He has other plans.

[Play on GitHub Pages](https://da3daluscode.github.io/cybersecurity-parkour/)

## Play locally

From the repository root, with Node.js and npm installed, run

```sh
cd app
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4177 --strictPort
```

Open [the local build](http://127.0.0.1:4177/cybersecurity-parkour/) in a browser with WebGL 2 and hardware acceleration. For development, `npm run dev` serves the source at the path printed by Vite.

Choose **Start shift** or press **Enter**. The timer starts when you move. The sticky note shows your next stop. Keep holding forward through the automatic turns, or turn off **Auto turn** in Settings. **Sam’s robot** jumps straight into the executive demo.

**Explore building** opens eight starting points. **Water break** fills the orange bottle at the cold tap. Return it to the standing desk for a one-time 500 points during that visit. Coffee comes in a ceramic mug. Choose **Andrew’s office** for the CTO’s standing L-shaped desk and sliding glass doors. The front office and south wing share a floor. Walk through the connecting doors or take the elevator to the executive suite, roof or server room. There are 63 lost memos to collect in a single free-roam session. Changing floors preserves the collection. Returning to the title screen starts a new hunt.

Try **Rooftop AC units** to practice mantling. Move toward the first unit and hold Jump. Release forward once Andrew grabs the lip. Sprint across the top and jump just before the far edge to clear the 3.94 m gap. The same grab works on solid desks, counters, crates and equipment with space to stand. Screens, rails and thin dividers cannot support a mantle.

| Control | Action |
| --- | --- |
| WASD or arrows | Walk and steer |
| Shift | Sprint. Approach a low desk with enough speed to vault automatically. |
| Space | Jump. Hold for height and to catch a reachable ledge on the way up or down. |
| Space beside a wall | Sprint along the wall and jump to run along it. Tap again to kick away. |
| C or Ctrl | Slide while moving. Hold on landing from a long fall to roll. |
| Mouse or Q and E | Turn the camera. Start and Resume capture the mouse. Scroll to zoom. If capture is unavailable or switched off, the camera follows your movement. |
| E near an elevator | Choose a destination in free roam. You can also pause and select **Change floor**. |
| G | Face the current objective |
| F | Yell “CYBERSECURITY!” between stunts |
| V | Signature yell. Finish the current stunt, then face the camera and raise one index finger. |
| R | Return to the last stop and lose the combo |
| Esc or P | Pause |
| M | Toggle sound |
| B | Show the skeleton and collision inspector |

On a touchscreen, drag the left stick to move and push it to the edge to sprint. Swipe the scene to aim. The right buttons handle jumping, sliding, yelling and turning toward the target.

## Campaign

1. **Morning rounds** takes you from the sales floor through the copy room and kitchen to the meeting and back to your desk. Jump from the top step onto the conference table. Slide under the standing desk on the way home.
2. **South wing** runs through reception, training, the recording balcony and dispatch. Slide under the equipment stand and scan the shipment.
3. **Sam’s robot** starts in the executive gallery. Step into the circle by the prototype. Sam calls for help from his private office at the back of the floor. The call pauses the clock and Space skips it. Chase the prototype through the three power stations. Get within three metres and press F or tap Yell to trigger the voice override. The game uses a button input and never requests the microphone.
4. **On the roof** starts near the outdoor lunch tables. Take the steps to the weather mast, climb the exchanger, slide under the pipes, read the meter and get back to the elevator.
5. **Server room** takes you into a shaking data center. Check the cluster, confirm replication and return the spare host to service. At the migration console, choose three batches with **1** and **2**, undo with **Z** and confirm with **Enter**. Tap the on-screen controls on mobile. Aim for equal load, then get to the last console to verify it. **Reduce motion** disables the shaking.

**Next shift** or Enter continues the campaign. You can also pick any main shift immediately. The title screen selects your first unfinished shift when you return. Close-ups and the migration planner pause the timer. Press Space or tap Skip during a close-up to get moving again.

## Bonus runs and progression

1. **Paper chase** reverses the route and requires five yellow memos. If you reach the last leg short of five, the arrow points to a missing memo.
2. **Out of office** gives you a minute to finish two circuits.

Morning rounds unlocks Paper chase, which unlocks Out of office. Chain moves within 3.25 seconds for a multiplier up to ×8. Vary your tricks for full credit. Each trick pays up to five times per leg, at least 2.25 metres apart. Resetting breaks the combo. Memos pay 75 points. Earn a star for finishing, one for beating par and one for a shift-specific 500-point challenge. XP unlocks six titles and quarter-zip colors in Settings. Personal records, progression and settings stay on this browser. The security camera replay covers the last 90 seconds of movement and skips close-ups.

## Movement lab

Choose **Movement lab** on the title screen. Press 1 through 9 to run walking and sprinting, turning, stairs, uneven pallets, falling and recovery, a desk vault, a wall run, a slide or a heavy impact. Press 0 to explore freely. **K** freezes time, **.** advances one simulation step and **T** toggles quarter speed. Use the hit buttons to compare a forearm, shin and chest impulse. Drag to orbit and scroll to inspect a pose.

The overlay shows bones in turquoise, joint limits in gold, body collision capsules in blue, solid scenery edges in orange, hand and foot IK targets in pink and recent impulses in red. It reports frame rate, render scale, draw calls and triangles. The limits show the allowed rotation in each joint’s parent frame.

## How it runs

- The browser constructs the office and skinned characters locally. The geometry and movement controller share a layout in metres. The gameplay clock advances at 60 Hz, with two collision substeps. Traversal curves drive the root across furniture. Blended poses, limb IK, stance locks and inertial corrections drive the skeleton.
- Impact reactions use constrained body segments and localized forces anchored to the player controller. Contact uses simplified shapes. The solver does not simulate individual clothing vertices or every finger against the room.
- Auto graphics adapts resolution. Performance disables the lens pass and live shadows and uses lower resolution. Quality favors detail. Reduce motion cuts impact shake and speed zoom.
- Five local MP3s provide the AI voices. Andrew cycles through three takes of “CYBERSECURITY!”, Sam calls for help and the server room announces a successful rebalance. The browser mixes the dialogue and effects using Web Audio. Playback needs no API key or voice service.
- The menu illustration in `app/public/desk-vault.webp` is separate from the real-time game. The reference photographs are not distributed.

## Hosting

Vite builds a static site in `app/dist` with the base path `/cybersecurity-parkour/`. The [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) workflow tests and builds the app on a push to `main` and uploads only that folder. A local build leaves the public site untouched. The machine running the browser renders the 3D scene.

## Online high scores

On the published site, select **Post score** after finishing a shift to submit 2–4 public initials. The **High scores** menu has a top ten by points and another by time for each shift. Each browser keeps one personal best on each board. A better run can update either board independently. Clearing browser data resets your local progress and identity. It does not erase previous submissions.

The browser submits a random device ID, initials, shift and a compact record of scoring events. A Cloudflare Worker replays those events, checks checkpoint order and travel times, and computes the score. D1 keeps a hash of the ID, public initials, score, time, board, shift, season and posting time. These checks discourage casual score editing. They do not reproduce every frame of browser physics. The game works without a connection to the score service. Local previews keep rankings offline.

The Worker is deployed separately from Pages. For local testing, install dependencies in both app and scores, then run these commands from scores.

~~~sh
npm run check
npx wrangler d1 execute cybersecurity-parkour-scores --local --file schema.sql
npm run dev -- --local --port 8792
~~~

Run **node test-local.mjs** from a second terminal in scores. Keep the deployed Worker and game on the same scoring rules when updating the game. The Worker imports scoring and layout from the app, so deploy it from this repository. Cloudflare credentials stay outside GitHub and the game bundle.

## Planned injury system

This idea is reserved for a later version. A hard landing could injure a foot, a sideways collision could hurt a hip and catching a fall could strain a wrist. Offer a choice to see a doctor and spend part of a shift recovering, or keep playing and hope the injury clears. Ignoring an injury could carry its effects into the next shift. Show the tradeoff before the player chooses, then reflect the affected joint in the stride, balance or choice of vaulting hand. Current impacts and recoveries have no lasting injury effects.

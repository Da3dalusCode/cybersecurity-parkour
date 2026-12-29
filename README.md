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

Choose **Start shift** or press **Enter**. The timer starts when you move. The sticky note shows your next stop. Follow the yellow arrow into the floor ring. You can also walk right up to the marked equipment. Keep holding forward through the automatic turns, steer to take over, or turn off **Auto turn** in Settings. **Sam’s robot** jumps straight into the executive demo.

**Explore building** has eleven starting points. Take the elevator or use **Change floor** to move between the office, executive suite, roof, server room and Cytek. The sticky note counts the lost memos across every floor. Changing floors preserves the collection. Returning to the title starts a new hunt. Try **Water break** to deliver the orange bottle for 500 points, or step straight into Andrew’s or Fadi’s office.

Run within arm’s reach of the steaming takeaway cup on an espresso cart for 25% more speed for five seconds. Each floor has one cart, a step off the main route. Cups disappear when collected and stay gone across resets. The kitchen stop still serves a fresh mug on the second lap.

**Landing practice** starts on the Cytek library mezzanine. Sprint straight off the edge and hold C as you land to roll. A hard landing without a roll can break Andrew’s foot. The game pauses for the decision. Press **1** to spend four seconds recovering or **2** to keep going with a limp and 20% less speed. Finish a shift to clear the limp, or choose care from Pause. A second hard landing while limping means surgery. Recovery then takes eight seconds and ignoring it costs 35% speed until treated. The injury carries over through restarts. Recovery uses the shift clock.

Try **Rooftop AC units** to practice mantling. Move toward the first unit and hold Jump. Release forward once Andrew grabs the lip. Sprint across the top and jump just before the far edge to clear the 3.94 m gap. The same grab works on solid desks, counters, crates and equipment with space to stand. Screens, rails and thin dividers cannot support a mantle.

| Control | Action |
| --- | --- |
| WASD or arrows | Walk and steer |
| Shift | Sprint. Approach a low desk with enough speed to vault automatically. |
| Space | Jump. Hold for height and to catch a reachable ledge on the way up or down. |
| Space beside a wall | Sprint along the wall and jump to run along it. Tap again to kick away. |
| Space during a slide | Jump as you leave a bench to carry your speed and earn 180 extra points. |
| C or Ctrl | Slide while moving. Hold on landing from a long fall to roll. |
| Mouse or Q and E | Turn the camera. Start and Resume capture the mouse. Scroll to zoom. Turn off Mouse look to drag instead. A and D move sideways without turning the camera. |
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

1. **Morning rounds** starts on the sales floor. Take the build sheet into the demo studio, collect the kit, rehearse on stage and pick up the client’s notes. Print the handouts, get coffee and take the meeting. Jump from the top step onto the conference table. Slide under the standing desk on the way home.
2. **South wing** starts in reception. Get the training shoot rolling, collect the prop list and take the demo kit back. Run the loading bridge to open bay four, release the shipment, then scan it and return the manifest.
3. **Sam’s robot** starts in the executive gallery. Step into the circle by the prototype. Sam calls for help from his private office at the back of the floor. The call pauses the clock and Space skips it. Follow the prototype into fabrication, shut down the test track and chase it over the control deck. Double back through the design office to disable the battery and reach the relay. Get within three metres and press F or tap Yell to trigger the voice override. The game uses a button input and never requests the microphone.
4. **Incident response** starts with a call from Fadi Basma at Cytek reception. Get the flagged invoice from Finance, recover the original, compare it with Purchasing and take the evidence to Security. Confirm containment, print the incident response report, get the client’s signature in the boardroom and collect Fadi’s tea at the kettle. Deliver both to his office. The espresso carts still give Andrew a speed boost. You can walk the whole route. For the 500-point challenge, jump onto the conference table and slide across it during the meeting.
5. **On the roof** starts near the outdoor lunch tables. Take the steps to the weather mast, climb the exchanger, slide under the pipes, read the meter and cross the bridge. Check the water tank and antenna, switch on the beacon, roll off the deck and restore the glasshouse vents and irrigation before returning to the elevator.
6. **Server room** takes you into a shaking data center. Check the cluster, restart the pump, switch to backup power and restore the cooling loop. Then confirm replication and return the spare host to service. At the migration console, choose three batches with **1** and **2**, undo with **Z** and confirm with **Enter**. Tap the on-screen controls on mobile. Aim for equal load, then get to the last console to verify it. **Reduce motion** disables the shaking.

During Fadi’s call, press **H** or tap **Library route** for a detour after the copier. Follow the stairs, take the memo, sprint off the mezzanine and hold C in the air. A clean roll within five seconds of the pickup earns 1,500 extra points. Release C before the table slide. Skip the call or let it finish for the direct route.

In the front office, South wing and Cytek, people react to nearby stunts and yells. They calm down after a quiet stretch. Their remarks have no effect on the clock or your score.

**Next shift** or Enter continues the campaign. All eight shifts, including the bonus runs, are available from **Choose shift** immediately. The title screen selects your first unfinished shift when you return. Close-ups and the migration planner pause the timer. Press Space or tap Skip during a close-up to get moving again.

## Bonus runs and progression

1. **Paper chase** reverses the route and requires five yellow memos. If you reach the last leg short of five, the arrow points to a missing memo.
2. **Last pickup** gives you 100 seconds to finish an office lap and a longer studio delivery run.

On the returns aisle, repair line and cold aisle, look for the striped wall. Jump alongside it to clear a case with a wall run instead of a vault. Use the side ramps to avoid drops, or hold Slide as you land to roll.

Chain moves within 3.25 seconds for a multiplier up to ×8. Vary your tricks for full credit. Each trick pays up to five times per leg, at least 2.25 metres apart. Resetting breaks the combo. Memos pay 75 points. Earn a star for finishing, one for beating par and one for a shift-specific 500-point challenge. XP unlocks six titles and quarter-zip colors in Settings. Personal records, progression and settings stay on this browser. The security camera replay covers the last 180 seconds of movement and skips close-ups.

Finish any shift to unlock **Overtime** on that route. Each memo adds one second to the countdown. Your first Overtime win on each route earns a stamp and 250 extra XP. One stamp unlocks Cytek teal and all eight unlock Champagne. Checkpoint splits compare against your fastest completion of this layout. Older layouts keep their earned stars, points, XP and stamps. The longer routes start a fresh personal timer. Overtime and regular runs contribute to the same high score.

## Movement lab

Choose **How to play → Movement lab**. Press 1 through 9 to run walking and sprinting, turning, stairs, uneven pallets, falling and recovery, a desk vault, a wall run, a slide or a heavy impact. Press 0 to explore freely. **K** freezes time, **.** advances one simulation step and **T** toggles quarter speed. Use the hit buttons to compare a forearm, shin and chest impulse. Drag to orbit and scroll to inspect a pose.

The overlay shows bones in turquoise, joint limits in gold, body collision capsules in blue, solid scenery edges in orange, hand and foot IK targets in pink and recent impulses in red. It reports frame rate, render scale, draw calls and triangles. The limits show the allowed rotation in each joint’s parent frame.

## How it runs

- The browser constructs the office and skinned characters locally. The geometry and movement controller share a layout in metres. The gameplay clock advances at 60 Hz, with two collision substeps. Traversal curves drive the root across furniture. Blended poses, limb IK, stance locks and inertial corrections drive the skeleton.
- Impact reactions use constrained body segments and localized forces anchored to the player controller. Contact uses simplified shapes. The solver does not simulate individual clothing vertices or every finger against the room.
- Auto graphics adapts resolution. Performance disables the lens pass and live shadows and uses lower resolution. Quality favors detail. Reduce motion cuts impact shake and speed zoom.
- Six local MP3s provide Andrew’s three takes of “CYBERSECURITY!”, Sam’s call for help, Fadi’s phone call and the successful rebalance announcement. The browser mixes dialogue and effects using Web Audio. Playback needs no API key or voice service.
- The menu illustration in `app/public/desk-vault.webp` is separate from the real-time game. The reference photographs are not distributed.

## Hosting

Vite builds a static site in `app/dist` with the base path `/cybersecurity-parkour/`. The [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) workflow tests and builds the app on a push to `main` and uploads only that folder. A local build leaves the public site untouched. The machine running the browser renders the 3D scene.

## Online high scores

Select **Post score** after a successful shift and enter your full name (up to 64 characters). A single completed shift qualifies. The overall top ten sums each player’s best posted points per shift. Equal totals favor less total time and then the earlier submission. A retry replaces the previous run if it scores higher or ties in less time.

The published game submits the public name, random browser ID, shift and scoring events. A Cloudflare Worker checks checkpoint order and travel times and computes the score. These checks discourage casual score editing without simulating every frame. D1 stores a hash of the ID, name, season, shift, score, time and posting time. The browser ID identifies the player, so posting a new name updates the same entry. Clearing browser data resets local progress and identity and leaves the public results in place. Local previews use a separate, device-only leaderboard grouped by name.

The Worker is deployed separately from Pages. For local testing, install dependencies in both app and scores, then run these commands from scores.

~~~sh
npm run check
npx wrangler d1 execute cybersecurity-parkour-scores --local --file schema.sql
npm run dev -- --local --port 8792
~~~

Run **node test-local.mjs** from a second terminal in scores. For a release, apply `scores/schema.sql` first, deploy the matching Worker from this repository, then update Pages. The migration imports previous points records once per player and shift, leaving the old table intact. Reapplying it after the switch picks up any remaining improvements from the old Worker. Keep Cloudflare credentials outside GitHub and the game bundle.

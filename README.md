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

Choose **Start shift** or press **Enter**. The clock starts when you move. Follow the sticky note and yellow marker. A bent arrow previews the next turn and counts down the distance. Turn when the arrow moves to the side. A U-turn means the route is behind you. Touch the edge of the ring or walk up to the marked equipment. Andrew’s body counts, so a glancing pass works. During a pickup, press **G** or tap the turn arrow to leave facing the next stop.

**You control every turn and vault.** Sprint toward the striped desks and tap **Space** once per vault. Hit the gold part of the gauge for a faster hand plant. The gold carpet bands mark this timing on the way to the printer. If you get stuck against a desk, hold **Space** to climb over it. The side aisles are open too.

**Explore building** has eleven starting points. Take the elevator or use **Change floor** to move between the office, executive suite, roof, server room and Cytek. The sticky note counts the lost memos across every floor. Changing floors preserves the collection. Returning to the title starts a new hunt. Try **Water break** to deliver the orange bottle for 500 points, or step straight into Andrew’s or Fadi’s office.

Pass within arm’s reach of any side or corner of a stocked espresso cart for 25% more speed for five seconds. Each floor has one cart, a step off the main route. The sign changes to **Empty** when the cup is gone. Resets don’t refill carts. The built-in kitchen brewer also serves a cup on an early visit and a fresh mug for each required coffee stop.

**Landing practice** starts on the Cytek library mezzanine. Sprint straight off the edge and hold C as you land to roll. A hard landing without a roll can break Andrew’s foot. The game pauses for the decision. Press **1** to spend four seconds recovering or **2** to keep going with a limp and 20% less speed. You can get treatment later from Pause. A second hard landing while limping means surgery. Recovery then takes eight seconds and ignoring it costs 35% speed until treated. Resetting to a checkpoint keeps the injury. Restarting the level or starting a new run restores full speed. Recovery uses the shift clock. During surgery two medics run in, kneel and wrap Andrew’s foot. The bandage is visible only during the eight-second cutaway. Reduce motion holds a still view of the treatment.

Try **Rooftop AC units** to practice mantling. Move toward the first unit and hold Jump. Release forward once Andrew grabs the lip. Sprint across the top and jump just before the far edge to clear the 3.94 m gap. The same grab works on solid desks, counters, crates and equipment with space to stand. Screens, rails and thin dividers cannot support a mantle.

| Control | Action |
| --- | --- |
| WASD or arrows | Walk and steer |
| Shift | Sprint. Tap Space on approach to vault a low desk. |
| Space | Jump. Hold for height or to catch a reachable ledge on the way up or down. |
| X | Spend a charged Rush for 30% more sprint speed. |
| Space beside a wall | Sprint along the wall and jump to run along it. Tap again to kick away. |
| Space during a slide | Jump as you leave a bench to carry your speed and earn 180 extra points. |
| R or Z | Roll forward from a standstill or walk. Sprint into a dive roll on open ground. Tap Jump as you come up to jump or vault. |
| C or Ctrl | Slide while moving. Hold on landing from a long fall to roll. |
| Mouse or Q and E | Turn the camera. Start and Resume capture the mouse. Scroll to zoom. Turn off Mouse look to drag instead. A and D move sideways without turning the camera. |
| E near an elevator | Choose a destination in free roam. You can also pause and select **Change floor**. |
| G | Face the current objective |
| F | Knock when standing at the hidden entrance. Elsewhere, yell “CYBERSECURITY!” between stunts. |
| V | Signature yell. Finish the current stunt, then face the camera and raise one index finger. |
| Backspace | Return to the last stop and lose the combo and Rush. |
| T at results | Retry the shift. R is reserved for rolling during a run. |
| Esc or P | Pause |
| M | Mute all audio or restore the previous mix. |
| B | Show the skeleton and collision inspector |

On a touchscreen, drag the left stick to move and push it to the edge to sprint. Swipe to turn. Tap Jump for each vault. Tap Roll at low speed for a short roll or at a sprint for a dive. Tap the gold Rush button when you want the burst. The other buttons handle sliding, yelling and facing the target.

**Music** starts on your first click, tap or Enter. The title and pause screens have a switch for **Out of Office**, an original ’80s rock track with a 104-second loop. The browser remembers your choice and respects older muted saves. Settings lets you turn voices and effects on or off separately. The music pauses with the game, lowers during dialogue and resumes where it left off.

## Rush and ghost races

Link three scoring tricks within 3¼ seconds of one another to charge **Rush**. At least one must be something other than a jump. Save it for a straightaway or spend it immediately. A stumble or reset loses the charge. Rush lasts three seconds and each different trick you score during it adds 0.8 seconds once. Coffee and Rush use the better speed bonus while they overlap.

Try banking Rush through the first left turn. Trigger it as you approach the first cart after the build sheet. Vault the cart, slide under the standing bench and jump as you come out. Three different tricks in one burst earn a **hat trick** if you finish. The first one on each shift pays 250 XP. Earn one to unlock the Ultraviolet quarter zip and all eight for Flame.

Every completed shift records Andrew’s movements, including solo runs. Your browser keeps your fastest run for each shift with separate recordings for regular play and Overtime. Choose **Race a ghost** on the title or results screen to run solo, chase **My best**, or pick someone in the overall top five. The picker opens automatically when starting from the menu with a personal ghost available. Turn off **Race a ghost** in Settings to skip this prompt and hide the ghost. Recording stays on.

The cyan runner fades up close, pauses with the clock and never blocks you. The finish screen shows who won and by how much. Press **T** at results to retry with the same choice. Choosing **My best** uses your latest personal best on each retry.

The results show your biggest time loss on a single leg compared with your previous fastest complete run. This comparison uses the same personal splits as the checkpoint display, including runs from either clock mode.

## Campaign

1. **Morning rounds** starts on the sales floor. Take the build sheet into the demo studio, collect the kit, rehearse on stage and pick up the client’s notes. Print the handouts, get coffee and take the meeting. Jump from the top step onto the conference table. Slide under the standing desk on the way home.
2. **Warehouse** starts at dispatch. Image the client PCs, test the network switches and pack the order. Run into the ring at Quality Control, cross the loading bridge, open bay four and send the shipment. Pick up the label and scan the order on your way back.
3. **Sam’s robot** starts in the executive gallery. Step into the circle by the prototype. Sam calls for help from his private office at the back of the floor. The call pauses the clock and Space skips it. The prototype paces itself ahead of you until the relay. Follow it into fabrication, shut down the test track and chase it over the control deck. Double back through the design office to disable the battery and reach the relay. Get within three metres and press F or tap Yell to trigger the voice override. The game uses a button input and never requests the microphone.
4. **Incident response** starts with a call from Fadi Basma at Cytek reception. Get the flagged invoice from Finance, recover the original, compare it with Purchasing and take the evidence to Security. Confirm containment, print the incident response report, get the client’s signature in the boardroom and collect Fadi’s tea at the kettle. Deliver both to his office. The espresso carts still give Andrew a speed boost. You can walk the whole route. For the 500-point challenge, jump onto the conference table and slide across it during the meeting.
5. **On the roof** starts near the outdoor lunch tables. Take the steps to the weather mast, climb the exchanger, slide under the pipes, read the meter and cross the bridge. Check the water tank and antenna, switch on the beacon, roll off the deck and restore the glasshouse vents and irrigation before returning to the elevator.
6. **Server room** takes you into a shaking data center. Check the cluster, restart the pump, switch to backup power and restore the cooling loop. Then confirm replication and return the spare host to service. At the migration console, choose three batches with **1** and **2**, undo with **Z** and confirm with **Enter**. Tap the on-screen controls on mobile. Aim for equal load, then get to the last console to verify it. **Reduce motion** disables the shaking.

During Fadi’s call, press **H** or tap **Library route** for a detour after the copier. Follow the stairs, take the memo, sprint off the mezzanine and hold C in the air. A clean roll within five seconds of the pickup earns 1,500 extra points. Release C before the table slide. Skip the call or let it finish for the direct route.

<details>
<summary>Warehouse secret and shortcut</summary>

After Network Test (stop 3), follow the yellow arrows straight through the green Rack Assembly doorway. Step off the right side of the deck beside the first pallet. Approach the front of Rack 07 and press **F** or tap **Knock**. The shelf slides out of the way. Go through the opening and approach Loai and Logan at the table.

The clock pauses at the table. Pick red (**1**) or black (**2**) for one spin, or pass with **Space**. A match earns **10,500 points** and unlocks the back door to the label printer. Zero earns **12,000 points** and opens a route straight to dispatch. Hold **W** or choose **Sprint out** to push off at full speed. Steer through the open shutter. Once you clear it, Backspace returns you to its far side until you reach the next stop. A miss adds five seconds. If you lose or pass, head back out through the shelf to the patch panels. All routes use the same leaderboard.

</details>

In the front office, Warehouse and Cytek, coworkers ahead of you turn, flinch, raise their hands and comment on stunts. Look for the yellow exclamation marks. They calm down after a quiet stretch. Their remarks have no effect on the clock or your score.

**Next shift** or Enter continues the campaign. All eight shifts, including the bonus runs, are available from **Choose shift** immediately. The title screen selects your first unfinished shift when you return. Close-ups and the migration planner pause the timer. Press Space or tap Skip during a close-up to get moving again.

## Bonus runs and progression

1. **Paper chase** reverses the route and requires five yellow memos. If you reach the last leg short of five, the arrow points to a missing memo.
2. **Last pickup** gives you 100 seconds to finish an office lap and a longer studio delivery run.

In the quality control aisle, repair line and cold aisle, look for the striped wall. Jump alongside it to clear a case with a wall run instead of a vault. Use the side ramps to avoid drops, or hold Slide as you land to roll.

Chain moves within 3.25 seconds for a multiplier up to ×8. Vary your tricks for full credit. Each trick pays up to five times per leg, at least 2.25 metres apart. Resetting breaks the combo. Memos pay 75 points. Earn a star for finishing, one for beating par and one for a shift-specific 500-point challenge. XP unlocks six titles and quarter-zip colors in Settings. Personal records, progression and settings stay on this browser. The security camera replay covers the last 180 seconds of movement and skips close-ups.

Finish any shift to unlock **Overtime** on that route. Each memo adds one second to the countdown. Your first Overtime win on each route earns a stamp and 250 extra XP. One stamp unlocks Cytek teal and all eight unlock Champagne. Checkpoint splits compare against your fastest completion of this layout. Older layouts keep their earned stars, points, XP and stamps. The longer routes start a fresh personal timer. Overtime and regular runs contribute to the same high score.

## Movement lab

Choose **How to play → Movement lab**. Press 1 through 9 to run walking and sprinting, turning, stairs, uneven pallets, falling and recovery, a desk vault, a wall run, a slide or a heavy impact. Press 0 to explore freely. **K** freezes time, **.** advances one simulation step and **T** toggles quarter speed. Use the hit buttons to compare a forearm, shin and chest impulse. Drag to orbit and scroll to inspect a pose.

The overlay shows bones in turquoise, joint limits in gold, body collision capsules in blue, solid scenery edges in orange, hand and foot IK targets in pink and recent impulses in red. It reports frame rate, render scale, draw calls and triangles. The limits show the allowed rotation in each joint’s parent frame.

## How it runs

- The browser constructs the office and skinned characters locally. The geometry and movement controller share a layout in metres. The gameplay clock advances at 60 Hz, with two collision substeps. Traversal curves drive the root across furniture. Blended poses, limb IK, stance locks and inertial corrections drive the skeleton.
- Impact reactions use constrained body segments and localized forces anchored to the player controller. Contact uses simplified shapes. The solver does not simulate individual clothing vertices or every finger against the room.
- Auto graphics adapts resolution. Performance disables the lens pass and live shadows and uses lower resolution. Quality favors detail. Reduce motion cuts impact shake and speed zoom.
- Local voice clips include Andrew’s three takes of “CYBERSECURITY!”, Sam’s call for help, Fadi’s phone call, the successful rebalance announcement and the roulette win. The win pairs [“Hurray!”](https://www.youtube.com/shorts/HN6SvH20nxk) with [“Free loot! Score!”](https://www.youtube.com/shorts/oVXxmJ3ii0g). The browser mixes dialogue, effects and the local music loop using Web Audio. Playback needs no API key or voice service.
- The menu illustration in `app/public/desk-vault.webp` is separate from the real-time game. The reference photographs are not distributed.

## Hosting

Vite builds a static site in `app/dist` with the base path `/cybersecurity-parkour/`. The [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) workflow tests and builds the app on a push to `main` and uploads only that folder. A local build leaves the public site untouched. The machine running the browser renders the 3D scene.

## Online high scores

Select **Post score** after a successful shift and enter a display name or alias (up to 64 characters). A single completed shift qualifies. The overall top ten sums each player’s best posted points per shift. Equal totals favor less total time and then the earlier submission. A retry replaces the previous run if it scores higher or ties in less time.

The published game submits the public name, random browser ID, shift, clock mode, scoring events and movement recording. Posting always includes the recording. Unposted runs stay on the device. A Cloudflare Worker checks checkpoint order and travel times and computes the score. For roulette the browser draws the pocket locally. The Worker checks for the table position after Network Test (or the old scanner fork for earlier recordings), accepts at most one outcome and replays the corresponding route or penalty. These checks discourage casual score editing without simulating every frame. D1 stores a hash of the ID, name, season, shift, score, time and posting time. It also keeps the highest-scoring posted recording per player, shift and mode, breaking ties by time. Only the current overall top five have public ghosts. A player with an older score can add a ghost by posting a new finish, even if the new score is lower. The browser ID identifies the player, so posting a new name updates the same entry. Clearing browser data resets local progress and identity and leaves the public results in place. Local previews use a separate, device-only leaderboard grouped by name.

The Worker is deployed separately from Pages. For local testing, install dependencies in both app and scores, then run these commands from scores.

~~~sh
npm run check
npx wrangler d1 execute cybersecurity-parkour-scores --local --file schema.sql
npx wrangler d1 execute cybersecurity-parkour-scores --local --file ghosts.sql
npm run dev -- --local --port 8792
~~~

Run **node test-local.mjs** from a second terminal in scores. On a fresh D1 database, apply `scores/schema.sql` followed by `scores/ghosts.sql`. For an existing deployment with the rankings view, apply only `scores/ghosts.sql` to add the recordings table. Deploy the matching Worker, then update Pages. Tabs running a build from before recording support need a reload and a new run to post a score. Keep Cloudflare credentials outside GitHub and the game bundle.

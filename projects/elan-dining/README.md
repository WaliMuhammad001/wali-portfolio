# Élan Dining

French restaurant reservations, menu planning and service operations. An independent WALI. portfolio project with a runnable build, complete editable source, migration files and automated tests.

## Start in three steps

1. Install Node.js 24 LTS and extract the whole ZIP. Open Terminal or PowerShell in the folder containing this README.
2. Run the two commands below. The first creates an optional staff account once. Store the generated password privately. Use a different email for customer registration.
3. Open [the local application](http://127.0.0.1:3101). For later starts run only the second command.

```sh
node server.mjs staff manager@example.test
node server.mjs
```

No npm install is needed for this prebuilt release. To work on the source, run `npm ci`, then `npm run build`, `npm run verify` and `npm start`. Restart the server after rebuilding. A source-only checkout needs the build step before the first launch. Use the exact local host shown above.

## Demonstration

1. Open the dinner menu. Select the duck breast and wild sea bass. The starter prices total €88. Pick a second course and check that the subtotal updates.
2. Reserve a table. Register when prompted. Choose dinner on a Tuesday through Saturday, change guest count to see unsuitable tables disabled, and choose a table. Include the dinner plan or remove it from this booking. Add an occasion note.
3. Open Account to see the confirmed sitting, reference, original menu selection and calendar download.
4. In a separate browser profile, sign in as staff. Open the service book and expand the customer name to see the note, menu and activity. Move the booking to another sitting and verify it in the customer account.
5. Mark a dish sold out under Edit menu, refresh the customer menu and confirm it cannot be added. Restore availability. Test cancellation with a different booking.

## Handover

- [Account](http://127.0.0.1:3101/account) handles registration, sign-in, history, cancellation and calendar files.
- [Dashboard](http://127.0.0.1:3101/desk) and [catalog editor](http://127.0.0.1:3101/manage) require a staff account.
- [Portfolio case study](http://127.0.0.1:3101/project) explains the design and booking rules.
- [Operations](docs/OPERATIONS.md) covers backups, password reset, installation and hosting.
- [Engineering](docs/ENGINEERING.md) covers data flow, API contracts, limits and tests.
- [CI template](docs/ci.yml) can be placed in a GitHub repository under .github/workflows/verify.yml.
- Third-party notices are included under notices. Review the relevant dependencies and imagery before commercial reuse.

The prebuilt server runs with Node and SQLite. The hosted preview uses separate private storage. This fictional project does not create appointments with an external business.

## Interactive 3D tour

Go to the fourth scene and choose the floor plan or table selector. Drag to orbit or use the rotation and zoom buttons. Select a numbered marker or its matching control below the model. Overview resets the camera. The model is an original stylized concept and is not a measured plan. Only the reservation form checks bookable inventory.

The viewer loads Three.js on demand. Edit geometry in app/design.ts, the orbit camera and lighting in app/model.ts and the interface in app/Tour.tsx and app/tour.css. The software renderer in app/software.ts projects the same scene with depth testing and simplified shading when WebGL2 is unavailable. The photo fallback keeps booking accessible if rendering fails. Reduced motion skips camera interpolation.

For a release check, open the tour, select each marker, change lighting, rotate, zoom, reset, then proceed to booking. Verify the chosen resource and exit without submitting. Also check Escape and reopening. The Node integration suite covers API behavior separately.

## Cinematic home page

The four scenes in app/Journey.tsx use native scrolling, previous and next controls, desktop chapter links, arrow keys, and reduced motion. Text and reservations remain normal HTML. app/camera.ts builds a Three.js scene from procedural geometry with projective textures and a moving perspective camera. Interiors use layered architectural depths with commissioned-style AI imagery. They are designed for the guided camera path and do not reproduce a measured building. WebGL2 and a CPU renderer use the same meshes. Image backdrops remain when the 3D module cannot load. The fourth scene links to a separate orbitable scale model and the original booking system.

To demonstrate, start at the top of the page, scroll slowly through all four scenes, use the last control to open the interactive plan and follow it to availability. Test the direct header shortcut too. Prices and availability are provided by the existing catalog and scheduling services.

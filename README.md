# Wali Muhammad | Mobile Software Developer
A professional showcase for Wali Muhammad. This website highlights individual work and clearly identifies team and concept projects.

**Run locally:** open `index.html` or `python3 -m http.server 8000`.

## Architecture
- `index.html`: semantic page and project navigation.
- `assets/style.css`: responsive layout, reduced-motion support and visual styles.
- `assets/app.js`: case-study data, project filters, accessible modal and interactive local walkthroughs.
- `assets/*.webp`: original visual assets used by the two concept flagship packages.
- `engineering/`: verified local test outcomes and selected non-sensitive source samples.
- `Wali_Muhammad_Resume.pdf`: public-contact résumé.

## Verification
On 30 December 2026, both original flagship packages passed their checksum manifests and executed their standalone/API test suites under Node.js 24.24.0 (5 passed each, 0 failed). See engineering/report.html and engineering/VERIFICATION.md. This is not a production availability or real-user claim. SafeHer is a team academic project and was not retested in that run.

## GitHub Pages
This portfolio is static and uses relative assets, so it can be served from a project subpath. No personal event repos, passwords, live database contents, real user records, production keys, or deployment credentials belong in this public repository. For complete backend walkthroughs, contact Wali. The original concept applications run independently; the interactive portfolio walkthroughs are local-only.

## Portfolio checks
```sh
node scripts/verify.mjs
```
Locally verified page assets, navigation, JavaScript syntax, five case study records and PDF signature. Browser smoke checks: category filter, reservation and viewing previews, SafeHer action explanation, note save/reopen, task addition/completion/removal, and engineering report. Mobile-responsive CSS implemented; dedicated device viewport tests are still recommended. Real native app and hosted backend UI tests are separate.

## Mobile-first revision
Mobile-first positioning and SafeHer-first project order. Earlier unverified projects removed from showcase. Date and integer guest count validation now checked by 13 automated tests. Run `node --test scripts/validation.test.mjs` along with static checks. A GitHub Actions workflow is prepared but not yet installed in the public repository. Current native screenshots and permission to share mobile source remain outstanding. Source archives for Élan and Altura are included as separate runnable downloads; the mobile source is not redistributed.

## Portfolio and code review
- Live portfolio: https://walimuhammad001.github.io/wali-portfolio/
- `projects/elan-dining/` and `projects/altura-estates/`: independent runnable concept projects with editable source, supplied release bundles and tests. Review their individual READMEs and third-party notices.
- Launch either using Node.js 24: change to its project directory and run `node server.mjs`; see its README for ports and optional staff setup.
- Verify each app using `npm run verify`. These are independent concepts with fictional business data, not customer deployments.
- MyNotes and SafeHer: native implementation summaries in `engineering/android-review.html`; employer/team code and credentials are not redistributed.
- CI workflow is included; until pushed, no GitHub Actions run is claimed.
- If committing manually, include the supplied release dist bundles explicitly with `git add -f projects/elan-dining/dist projects/altura-estates/dist`. Their own .gitignore files normally ignore build output; the checked-in standalone release is necessary for the no-install verification workflow.

Recruiter-first redesign: full-name header, concise role, direct source links and restrained responsive layout.

## Mobile project documentation
- [SafeHer](projects/safeher/)
- [MyNotes](projects/mynotes/)
- [Android To-Do](projects/android-todo/)

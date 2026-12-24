# Ethan Aji's website

## Change the words
Open `_data/content.yml`. Every project description, number, job and skill is in that one file.
On github.com, open the file, click the pencil, edit, then click Commit changes. The site updates in a minute or two.
If you break the formatting, GitHub emails you an error and the old site stays up.

The rear-width table and the picture descriptions are in `long-tail.html` and the other page files.

## Change a picture
Upload a new file with the same name to `assets/img/`. Remove location data from your own photos first.

## Change the PDF
Replace `assets/Ethan_Aji_Portfolio.pdf`. The PDF on this site leaves out the phone number, and your main PowerPoint does not.

## The interactive parts
- Moving air: `assets/js/flow.js`. The data in `assets/data/` comes from my own CFD runs.
- Spoiler you can drive: `assets/js/drive.js`. The rules are in `spoiler-logic.js`. If my Arduino code changes, change that file too and run `node tests/spoiler.test.mjs drive_profile.csv`.
- 3D tail: `assets/js/tail3d.js`.

## Put it online
1. Make a public repository on GitHub named `yourusername.github.io`.
2. Upload everything in this folder, including the folders that start with `_`.
3. Open Settings, then Pages. Choose "Deploy from a branch", then `main` and `/ (root)`.

## Other people's work
three.js (MIT), Amethysta (SIL Open Font License). Their licenses are next to the files.
GSAP and ScrollTrigger 3.15.1 (standard "no charge" license, https://gsap.com/standard-license).

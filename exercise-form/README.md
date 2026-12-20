# Exercise form images

`prompts.json` holds 285 prompts (95 exercises x 3 frames: start, middle, end). `prompts.md` is the same list in readable form. `poses.py` is the source of the pose descriptions.

## How to generate (Claude chat or Cowork, where unlimited works)
1. Attach `artifacts/forge-fit/assets/images/coach.png` as the reference image (FitBud).
2. Model: Seedream 5.0 Pro, aspect ratio 1:1, resolution 2k, unlimited on.
3. Run each prompt. Save the result as the `filename` in `prompts.json` (for example `exerciseSquat_1.png`) into `exercise-form/frames/`.
4. Check each trio: the pose must really change between frames and FitBud must look identical. Regenerate bad ones.

## Next steps (done by Claude Code once frames exist)
- Compose each trio into one 3-panel card (numbers, direction arrows, muscle highlight).
- Add localized step text (TR/EN/DE/FR/ES) in the app, not in the image.
- Show the card from the plan and from the coach chat when the user names the exercise.

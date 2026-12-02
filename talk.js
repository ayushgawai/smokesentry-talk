// Shared talk data for presenter.html (script, timers, Q&A) and guide.html (printable script).
// One entry per <section class="slide"> in deck.html, in the same order.
// say     = what to say, in natural spoken English (glance, don't read word for word)
// cue     = stage direction: what to click or which file to open in VS Code for the code walkthrough
// handoff = the last line before the next speaker takes over
// qa      = likely questions for this slide, answered by this slide's speaker
// secs    = target time for the slide
// Every number comes from runs/*/metrics_*.json, the latency JSONs, index/stats.json or the final report.
window.TALK = {
 "speakers": {
  "ayush": { "name": "Ayush Gawai",  "color": "#2dd4bf", "part": "Problem, architecture, data, evaluation, demo" },
  "naman": { "name": "Naman Chheda", "color": "#fbbf24", "part": "Temporal model and results" },
  "mansi": { "name": "Mansi Verma",  "color": "#f472b6", "part": "Detector, Grad-CAM, clouds" },
  "manav": { "name": "Manav Patel",  "color": "#60a5fa", "part": "Encoder, speed, lessons, team" }
 },
 "slides": [
  /* ================= AYUSH ================= */
  {
   "title": "Title", "who": "ayush", "secs": 30,
   "cue": "Before starting: VS Code open on the repo, replay app running at http://127.0.0.1:8000 in a browser tab.",
   "say": [
    "Hi everyone, we're Group 6, and this is SmokeSentry.",
    "I'm Ayush, and I'll hand over to Naman, then Mansi, then Manav.",
    "Behind me is a real camera frame, ten minutes after a fire started. Our goal is to catch that plume much earlier."
   ],
   "qa": [
    { "q": "Where is the image from?", "a": "HPWREN camera om-s-mobo-c, 30 September 2019. It's one of our held-out test fires in FIgLib, and our main demo fire." }
   ]
  },
  {
   "title": "The problem", "who": "ayush", "secs": 40,
   "say": [
    "This is the same camera, three minutes in. That little wisp in the circle is the whole fire: a few pixels, miles away.",
    "Each camera sends about one frame a minute, and there are hundreds of them. No person can watch them all.",
    "Detectors exist, but in one field test only about one alert in five was real smoke, because clouds and haze look a lot like smoke in a single frame."
   ],
   "qa": [
    { "q": "Where does 'one in five' come from?", "a": "Govil et al., 2020: a field deployment of a camera-based detector where about 20 percent of notifications showed real smoke." }
   ]
  },
  {
   "title": "How SmokeSentry works", "who": "ayush", "secs": 75,
   "cue": "Let the animation run; talk along with each stage as it appears (about 10 seconds end to end).",
   "say": [
    "Here's the whole system, and the animation follows a frame through it.",
    "A camera frame comes in, and we cut it into 45 overlapping tiles, so a tiny plume isn't lost in the wide view. The two highlighted tiles are where the smoke is.",
    "Every tile goes through DINOv2, a frozen vision transformer, which turns it into 384 numbers. We compute those once and cache them.",
    "Then the temporal part. A GRU looks at the last eight frames of each tile, along with the real time between frames, because real smoke grows and stays while clouds come and go.",
    "A small transformer combines all 45 tiles into one smoke probability. When it stays above a threshold, we raise the alarm. On this fire, that's 176 seconds after the first visible plume."
   ],
   "qa": [
    { "q": "Why tiles instead of the whole image?", "a": "Shrinking a 1856 by 1040 frame to 224 pixels erases a young plume. Tiles keep full resolution, and the 20-pixel overlap stops a plume on a tile edge from being cut in half." },
    { "q": "Why freeze and cache the encoder?", "a": "Encoding is the expensive step. Caching it once lets every temporal model train on stored features, so 42 temporal runs took about an hour." },
    { "q": "Where do the detector and Grad-CAM fit?", "a": "They're evidence layers in the app. They explain an alarm but never decide it. Mansi covers them." }
   ]
  },
  {
   "title": "Data", "who": "ayush", "secs": 50,
   "cue": "Code: open smokesentry/data/tiling.py and point at frame_to_tiles (5 × 9 tiles, 224 px, stride 204).",
   "say": [
    "Our data is FIgLib from the HPWREN camera network: 524 real fires and about 41 thousand frames, from forty minutes before smoke appears to forty minutes after.",
    "We split by fire, never by frame, so no view of a test fire is ever seen in training. That gives 64 validation and 57 test fires.",
    "Two things we found while exploring the data shaped everything else. Every split is about half smoke frames, so accuracy and F1 alone can fool you. And 98 fires have missing frames, which we never fill in.",
    "In VS Code, this is tiling.py. It's the one place the tile grid is defined, and every stage imports it."
   ],
   "qa": [
    { "q": "Why not use SmokeyNet's split?", "a": "Its split list wasn't reachable, so we made our own: by fire, a seeded hash, 60/20/20, with 2022 and later held out." },
    { "q": "How do you know which tile has smoke?", "a": "We don't have tile labels. FIgLib labels whole frames. The encoder learns tile scores with multiple-instance learning, which Manav shows later." },
    { "q": "Why 524 and not 526?", "a": "One sequence had no time offsets in its filenames, and one archive downloaded as a 150-byte file. Both are in our data notes." }
   ]
  },
  {
   "title": "Evaluation", "who": "ayush", "secs": 55,
   "cue": "Code: open smokesentry/temporal/alarm.py (alarm_mask), then smokesentry/eval/run_eval.py and show the --tune-on-val flag.",
   "say": [
    "To keep the numbers honest, we chose everything on the 64 validation fires, froze the code, and then scored the 57 test fires once.",
    "The alarm rule is simple: the probability has to stay above theta for k frames in a row, so a one-frame spike gets ignored.",
    "Here's that rule in alarm.py. The evaluation and the app share this exact function. And run_eval with tune-on-val re-derives the settings from validation predictions only.",
    "On the right are the metrics we report for every model: ranking metrics, precision and recall, time to detection, false alarms per camera-hour, and confidence intervals."
   ],
   "qa": [
    { "q": "What grid did you search for the alarm?", "a": "Theta from 0.30 to 0.90 in steps of 0.05, plus the tuned threshold, and k of 1, 2 or 3. We take the earliest alarm that stays under the false-alarm cap." },
    { "q": "What's the false-alarm cap?", "a": "A temporal model may not raise more false alarms than the single-frame baseline, so it can't win just by alarming more." },
    { "q": "What is penalized time to detection?", "a": "Like time to detection, but a missed fire counts as its whole post-ignition horizon, so a model can't look fast by skipping hard fires." }
   ]
  },
  {
   "title": "Watch it work + live demo", "who": "ayush", "secs": 120,
   "cue": "Let the replay loop once while you narrate, then switch to the app tab: split test · fire 20190930_FIRE_om-s-mobo-c · run temporal-gru-dinov2s-frozen-v1-T8-s2 · detector on · speed 200 · Play. Then switch the run to encoder-dinov2s-frozen-s0 to show the tile grid. If the app fails, play youtu.be/-1KdbJYoFGY.",
   "say": [
    "This animation is our real model output on a held-out fire, frame by frame.",
    "The chart is the GRU's smoke probability. Before ignition you'll see it go above the line a couple of times. Those are real false alarms, and we report them.",
    "Right after the fire starts, the score jumps to almost one, and the alarm fires at 176 seconds. The highlighted tiles are the encoder's tile scores, sitting right on the plume.",
    "Now let me show you the live app. It reads saved predictions and runs no model, so it doesn't need a GPU.",
    "Here's the same fire with the detector boxes, and if I switch to the encoder run, you can see the tile grid light up on the smoke.",
    "That's the system end to end. Naman will now show what the temporal models actually bought us."
   ],
   "handoff": "→ Naman: \"…what the temporal models actually bought us.\"",
   "qa": [
    { "q": "Why switch runs to show the tiles?", "a": "The temporal head's own tile output only trains on pre-ignition frames, because there are no tile labels, so it's near zero. The encoder's tile scores are the ones that localize smoke." },
    { "q": "How many false alarms on this fire?", "a": "Two, about nine and seven minutes before ignition. Across the test split, GRU T=8 raises about 2 false alarms per camera-hour, against 4.9 for the single-frame encoder." },
    { "q": "How were the demo fires chosen?", "a": "By eye, before looking at any model output: a clear plume, a cloudy morning and one with a missing frame." }
   ]
  },
  /* ================= NAMAN ================= */
  {
   "title": "Temporal model", "who": "naman", "secs": 65,
   "cue": "Code: open smokesentry/temporal/models.py and show TileTemporal.forward: each tile becomes a sequence, and dt is appended.",
   "say": [
    "Thanks, Ayush. So, does time actually help?",
    "This is tile 13 from that fire, over eight real frames. You can watch the smoke appear in the last one.",
    "Each frame's features go into a GRU cell, and the hidden state carries information forward, like that moving dot. Between frames we feed the real time gap, usually 60 seconds but sometimes more, so a missing frame isn't treated as normal.",
    "In models.py, this is the forward pass. Each tile becomes its own sequence, and the time gap is appended as an extra input.",
    "We compared no temporal model, LSTM, GRU and CfC, the liquid network, with windows of one to eight frames and three seeds each. Thanks to the cache, that's 42 runs in about an hour."
   ],
   "qa": [
    { "q": "What is CfC?", "a": "Closed-form continuous-time networks (Hasani et al., 2022), a 'liquid' network designed for irregularly sampled data. That's why it was our main hypothesis." },
    { "q": "Why three seeds?", "a": "So we can see the spread. Seed-to-seed differences in test AP reach about 0.02, so smaller gaps aren't meaningful." }
   ]
  },
  {
   "title": "Main results", "who": "naman", "secs": 45,
   "say": [
    "Here are the test results. The single-frame encoder is at 0.762 average precision.",
    "As the window grows, the bars climb, and GRU and LSTM with eight frames reach 0.795. That's a gain of 0.033, and the confidence interval over fires stays above zero.",
    "And false alarms drop from 4.86 to about 2 per camera-hour, less than half."
   ],
   "qa": [
    { "q": "Is +0.033 significant?", "a": "The bootstrap 95 percent interval over fires is +0.004 to +0.059, so it excludes zero. It's a modest but real gain, on three seeds and 57 fires." },
    { "q": "Why did scores drop from validation to test?", "a": "Every model dropped; GRU T=8 goes from 0.897 to 0.795. Test is a different set of fires, which is why we quote test as the headline." },
    { "q": "Why is the axis cut at 0.60?", "a": "To make differences of a few hundredths visible. On a half-positive split, an AP near 0.5 means no skill anyway." }
   ]
  },
  {
   "title": "Every seed", "who": "naman", "secs": 35,
   "cue": "Optional code: open smokesentry/eval/operating_points.py, line ~95, where each run gets a collapsed flag (val ROC-AUC below the config threshold).",
   "say": [
    "This chart shows every single run. Green dots trained fine, red dots collapsed to a constant output.",
    "GRU and LSTM never collapsed, not once in 18 runs. CfC, the liquid network, collapsed in 8 of 12, and was never better when it did train. So GRU is our pick."
   ],
   "qa": [
    { "q": "So is CfC worse?", "a": "On this data and with our recipe, it was unstable and showed no advantage. A different training recipe might change that." },
    { "q": "How do you define collapse?", "a": "Validation ROC-AUC below 0.70, which in practice means the output barely changes." }
   ]
  },
  {
   "title": "Alarm trade-off", "who": "naman", "secs": 40,
   "say": [
    "Finally, the alarms themselves. This plot trades detection delay against false alarms, and lower left is better.",
    "The best temporal model alarms after about three and a half minutes on test, against almost seven for the single frame, and with fewer false alarms.",
    "Numbers tell us how often it's right. Mansi will show you where the model actually looks, and where it gets fooled."
   ],
   "handoff": "→ Mansi: \"…where the model actually looks, and where it gets fooled.\"",
   "qa": [
    { "q": "Which GRU is on this slide?", "a": "GRU T=8 with the max aggregator, which had the best alarm trade-off. The previous slide's GRU T=8 uses the transformer. Both are in the report." },
    { "q": "How stable is 3.5 minutes?", "a": "The seed standard deviation is about 2 minutes, so we read it as roughly three minutes earlier." }
   ]
  },
  /* ================= MANSI ================= */
  {
   "title": "Detector", "who": "mansi", "secs": 40,
   "cue": "Code: open smokesentry/detector/train.py (YOLO11s on D-Fire).",
   "say": [
    "Thanks, Naman. I worked on the evidence layers, starting with a YOLO11s detector trained on the D-Fire dataset.",
    "On D-Fire it does great, 0.85 mAP for smoke. But on the FIgLib fires with public boxes, it drops to 0.26. D-Fire smoke is close and large, and our plumes are faint and far away.",
    "So in the app the boxes are an evidence layer. They help a person check an alarm, but they never decide it."
   ],
   "qa": [
    { "q": "Why not fine-tune it on FIgLib?", "a": "Only nine FIgLib fires have public boxes, and we keep them as an untouched check set. Fine-tuning on them would leave nothing to test on." },
    { "q": "How does it do as a frame classifier?", "a": "Test AP 0.690, below the DINOv2 encoder, and it catches about half the test fires within five minutes." }
   ]
  },
  {
   "title": "Grad-CAM", "who": "mansi", "secs": 55,
   "cue": "Code: open smokesentry/explain/gradcam.py (frame_heatmap), then smokesentry/explain/pointing.py (pointing_hit).",
   "say": [
    "Next, explanations. Watch the heatmap sweep in. This is Grad-CAM from our encoder on the demo fire.",
    "At three minutes, the heat sits on that faint wisp. At ten minutes, it covers the plume. And the model never saw a single smoke mask.",
    "To measure this, we ran a pointing game: is the hottest pixel inside the smoke box? Grad-CAM hits 48 percent of the time, about 59 times better than a random point.",
    "In gradcam.py we build a heatmap per tile and stitch the 45 tiles back into the frame, and pointing.py is the whole scoring rule in a few lines."
   ],
   "qa": [
    { "q": "Which layer do you take the heatmap from?", "a": "The last transformer block of DINOv2. We reshape its 256 patch tokens into a 16 by 16 grid per tile, then stitch the tiles together." },
    { "q": "Did you try other methods?", "a": "Grad-CAM++ too. It hit 23 percent, because it spreads attention wider, so its single peak lands in the small box less often." }
   ]
  },
  {
   "title": "When it fails", "who": "mansi", "secs": 35,
   "say": [
    "Heatmaps are just as useful when the model is wrong.",
    "On the left, four minutes before ignition, the model looks right at a cloud bank. That explains the false alarm.",
    "On the right, the real smoke is a tenth of a percent of the frame, and the model looks at bright haze instead. That made us check how big the cloud problem is."
   ],
   "qa": [
    { "q": "Is the cloudy fire one of the demo fires?", "a": "Yes, 20180827_Holyflareup_sp-e-mobo-c, our 'cloudy morning' fire, chosen by eye before seeing any model output." }
   ]
  },
  {
   "title": "Cloud false alarms", "who": "mansi", "secs": 40,
   "say": [
    "We tagged every validation and test fire as cloudy or clear. 47 of 121 are cloudy, and a second human tagger agreed with a kappa of 0.67.",
    "On cloudy fires, the single-frame encoder raises about 1.8 times more false positives. The temporal models shrink that gap, which is time helping again.",
    "Manav will now take you inside the encoder, and wrap up."
   ],
   "handoff": "→ Manav: \"…inside the encoder, and wrap up.\"",
   "qa": [
    { "q": "How were the cloud tags made?", "a": "From four pre-ignition frames per fire, with AI assistance, then checked by an independent human tagger on 20 random fires: 17 of 20 agree." },
    { "q": "What about the detector?", "a": "It shows no cloud gap (0.235 cloudy vs 0.264 clear), but it's weaker overall." }
   ]
  },
  /* ================= MANAV ================= */
  {
   "title": "Encoder and MIL", "who": "manav", "secs": 70,
   "cue": "Code: open smokesentry/encoder/models.py (DinoV2Tile), then smokesentry/encoder/train.py and point at mil_pool (logits.amax).",
   "say": [
    "Thanks, Mansi. Let's go inside the deep learning part.",
    "A tile is cut into 16 by 16 patches, so 256 tokens. They pass through 12 frozen transformer blocks of DINOv2, and come out as one 384-number feature for the tile.",
    "But we only know whether the whole frame has smoke, not which tile. So we use multiple-instance learning: a smoky frame must have at least one smoky tile, so the frame's score is its highest tile score, and that's what we train against the frame label.",
    "On the right are the real 45 tile scores at ten minutes. Two tiles hit 1.0, right on the plume, so the frame score is 1.0.",
    "In train.py, that idea is one line: logits dot amax."
   ],
   "qa": [
    { "q": "Why max and not mean?", "a": "A plume covers one or two of 45 tiles, so a mean would dilute it. Max says 'is there smoke anywhere'. We also tested a mean aggregator in the temporal model, and it collapsed in two of three seeds." },
    { "q": "Did you fine-tune DINOv2?", "a": "We kept it frozen. The frozen features already worked well, and freezing is what made caching possible." }
   ]
  },
  {
   "title": "Encoders: collapsed vs learned", "who": "manav", "secs": 35,
   "say": [
    "Choosing the encoder made or broke the project. This is the average smoke score by minute around ignition.",
    "Our first encoder, MobileNetV3 in red, barely moves when the fire starts: validation AP 0.54, basically chance. Frozen DINOv2 in green jumps right at ignition, with an AP of 0.876. Everything you saw today runs on DINOv2."
   ],
   "qa": [
    { "q": "Why did MobileNet fail?", "a": "Its tile labels had zero positive tiles, so only the weak frame-level path could teach it smoke, and its features weren't strong enough. Its F1 still looked fine, because always saying smoke scores 0.67." }
   ]
  },
  {
   "title": "Speed and reproducibility", "who": "manav", "secs": 40,
   "cue": "Code: open smokesentry/encoder/latency.py.",
   "say": [
    "Is it fast enough? The full pipeline takes 51 milliseconds per frame on a laptop GPU, and just over a second on my Apple laptop's CPU. A new frame only arrives every 60 seconds, so even a laptop keeps up.",
    "We also double-checked our own work: we recomputed all 120 metrics files from the saved predictions, and a fresh clone passes all 313 tests. The trained models are saved as checkpoints on our shared Drive."
   ],
   "qa": [
    { "q": "What does the timing include?", "a": "The model forward pass for one frame of 45 tiles. Image decoding and tiling aren't included." },
    { "q": "Where are the saved models?", "a": "best.pt checkpoints in the team Drive runs folder: 88.7 MB for the DINOv2 run and 13.1 MB for MobileNetV3. The link is in the appendix." }
   ]
  },
  {
   "title": "Lessons learned", "who": "manav", "secs": 45,
   "say": [
    "What we'd tell the next team.",
    "F1 can lie: our broken model scored 0.67, so always check AUC and AP. Show every seed, because collapsed runs hide in averages. Let validation pick and test judge.",
    "Cache expensive features, which turned days of training into an hour. And shared file contracts let four people work in parallel.",
    "The hardest part was having no pixel labels at all, and that's exactly what multiple-instance learning solved."
   ],
   "qa": [
    { "q": "What would you do differently?", "a": "Track ranking metrics from day one. We'd have caught the MobileNet collapse weeks earlier." }
   ]
  },
  {
   "title": "Teamwork", "who": "manav", "secs": 35,
   "cue": "Optional: show CONTEXT.md, .github/CODEOWNERS and .github/workflows/ci.yml in VS Code.",
   "say": [
    "On teamwork: one GitHub repo, 144 commits and 40 merged pull requests, with CI running 313 tests on each one.",
    "Every task had an ID in our sprint plan, its own branch and pull request, a status entry, and a teammate's review before merging. We also pair-programmed with AI tools, Claude Code and Cursor."
   ],
   "qa": [
    { "q": "How did you track the sprint?", "a": "A sprint plan with task IDs, owners, due dates and 'done when' gates, plus CONTEXT.md, where every commit adds a status entry. The sprint plan is uploaded on Canvas." },
    { "q": "How did you avoid merge conflicts in the shared status file?", "a": "Simple rules: edit only your own lines, add new rows at the top, and merge main before asking for review." }
   ]
  },
  {
   "title": "CRediT", "who": "manav", "secs": 15,
   "say": [
    "Here's who did what, using the CRediT roles. It's also in the report."
   ],
   "qa": []
  },
  {
   "title": "Thank you", "who": "manav", "secs": 15,
   "cue": "Stay here for questions. General questions are below (owner in brackets). For a question about a specific slide, click that slide in the timeline to see its prepared answers.",
   "say": [
    "To sum up: plus 0.033 AP, false alarms cut to about 2 per hour, and 51 milliseconds per frame.",
    "Thank you! We're happy to take questions."
   ],
   "qa": [
    { "q": "[Naman] What is new compared with existing solutions like SmokeyNet?", "a": "SmokeyNet trains tile classifiers with tile labels and a fixed two-frame window. We train from frame labels only, treat window length and real time gaps as variables, and compare liquid (CfC), LSTM and GRU heads on cached frozen features. We also add a collapse-aware evaluation and a cloud-stratified false-alarm analysis with a second human tagger. Our split differs, so we don't claim to beat its F1." },
    { "q": "[Naman] What's the main takeaway in one sentence?", "a": "Looking at eight frames instead of one gives about 0.03 more AP, half the false alarms and roughly three-minute-earlier alarms, and a GRU does this more reliably than the liquid network." },
    { "q": "[Manav] Why DINOv2 and not a CNN or fine-tuning?", "a": "Our MobileNetV3 encoder stayed near chance (val AP 0.54) under frame-only labels. Frozen DINOv2 reached 0.876 with the same labels. Keeping it frozen let us cache features once, which made 42 temporal runs take about an hour." },
    { "q": "[Ayush] How do you know you didn't overfit to the test set?", "a": "Every choice (threshold, alarm θ and k, early stopping, best configuration) was made on validation. Test was scored once per model after the code freeze, with run_eval --tune-on-val re-deriving settings from validation predictions only." },
    { "q": "[Ayush] What evaluation metrics did you use?", "a": "ROC-AUC, average precision, precision, recall, F1 (plus F1 at 0.5 against always-smoke), time to detection, penalized time to detection, share detected within 2 and 5 minutes, false alarms per camera-hour, cloud-stratified false-positive rate, detector mAP@50 and mAP@50-95, a pointing game for heatmaps, bootstrap intervals over fires, seed spread, and latency." },
    { "q": "[Manav] How did you handle having no pixel labels?", "a": "Multiple-instance learning: the frame score is the maximum of the 45 tile scores, trained against the frame label. Positives in the first 180 seconds after ignition are left out of the loss, because the smoke is too small to see at tile scale." },
    { "q": "[Ayush] What compute did you use?", "a": "One RTX 5080 laptop GPU for encoder training, feature extraction and the 42 temporal runs, plus Kaggle GPUs for the 30 runs on MobileNet features. The two encoder trainings took 8.7 and 23.7 GPU-hours; the temporal sweep about an hour." },
    { "q": "[Manav] Where is the saved model, and can you reload it?", "a": "best.pt checkpoints are in the team Drive runs folder (88.7 MB DINOv2 run, 13.1 MB MobileNetV3). The DINOv2 checkpoint reload and feature extraction were validated on a second machine." },
    { "q": "[Manav] How did you use generative AI?", "a": "Claude Code and Cursor for coding and review, drafting text and these slides, and assisting the cloud tags. Every reported number comes from our evaluation output files and was checked by a person; the cloud tags were checked by an independent human tagger." },
    { "q": "[Naman] What are the main limitations?", "a": "Three seeds and 57 test fires, so gains are modest with wide intervals; every model drops from validation to test; and it's evaluated on archived fires only, as a research prototype." },
    { "q": "[Mansi] Could it run in the real world?", "a": "Speed isn't the problem: 51 ms per frame on a GPU and about a second on a laptop CPU, against one frame a minute. The bigger work is keeping false alarms low on cloudy days and testing it live with operators." },
    { "q": "[Naman] Sustainability and impact?", "a": "Earlier detection supports SDG 13 (climate action), 15 (life on land), 11 (communities at the wildland edge) and 3 (health from smoke). The compute footprint is small because features are cached once." },
    { "q": "[Naman] What would you do next?", "a": "More seeds, score the 2022+ fires we held out, run on SmokeyNet's split for a direct comparison, and try a training recipe that stabilizes CfC." }
   ]
  },
  {
   "title": "Appendix: rubric", "who": "manav", "secs": 0,
   "cue": "For the graders. Skip unless asked.",
   "say": ["(Not presented. Show only if asked about a rubric item.)"],
   "qa": []
  }
 ]
};

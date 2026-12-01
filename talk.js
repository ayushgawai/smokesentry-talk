// Shared talk data for presenter.html (script, timers, Q&A) and guide.html (printable script).
// One entry per <section class="slide"> in deck.html, in the same order.
// say     = what to say, in natural spoken English (glance, don't read word for word)
// cue     = optional stage direction shown above the script
// handoff = the last line before the next speaker takes over
// qa      = likely questions for this slide, answered by this slide's speaker
// secs    = target time for the slide
// Every number comes from runs/*/metrics_*.json, the latency JSONs, index/stats.json or the final report (team Drive / repo).
window.TALK = {
 "speakers": {
  "ayush": { "name": "Ayush Gawai",  "color": "#2dd4bf", "part": "Problem, data, evaluation, live demo" },
  "naman": { "name": "Naman Chheda", "color": "#fbbf24", "part": "Temporal models and results" },
  "mansi": { "name": "Mansi Verma",  "color": "#f472b6", "part": "Detector, explanations, clouds" },
  "manav": { "name": "Manav Patel",  "color": "#60a5fa", "part": "Encoders, speed, lessons, close" }
 },
 "slides": [
  /* ================= AYUSH ================= */
  {
   "title": "Title: SmokeSentry", "who": "ayush", "secs": 30,
   "say": [
    "Hi everyone, we're Group 6, and this is SmokeSentry.",
    "I'm Ayush, and with me are Naman, Mansi and Manav. We'll go in that order, with no back and forth.",
    "The photo behind me is a real camera frame, ten minutes after a fire started. That plume is what we're trying to catch, and we want to catch it much earlier than this."
   ],
   "qa": [
    { "q": "Where is the image from?", "a": "HPWREN camera om-s-mobo-c, 30 September 2019. It's one of our held-out test fires in the FIgLib dataset, and it's also our main demo fire." }
   ]
  },
  {
   "title": "The problem", "who": "ayush", "secs": 45,
   "say": [
    "Here's the same camera, just three minutes in. That little wisp inside the circle is the whole fire right now: a few pixels on a ridge miles away.",
    "Mountaintop cameras send about one frame a minute, and there are hundreds of them, so no person can watch every feed.",
    "Automatic detectors exist, but they cry wolf. In one field test, only about one alert in five showed real smoke.",
    "And that's the core difficulty: in a single frame, clouds, haze and glare look a lot like smoke. So the alarm has to be early and rarely wrong."
   ],
   "qa": [
    { "q": "Where does the 'one in five' come from?", "a": "Govil et al., 2020: a field deployment of a camera-based smoke detector, where only about 20 percent of notifications showed real smoke. It's in our related work." }
   ]
  },
  {
   "title": "Research question and pipeline", "who": "ayush", "secs": 50,
   "say": [
    "So our question is: does looking at a short window of frames confirm smoke better than one frame? And in particular, does a liquid neural network, which is built for irregular time gaps, beat a regular LSTM or GRU?",
    "Here's the pipeline, left to right. We cut each frame into 45 overlapping tiles, so a small plume doesn't get lost in a wide view.",
    "A frozen DINOv2 encoder turns each tile into a feature, and we cache those once. A temporal head reads the last few frames per tile, along with the real time between frames. A small transformer combines the 45 tiles into one smoke probability, and an alarm rule decides when to alert.",
    "Two things to keep in mind. We only have one label per frame, with no smoke masks. And the detector and heatmaps you'll see later only explain the alarm. They never decide it."
   ],
   "qa": [
    { "q": "Why tiles instead of the whole image?", "a": "A young plume is tiny in an 1856 by 1040 frame. If you shrink the whole frame to 224 pixels, it vanishes. Tiles keep it at full resolution, and the 20-pixel overlap means a plume on a tile edge isn't cut in half." },
    { "q": "Why cache features?", "a": "Encoding is the expensive part. Caching it once means every temporal model trains on stored features, so our 42 temporal runs took about an hour in total instead of days." }
   ]
  },
  {
   "title": "Data and exploratory analysis", "who": "ayush", "secs": 60,
   "say": [
    "Our data is FIgLib from HPWREN: 524 real fire sequences and about 41 thousand frames. Each fire runs from roughly forty minutes before smoke appears to forty minutes after.",
    "The key decision was to split by fire, never by frame. All cameras of one fire land in the same split, so no view of a test fire is ever seen in training. That gives us 64 validation fires and 57 test fires, plus a 2022-and-later set we kept fully aside.",
    "On the right is the tile grid. The two tiles that light up are exactly where the plume is.",
    "Our exploration turned up two facts that shaped everything else. Every split is about half smoke frames, so a model that always says smoke already scores an F1 of 0.67. That's why we never trust F1 alone.",
    "And 98 fires have missing frames. We never fill them in. The temporal models get the real time gap instead."
   ],
   "qa": [
    { "q": "Why not use SmokeyNet's published split?", "a": "Its split list wasn't reachable, so we made our own: by fire, a seeded hash, 60/20/20, with 2022 and later held out. Because the split differs, we don't claim a direct comparison with SmokeyNet's F1." },
    { "q": "How do you know which tile has smoke?", "a": "We don't have tile labels. FIgLib's smoke masks aren't public. Labels are per frame, and the encoder learns tile scores through multiple-instance learning. Manav covers that at the end." },
    { "q": "Why 524 and not 526?", "a": "One train sequence has no time offsets in its filenames, and one 2022 archive downloaded as a 150-byte file. Both are documented in our data notes." }
   ]
  },
  {
   "title": "Evaluation protocol", "who": "ayush", "secs": 60,
   "say": [
    "This is how we kept the numbers honest. Everything is chosen on the 64 validation fires: the threshold, the alarm settings and early stopping. Then we froze the code and scored the 57 test fires once per model.",
    "The alarm fires when the smoke probability stays above theta for k frames in a row. So a single spike before ignition, like this one, gets ignored. The code on the right is the actual rule, and the app and the evaluation share it.",
    "One more guard: a temporal model isn't allowed to win just by raising more alarms. Its false-alarm rate is capped at the single-frame baseline's.",
    "And we report a lot of metrics: ranking quality, precision, recall and F1, time to detection with a penalty for missed fires, false alarms per camera-hour, and confidence intervals over fires."
   ],
   "qa": [
    { "q": "What grid did you search for the alarm?", "a": "Theta from 0.30 to 0.90 in steps of 0.05, plus the tuned frame threshold, and k of 1, 2 or 3. We take the lowest penalized time to detection that stays under the false-alarm cap." },
    { "q": "Why penalize missed fires?", "a": "Plain time to detection only averages the fires you catch, so a model that misses hard fires looks fast. The penalized version charges each missed fire its whole post-ignition horizon." },
    { "q": "What counts as one false alarm?", "a": "One separate alarm run that starts before ignition. We divide by the pre-ignition camera-hours and always show the raw count next to the rate." }
   ]
  },
  {
   "title": "Live demo", "who": "ayush", "secs": 120,
   "cue": "Switch to the replay app tab (http://127.0.0.1:8000). Split: test · fire 20190930_FIRE_om-s-mobo-c · run temporal-gru-dinov2s-frozen-v1-T8 · detector on · speed 200 · press Play. If anything fails, play the backup video.",
   "say": [
    "Let me show you the actual system. This replay app reads saved prediction files and runs no model, so it doesn't even need a GPU.",
    "I've picked a test fire, our GRU model with an eight-frame window, and the detector. I'll press play.",
    "Watch the timeline at the bottom. Before ignition, the score stays low. Right after the ignition line it jumps, and the alarm fires 176 seconds after the first visible plume. That's at exactly the operating point from our validation tables.",
    "Now I'll switch to the encoder run. These two tiles light up right on the plume, even though we never had a single smoke mask, and the detector box lands on the same smoke.",
    "We picked the three demo fires by eye before looking at any model output: a clear plume, a cloudy morning, and one with a missing frame.",
    "That's the system end to end. Naman will now show what the temporal models actually bought us."
   ],
   "handoff": "→ Naman: \"…what the temporal models actually bought us.\"",
   "qa": [
    { "q": "Why switch runs to show the tiles?", "a": "The temporal head's own tile output only ever trains on pre-ignition negatives, because there are no tile labels, so it predicts near zero everywhere. The encoder's multiple-instance tile scores are the ones that localize smoke." },
    { "q": "Did it raise false alarms on this fire?", "a": "Yes, two short ones, about nine and seven minutes before ignition. Across the whole test split, GRU T=8 raises about 2 false alarms per camera-hour, against 4.9 for the single-frame encoder." },
    { "q": "Could this run live on a camera feed?", "a": "The replay only reads saved files. The full model takes about 51 milliseconds per frame on a GPU and under a second on a CPU, against one frame per minute, so live use is feasible. But we've only evaluated archived fires." }
   ]
  },
  /* ================= NAMAN ================= */
  {
   "title": "Temporal models", "who": "naman", "secs": 50,
   "say": [
    "Thanks, Ayush. So, does time actually help?",
    "We kept the frozen DINOv2 features fixed and changed only how we read time. We tried no temporal model, an LSTM, a GRU, and CfC, the liquid network, with windows of 1, 2, 4 and 8 frames, and three seeds each.",
    "The code shows the key idea. Each tile becomes its own sequence, and we append the real minutes between frames as an input, so a missing frame isn't treated like a normal one-minute step. CfC takes those gaps directly as time spans.",
    "We also ran ablations: removing the time gap, and swapping the transformer for a simple max or mean over tiles. Because the features are cached, all 42 runs took about an hour."
   ],
   "qa": [
    { "q": "What is CfC?", "a": "Closed-form continuous-time networks (Hasani et al., 2022), a 'liquid' network whose state evolves in continuous time. It's designed for irregularly sampled data, which is why it was our main hypothesis." },
    { "q": "Why freeze the encoder?", "a": "So every temporal model sees exactly the same features and only the temporal part changes. It also makes the sweep cheap enough to run three seeds of everything." }
   ]
  },
  {
   "title": "Main results", "who": "naman", "secs": 60,
   "say": [
    "Here are the held-out test results. The grey bar is the single-frame encoder, at 0.762 average precision.",
    "As the window grows, the bars climb. GRU and LSTM with eight frames reach 0.795. That's a gain of 0.033, and the 95 percent interval over fires runs from about 0.004 to 0.059, so it stays above zero.",
    "And look at false alarms: the eight-frame GRU cuts them from 4.86 to about 2 per camera-hour. That's less than half.",
    "One check we cared about: the four-frame models and the one-frame head don't clear zero. So the gain really comes from the window, not just from retraining a head on cached features."
   ],
   "qa": [
    { "q": "Is +0.033 meaningful?", "a": "It's modest. The bootstrap interval over fires excludes zero for T=8, but it rests on three seeds and 57 fires. We call it a real but small gain." },
    { "q": "Why did everything drop from validation to test?", "a": "Every model did. GRU T=8 goes from 0.897 on validation to 0.795 on test. Test is a different set of fires and cameras, which is exactly why we only quote test as the headline." },
    { "q": "Why is the axis cut at 0.60?", "a": "To make differences of a few hundredths visible. The label says so, and on a 50 percent positive split, an AP of about 0.5 means no skill anyway." }
   ]
  },
  {
   "title": "Every seed, shown", "who": "naman", "secs": 45,
   "say": [
    "This chart shows every single run. Green dots are healthy seeds, red dots are runs that collapsed to a constant output.",
    "The liquid network was our main hypothesis, and it didn't deliver. CfC collapsed in 8 of its 12 runs, and when it did train, it was never better than GRU or LSTM.",
    "Meanwhile, none of the 18 GRU and LSTM runs in the main grid collapsed.",
    "The seed spread is up to about 0.02, so we don't read anything into smaller differences. And we report collapsed seeds separately, because averaging them with healthy ones describes neither."
   ],
   "qa": [
    { "q": "So CfC is worse?", "a": "We can only say that, on this data and with our recipe, it was unstable and showed no advantage. We didn't tune a collapse fix beyond the sweep defaults, so a better recipe might change that." },
    { "q": "How do you define collapse?", "a": "Validation ROC-AUC below 0.70, which in practice means the output barely changes from frame to frame." }
   ]
  },
  {
   "title": "Alarm operating points", "who": "naman", "secs": 50,
   "say": [
    "Now the alarms themselves. This plot trades detection delay against false alarms, and lower-left is better.",
    "At the validation-chosen settings, the best head alarms after about 3.5 minutes on test, against 6.7 minutes for the single-frame encoder, while also raising fewer false alarms.",
    "We also found a trap. A model that outputs a constant high score alarms on every frame. That counts as just one false alarm per fire, so it passes any budget with a detection time of zero. So we flag collapsed runs and always show ranking metrics next to alarm numbers.",
    "Numbers tell us how often it's right. Mansi will show you where the model actually looks, and where it gets fooled."
   ],
   "handoff": "→ Mansi: \"…where the model actually looks, and where it gets fooled.\"",
   "qa": [
    { "q": "Why two different GRU variants on this slide and the last?", "a": "The previous slide uses GRU T=8 with the transformer, the best on test AP. Here it's GRU T=8 with the max aggregator, which had the best alarm trade-off. Both are in the report's tables." },
    { "q": "How stable is 3.5 minutes?", "a": "Not very. The seed standard deviation of penalized time to detection is about 2 minutes, and every model raises more false alarms on test than on validation." }
   ]
  },
  /* ================= MANSI ================= */
  {
   "title": "Detector", "who": "mansi", "secs": 45,
   "say": [
    "Thanks, Naman. I worked on the evidence layers, starting with a YOLO11s detector trained on the D-Fire dataset.",
    "On D-Fire's own test set, it does well: 0.85 mAP for smoke. But on the nine FIgLib fires that have public boxes, it drops to 0.26.",
    "The reason is the domain gap. D-Fire smoke is close and large. A young HPWREN plume is a few faint pixels on a far ridge.",
    "Used as a frame classifier, it also scores below the DINOv2 encoder and catches about half the test fires within five minutes. So in the app, its boxes are evidence. They never decide the alarm."
   ],
   "qa": [
    { "q": "Why not fine-tune the detector on FIgLib?", "a": "FIgLib has public boxes for only nine fires, and we keep those as an untouched check set. Fine-tuning on them would leave nothing to evaluate on." },
    { "q": "What is the check set exactly?", "a": "Nine 2016 fires, 609 frames, with public smoke bounding boxes from HPWREN. No model trains on them." }
   ]
  },
  {
   "title": "Grad-CAM explanations", "who": "mansi", "secs": 55,
   "say": [
    "Next, explanations. These are Grad-CAM heatmaps from the DINOv2 encoder on our main demo fire, at three and ten minutes after ignition.",
    "At three minutes, the heat sits on that faint wisp behind the ridge. At ten minutes, it covers the plume. And remember, the model never saw a smoke mask.",
    "To measure this rather than just show pretty pictures, we ran a pointing game. On 309 check frames with smoke boxes, we ask: is the hottest pixel inside the box? Grad-CAM hits on 48 percent of frames. A random point would hit less than one percent of the time, so that's about 59 times better than chance.",
    "The code on the right is the whole test: find the peak, check if it's in a box."
   ],
   "qa": [
    { "q": "Why is Grad-CAM++ lower?", "a": "Grad-CAM++ spreads attention more widely, so its single brightest point lands inside the small box less often: 23 percent against 48. The pointing game rewards a sharp peak." },
    { "q": "Which layer do you take the heatmap from?", "a": "The last transformer block of DINOv2. We drop the class token and reshape the 256 patch tokens into a 16 by 16 grid per tile, then stitch the 45 tiles back into a full frame." }
   ]
  },
  {
   "title": "When it fails", "who": "mansi", "secs": 40,
   "say": [
    "Heatmaps are just as useful when the model is wrong.",
    "On the left is a cloudy morning, four minutes before ignition. The model gives a smoke score of 0.92, and the heatmap shows it's looking right at the cloud bank. So that false alarm is explained.",
    "On the right is a miss. The real smoke box covers about a tenth of a percent of the frame, and the heatmap's peak lands on bright haze instead.",
    "That cloud case made us ask how big the cloud problem really is."
   ],
   "qa": [
    { "q": "Is the false-alarm fire one of the demo fires?", "a": "Yes. It's 20180827_Holyflareup_sp-e-mobo-c, our 'cloudy morning' demo fire. We chose it by eye before seeing any model output." }
   ]
  },
  {
   "title": "Cloud false alarms", "who": "mansi", "secs": 45,
   "say": [
    "So we tagged every validation and test fire as cloudy or clear. 47 of the 121 are cloudy.",
    "The tags were made with AI assistance, so an independent human tagger re-tagged 20 random fires. We agreed on 17 of 20, a kappa of 0.67.",
    "The result: on cloudy fires, the single-frame encoder fires about 1.8 times as often before ignition. The temporal models shrink that gap, but don't close it. Interestingly, the detector shows no cloud gap at all.",
    "Manav will now close with the encoder story behind all of this, plus speed and what we learned."
   ],
   "handoff": "→ Manav: \"…the encoder story behind all of this.\"",
   "qa": [
    { "q": "How reliable are the cloud tags?", "a": "Indicative. Agreement is 85 percent, kappa 0.667, on 20 fires. All three disagreements went the same way: the human counted thin high cloud as cloudy, so our cloudy set is conservative." },
    { "q": "Why compare within a model, not across?", "a": "Each model uses its own threshold, so absolute false-positive levels aren't comparable. The cloudy-to-clear ratio within one model is." }
   ]
  },
  /* ================= MANAV ================= */
  {
   "title": "Encoders and weak supervision", "who": "manav", "secs": 60,
   "say": [
    "Thanks, Mansi. Behind all these results is a choice that almost sank the project: the encoder.",
    "We started with MobileNetV3. This chart shows the mean smoke score by minute around ignition. The red MobileNet line barely moves when the fire starts. Its validation AP was 0.54, basically chance, even though its F1 looked fine.",
    "The reason: our tile labels contained zero positive tiles. So the only way to learn smoke was the frame-level path. That's this mil_pool function: a frame's score is the score of its most smoky tile.",
    "With exactly the same labels, a frozen DINOv2 encoder, the green line, jumps right at ignition. Validation AP 0.876. That's why everything you saw today runs on DINOv2.",
    "One honest caveat: this is one seed per encoder, a proxy, not the full three-by-three comparison we planned."
   ],
   "qa": [
    { "q": "Why does max pooling work with only frame labels?", "a": "If a frame has smoke, at least one tile must. Pushing the maximum tile score toward the frame label teaches the model which tiles look like smoke, without ever telling it where. That's multiple-instance learning." },
    { "q": "Did you try fine-tuning DINOv2?", "a": "The config exists, but it was cut for time and not evaluated. The frozen version already cleared our working bar." }
   ]
  },
  {
   "title": "Speed, reproducibility, saved models", "who": "manav", "secs": 50,
   "say": [
    "Is it fast enough? The full pipeline takes 51 milliseconds per frame on a laptop GPU, 0.88 seconds on a workstation CPU, and 1.27 seconds on my Apple laptop. A new frame arrives only every 60 seconds, so even the slowest machine keeps up easily.",
    "We also checked our own work. We recomputed all 120 metrics files from the saved predictions and found no differences. The DINOv2 numbers matched to the last digit on a second machine, and a fresh clone passes all 313 tests and the end-to-end smoke test.",
    "The trained models are saved as checkpoints on our shared Drive, and the demo only loads saved files."
   ],
   "qa": [
    { "q": "Why is MobileNet slower than DINOv2 on your laptop?", "a": "On the workstation CPU, MobileNet is about six times faster. On the Apple laptop the order flipped, even with a fixed thread count. We didn't find the cause, so we report both machines as measured." },
    { "q": "What does the timing leave out?", "a": "It's the model forward pass only: image decoding, resizing and tiling aren't included, and neither is model loading." }
   ]
  },
  {
   "title": "Lessons learned", "who": "manav", "secs": 55,
   "say": [
    "Here's what we'd tell the next team.",
    "One: never trust F1 on a balanced split. Our collapsed model scored 0.67, and only AUC, AP and the trivial baseline exposed it.",
    "Two: show every seed, and report collapsed runs separately.",
    "Three: let validation pick and test judge, and check from the saved files that test really used the validation settings.",
    "Four: cache frozen features. It turned days of training into an hour.",
    "And five: clear file contracts and one shared status file let four people work in parallel without stepping on each other. The hard parts were no pixel labels, model collapse, and doing everything on one GPU machine."
   ],
   "qa": [
    { "q": "What would you do differently?", "a": "Add ranking metrics and a linear probe from day one. We'd have caught the MobileNet collapse weeks earlier instead of trusting F1." }
   ]
  },
  {
   "title": "Teamwork and process", "who": "manav", "secs": 40,
   "say": [
    "On process: everything lived in one GitHub repo, with 144 commits on main and 40 merged pull requests, each reviewed by a teammate, and CI running 313 tests on every PR.",
    "Each of us owned a module through CODEOWNERS, and our sprint plan gave every task an ID, an owner, a due date and a 'done when' gate.",
    "We also pair-programmed with AI, Claude Code and Cursor, and kept a human review and the tests as the check."
   ],
   "qa": [
    { "q": "Did you use Trello or a scrum board?", "a": "No Trello. Our backlog was the sprint plan with task IDs plus the CONTEXT.md status log, where every commit adds an entry. That's in the appendix, and the sprint plan is uploaded on Canvas." },
    { "q": "How did you handle merge conflicts in a shared status file?", "a": "Rules: edit only your own lines, add new log rows at the top, and merge main before asking for review. A pre-commit hook checks that every commit updates the file." }
   ]
  },
  {
   "title": "Conclusion", "who": "manav", "secs": 35,
   "say": [
    "So, to wrap up. Time helps, modestly: an eight-frame GRU gives about 0.03 more AP and roughly three-minute-earlier alarms at a comparable false-alarm budget. Frozen DINOv2 learns where smoke is from frame labels alone. And the liquid network didn't help, which is a useful negative result.",
    "What we don't claim: three seeds and 57 fires mean small gains and wide intervals, our F1 isn't comparable with SmokeyNet's, and this is a research prototype, not a deployed system."
   ],
   "qa": [
    { "q": "What's the single biggest next step?", "a": "More seeds and the later 2022+ test set, plus a run on SmokeyNet's own split so we can compare directly." }
   ]
  },
  {
   "title": "CRediT statement", "who": "manav", "secs": 15,
   "say": [
    "Our CRediT statement is here, with each person's roles, and it's also in the report."
   ],
   "qa": []
  },
  {
   "title": "Thank you / Q&A", "who": "manav", "secs": 15,
   "cue": "Stay on this slide for questions. The slide's owner answers; see each slide's Q&A in the guide.",
   "say": [
    "Thank you! The code, the demo video and these slides are linked here. We're happy to take questions."
   ],
   "qa": [
    { "q": "How is this different from SmokeyNet?", "a": "SmokeyNet trains tile classifiers with tile labels and a fixed two-frame window. We train from frame labels only, treat the window length and time gaps as variables, and compare liquid and recurrent heads on cached features. Different split, so we don't claim to beat its 82.6 percent F1." }
   ]
  },
  {
   "title": "Appendix A: rubric criteria", "who": "manav", "secs": 0,
   "cue": "Appendix for the graders. Skip unless asked.",
   "say": ["(Not presented. Show only if asked about a rubric item.)"],
   "qa": []
  },
  {
   "title": "Appendix B: tools, AI, artifacts", "who": "manav", "secs": 0,
   "cue": "Appendix for the graders. Skip unless asked.",
   "say": ["(Not presented. Show only if asked about tools, AI use or model files.)"],
   "qa": []
  }
 ]
};

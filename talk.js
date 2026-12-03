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
  "ayush": {
   "name": "Ayush Gawai",
   "color": "#2dd4bf",
   "part": "Problem, architecture, data, evaluation, code walkthrough"
  },
  "naman": {
   "name": "Naman Chheda",
   "color": "#fbbf24",
   "part": "Temporal model, results, live demo"
  },
  "mansi": {
   "name": "Mansi Verma",
   "color": "#f472b6",
   "part": "Detector, Grad-CAM, clouds"
  },
  "manav": {
   "name": "Manav Patel",
   "color": "#60a5fa",
   "part": "Encoder, speed, lessons, team"
  }
 },
 "slides": [
  {
   "title": "Title",
   "who": "ayush",
   "secs": 30,
   "cue": "Before starting: replay app running at http://127.0.0.1:8000 in a browser tab, and VS Code open with five tabs: encoder/models.py, encoder/train.py, temporal/models.py, temporal/alarm.py, eval/run_eval.py (lines on slide 7).",
   "say": [
    "Hi everyone, we're Group 6, and this is SmokeSentry.",
    "I'm Ayush, and I'll hand over to Naman, then Mansi, then Manav.",
    "Behind me is a real camera frame, ten minutes after a fire started. Our goal is to catch that plume much earlier."
   ],
   "qa": [
    {
     "q": "Where is the image from?",
     "a": "HPWREN camera om-s-mobo-c, 30 September 2019. It's one of our held-out test fires in FIgLib, and our main demo fire."
    },
    {
     "q": "What is SmokeSentry in one sentence?",
     "a": "It scores 45 tiles of every camera frame, looks at the last eight frames of each tile with a GRU, and raises an alarm when smoke persists, trained only from frame-level labels."
    },
    {
     "q": "Is this deployed?",
     "a": "No. It's a research prototype evaluated on archived HPWREN fires. The replay app shows saved predictions."
    }
   ]
  },
  {
   "title": "The problem",
   "who": "ayush",
   "secs": 40,
   "say": [
    "This is the same camera, three minutes in. That little wisp in the circle is the whole fire: a few pixels, miles away.",
    "Each camera sends about one frame a minute, and there are hundreds of them. No person can watch them all.",
    "Detectors exist, but in one field test only about one alert in five was real smoke, because clouds and haze look a lot like smoke in a single frame."
   ],
   "qa": [
    {
     "q": "Where does 'one in five' come from?",
     "a": "Govil et al., 2020: a field deployment of a camera-based detector where about 20 percent of notifications showed real smoke."
    },
    {
     "q": "Why cameras and not satellites?",
     "a": "We used HPWREN cameras because FIgLib gives every sequence a labeled ignition time and a frame about every minute, which is what you need to measure time to detection. A satellite comparison was out of scope."
    },
    {
     "q": "Why is this hard for a model?",
     "a": "A young plume is a few faint pixels on a distant ridge, and clouds, fog and haze look similar in one frame. On top of that we only have frame labels, never pixel or tile labels."
    }
   ]
  },
  {
   "title": "How SmokeSentry works",
   "who": "ayush",
   "secs": 75,
   "cue": "Let the animation run; talk along with each stage as it appears (about 10 seconds end to end).",
   "say": [
    "Here's the whole system, and the animation follows a frame through it.",
    "A camera frame comes in, and we cut it into 45 overlapping tiles, so a tiny plume isn't lost in the wide view. The two highlighted tiles are where the smoke is.",
    "Every tile goes through DINOv2, a frozen vision transformer, which turns it into 384 numbers. We compute those once and cache them.",
    "Then the temporal part. A GRU looks at the last eight frames of each tile, along with the real time between frames, because real smoke grows and stays while clouds come and go.",
    "A small transformer combines all 45 tiles into one smoke probability. When it stays above a threshold, we raise the alarm. On this fire, that's 176 seconds after the first visible plume."
   ],
   "qa": [
    {
     "q": "Why tiles instead of the whole image?",
     "a": "Shrinking a 1856 by 1040 frame to 224 pixels erases a young plume. Tiles keep full resolution, and the 20-pixel overlap stops a plume on a tile edge from being cut in half."
    },
    {
     "q": "Why freeze and cache the encoder?",
     "a": "Encoding is the expensive step. Caching it once lets every temporal model train on stored features, so 42 temporal runs took about an hour."
    },
    {
     "q": "Where do the detector and Grad-CAM fit?",
     "a": "They're evidence layers in the app. They explain an alarm but never decide it. Mansi covers them."
    },
    {
     "q": "Why a transformer across the tiles?",
     "a": "SmokeyNet found that spatial context between tiles helped more than recurrence. We also tested simpler aggregators: max matched the transformer (test AP −0.001), and mean collapsed in two of three seeds."
    },
    {
     "q": "Why 224-pixel tiles and 45 of them?",
     "a": "We follow SmokeyNet: resize to 1392 by 1856, crop the top 352 rows of sky, and cut a 5 by 9 grid of 224-pixel tiles with stride 204. 224 is the input size the pretrained encoders expect."
    },
    {
     "q": "Why DINOv2 and not a CNN?",
     "a": "Our MobileNetV3 encoder stayed near chance under frame labels (validation AP 0.543). Frozen DINOv2 reached 0.876 with the same labels. Manav covers this later."
    }
   ]
  },
  {
   "title": "Data",
   "who": "ayush",
   "secs": 50,
   "say": [
    "Our data is FIgLib from the HPWREN camera network: 524 real fires and about 41 thousand frames, from forty minutes before smoke appears to forty minutes after.",
    "We split by fire, never by frame, so no view of a test fire is ever seen in training. That gives 64 validation and 57 test fires.",
    "Two things we found while exploring the data shaped everything else. Every split is about half smoke frames, so accuracy and F1 alone can fool you. And 98 fires have missing frames, which we never fill in."
   ],
   "qa": [
    {
     "q": "Why not use SmokeyNet's split?",
     "a": "Its split list wasn't reachable, so we made our own: by fire, a seeded hash, 60/20/20, with 2022 and later held out."
    },
    {
     "q": "How do you know which tile has smoke?",
     "a": "We don't have tile labels. FIgLib labels whole frames. The encoder learns tile scores with multiple-instance learning, which Manav shows later."
    },
    {
     "q": "Why 524 and not 526?",
     "a": "One sequence had no time offsets in its filenames, and one archive downloaded as a 150-byte file. Both are in our data notes."
    },
    {
     "q": "How are frames labeled?",
     "a": "Frames at or after the first visible plume are smoke, earlier frames are no smoke. The file names give the seconds since that plume."
    },
    {
     "q": "What are the check and later-test splits for?",
     "a": "Check: the 9 fires with public smoke boxes, never trained on, used only to score boxes and heatmaps. Later test: 192 fires from 2022 on, held out entirely for future work."
    },
    {
     "q": "Why drop the first 3 minutes after ignition from training?",
     "a": "At tile scale that smoke is usually invisible, so it would teach noise. Those frames are still in the evaluation."
    }
   ]
  },
  {
   "title": "Evaluation",
   "who": "ayush",
   "secs": 55,
   "say": [
    "To keep the numbers honest, we chose everything on the 64 validation fires, froze the code, and then scored the 57 test fires once.",
    "The alarm rule is simple: the probability has to stay above theta for k frames in a row, so a one-frame spike gets ignored.",
    "On the right are the metrics we report for every model: ranking metrics, precision and recall, time to detection, false alarms per camera-hour, and confidence intervals."
   ],
   "qa": [
    {
     "q": "What grid did you search for the alarm?",
     "a": "Theta from 0.30 to 0.90 in steps of 0.05, plus the tuned threshold, and k of 1, 2 or 3. We take the earliest alarm that stays under the false-alarm cap."
    },
    {
     "q": "What's the false-alarm cap?",
     "a": "A temporal model may not raise more false alarms than the single-frame baseline, so it can't win just by alarming more."
    },
    {
     "q": "What is penalized time to detection?",
     "a": "Like time to detection, but a missed fire counts as its whole post-ignition horizon, so a model can't look fast by skipping hard fires."
    },
    {
     "q": "Why is AP your main metric, not accuracy or F1?",
     "a": "Every split is about 50 percent smoke, so always answering smoke gets F1 0.670. AP and ROC-AUC measure how well the scores rank smoke above no-smoke, which a collapsed model can't fake."
    },
    {
     "q": "What does 'collapsed' mean?",
     "a": "Validation ROC-AUC below 0.70. In practice those runs output one constant score (AUC 0.51 to 0.60), while every other run is at 0.79 or higher."
    },
    {
     "q": "Is the +0.033 AP gain significant?",
     "a": "A bootstrap over test fires gives a 95 percent interval of +0.004 to +0.059 for GRU T=8, so it excludes zero. It doesn't cover seed-to-seed variation, which is why we show every seed."
    },
    {
     "q": "Why is test lower than validation for every model?",
     "a": "Different fires and conditions. GRU T=8 drops from 0.897 to 0.795 AP. We report test exactly as scored and never tuned on it."
    }
   ]
  },
  {
   "title": "Watch it work",
   "who": "ayush",
   "secs": 50,
   "cue": "Let the replay loop once while you narrate (about 25 seconds).",
   "say": [
    "This animation is our real model output on a held-out fire, frame by frame.",
    "The chart is the GRU's smoke probability. Before ignition you'll see it go above the line a couple of times. Those are real false alarms, and we report them.",
    "Right after the fire starts, the score jumps to almost one, and the alarm fires at 176 seconds. The highlighted tiles are the encoder's tile scores, sitting right on the plume."
   ],
   "qa": [
    {
     "q": "How many false alarms on this fire?",
     "a": "Two, about nine and seven minutes before ignition. Across the test split, GRU T=8 raises about 2 false alarms per camera-hour, against 4.9 for the single-frame encoder."
    },
    {
     "q": "How were the demo fires chosen?",
     "a": "By eye, before looking at any model output: a clear plume, a cloudy morning and one with a missing frame."
    },
    {
     "q": "Is this real or simulated?",
     "a": "Real: the stored predictions of GRU T=8, seed 2, on held-out test fire 20190930_FIRE_om-s-mobo-c, frame by frame."
    },
    {
     "q": "What are theta and k here?",
     "a": "θ = 0.30 and k = 1, chosen on validation for this run."
    }
   ]
  },
  {
   "title": "Code walkthrough",
   "who": "ayush",
   "secs": 120,
   "cue": "Switch to VS Code. Five tabs open, left to right: (1) smokesentry/encoder/models.py → line 76 DinoV2Tile (forward at 105). (2) smokesentry/encoder/train.py → line 80 mil_pool (the max is line 84). (3) smokesentry/temporal/models.py → line 67 TileTemporal.forward (dt appended at 80, GRU at 90); then line 156 SmokeSentryHead.forward. (4) smokesentry/temporal/alarm.py → line 13 alarm_mask. (5) smokesentry/eval/run_eval.py → line 123 tune_on_val (choose_operating_point at 138). About 20 seconds per tab, then back to the deck.",
   "say": [
    "Let me show you the code quickly, following one frame through the system.",
    "Tab one, encoder models, line 76: DinoV2Tile. This is our tile encoder. It loads DINOv2, pretrained by Meta, and freezes it. A tile is cut into 16 by 16 patches, goes through 12 transformer blocks, and comes out as 384 numbers. Because it's frozen, we run it once and cache those features.",
    "Tab two, encoder train, line 80: mil_pool. Our labels only say whether the whole frame has smoke, not which tile. So the frame score is just the max over the 45 tile scores, line 84, and the loss compares that with the frame label. That's how the model learns where smoke is with no tile labels.",
    "Tab three, temporal models, line 67: this is our main logic, the temporal model. Each tile's last eight frames become a sequence. At line 80 we append the real time gap between frames, and at line 90 one shared GRU reads every tile. And down at line 156, the full model is just two steps: the temporal part, then a transformer that mixes the 45 tiles into one smoke score.",
    "Tab four, alarm, line 13: alarm_mask. It turns probabilities into an alarm: the score has to stay above theta for k frames in a row. The evaluation and the app both use this one function.",
    "And tab five, run_eval, line 123: tune_on_val. Every setting, the threshold, theta and k, is picked here on validation only, and test is scored once with those frozen values.",
    "That's the system end to end. Naman will now show what the temporal models actually bought us."
   ],
   "handoff": "→ Naman: \"…what the temporal models actually bought us.\"",
   "qa": [
    {
     "q": "How is the code organized?",
     "a": "One package, smokesentry/, with a folder per stage: data, encoder, temporal, detector, explain, eval, app. Each folder has an owner in CODEOWNERS, and contracts.py checks every file one stage writes for another."
    },
    {
     "q": "How do you test it?",
     "a": "313 pytest tests that run on CPU on fake data, plus ruff. CI runs both on every pull request, and a PR can't merge if they fail."
    },
    {
     "q": "Where is the CfC (liquid) version?",
     "a": "Same forward function: kind='cfc' swaps the GRU for a CfC cell and passes the real time gaps as its timespans."
    },
    {
     "q": "Why max and not mean in mil_pool?",
     "a": "With the mean, one small smoky tile among 45 clear ones is drowned out. The max says 'at least one tile has smoke', which is exactly what the frame label means."
    },
    {
     "q": "What libraries?",
     "a": "PyTorch; DINOv2 from torch hub; the CfC cell from the ncps package; YOLO11 from Ultralytics; FastAPI for the replay app; OmegaConf configs."
    }
   ]
  },
  {
   "title": "Temporal model",
   "who": "naman",
   "secs": 65,
   "say": [
    "Thanks, Ayush. So, does time actually help?",
    "This is tile 13 from that fire, over eight real frames. You can watch the smoke appear in the last one.",
    "Each frame's features go into a GRU cell, and the hidden state carries information forward, like that moving dot. Between frames we feed the real time gap, usually 60 seconds but sometimes more, so a missing frame isn't treated as normal.",
    "We compared no temporal model, LSTM, GRU and CfC, the liquid network, with windows of one to eight frames and three seeds each. Thanks to the cache, that's 42 runs in about an hour."
   ],
   "qa": [
    {
     "q": "What is CfC?",
     "a": "Closed-form continuous-time networks (Hasani et al., 2022), a 'liquid' network designed for irregularly sampled data. That's why it was our main hypothesis."
    },
    {
     "q": "Why three seeds?",
     "a": "So we can see the spread. Seed-to-seed differences in test AP reach about 0.02, so smaller gaps aren't meaningful."
    },
    {
     "q": "Why so many models?",
     "a": "Our question was whether time helps, and which kind of temporal model. No temporal model (a T=1 head) is the control. LSTM and GRU are the standard recurrent baselines. CfC, a liquid network built for irregular time, was our main hypothesis. Windows of 1, 2, 4 and 8 frames show how much history matters, and three seeds show the variance. Cached features made all 42 runs take about an hour."
    },
    {
     "q": "Why GRU in the end and not LSTM?",
     "a": "They tie on test AP (0.795 each). At the same false-alarm rate (2.04 vs 2.03 per hour), GRU T=8 alarms earlier (5.78 vs 7.82 minutes penalized TTD), and the GRU with the max aggregator gave the best alarm trade-off of all. A GRU is also smaller than an LSTM of the same width."
    },
    {
     "q": "Why stop at 8 frames?",
     "a": "That was the largest window in our sweep. AP rose steadily from T=2 (0.770) to T=4 (0.782) to T=8 (0.795). Longer windows are untested, so they're future work."
    },
    {
     "q": "Why feed the real time gap?",
     "a": "98 fires have missing frames, so gaps aren't always 60 seconds. When we removed the gap input from the LSTM, two of three seeds collapsed against none with it, so it mainly stabilizes training."
    },
    {
     "q": "What is the T=1 head for?",
     "a": "It's the control: same training on cached features, but no window. It gains only +0.006 AP, not significant, so the improvement comes from the window, not from retraining."
    }
   ]
  },
  {
   "title": "Main results",
   "who": "naman",
   "secs": 45,
   "say": [
    "Here are the test results. The single-frame encoder is at 0.762 average precision.",
    "As the window grows, the bars climb, and GRU and LSTM with eight frames reach 0.795. That's a gain of 0.033, and the confidence interval over fires stays above zero.",
    "And false alarms drop from 4.86 to about 2 per camera-hour, less than half."
   ],
   "qa": [
    {
     "q": "Is +0.033 significant?",
     "a": "The bootstrap 95 percent interval over fires is +0.004 to +0.059, so it excludes zero. It's a modest but real gain, on three seeds and 57 fires."
    },
    {
     "q": "Why did scores drop from validation to test?",
     "a": "Every model dropped; GRU T=8 goes from 0.897 to 0.795. Test is a different set of fires, which is why we quote test as the headline."
    },
    {
     "q": "Why is the axis cut at 0.60?",
     "a": "To make differences of a few hundredths visible. On a half-positive split, an AP near 0.5 means no skill anyway."
    },
    {
     "q": "Which model performed best?",
     "a": "GRU T=8 and LSTM T=8 tie for test AP at 0.795. GRU T=8 with the max aggregator has the best alarm trade-off (3.5 minutes, 2.90 false alarms per hour), and GRU T=8 with the transformer has the fewest false alarms (2.04 per hour). The demo uses GRU T=8, seed 2."
    },
    {
     "q": "Why does the slide say 4.86 → 2.04 and the next one 4.38 → 2.90?",
     "a": "Different operating points. 4.86 is the single-frame encoder at its own validation point, with no false-alarm cap, against GRU T=8 at 2.04. On the trade-off slide, both models use the same validation budget: 4.38 against 2.90."
    },
    {
     "q": "How does F1 compare?",
     "a": "GRU T=8 reaches test F1 0.697 against 0.670 for the single frame. F1 isn't our main metric, because always saying smoke also gets 0.670."
    },
    {
     "q": "Why is the detector so low?",
     "a": "It was trained on D-Fire, where smoke is close and large. HPWREN plumes are faint and far. Mansi covers this."
    }
   ]
  },
  {
   "title": "Every seed",
   "who": "naman",
   "secs": 35,
   "say": [
    "This chart shows every single run. Green dots trained fine, red dots collapsed to a constant output.",
    "GRU and LSTM never collapsed, not once in 18 runs. CfC, the liquid network, collapsed in 8 of 12, and was never better when it did train. So GRU is our pick."
   ],
   "qa": [
    {
     "q": "So is CfC worse?",
     "a": "On this data and with our recipe, it was unstable and showed no advantage. A different training recipe might change that."
    },
    {
     "q": "How do you define collapse?",
     "a": "Validation ROC-AUC below 0.70, which in practice means the output barely changes."
    },
    {
     "q": "Why did CfC collapse?",
     "a": "We don't know for certain. The collapsed runs output a constant score. We used the sweep's default settings and didn't tune a fix, so it may need a different training recipe."
    },
    {
     "q": "Why show collapsed seeds instead of rerunning them?",
     "a": "Hiding them would make CfC look better than it is, and a mean over healthy and collapsed runs describes neither. So we flag them and show every seed."
    },
    {
     "q": "So was CfC a waste of time?",
     "a": "No. It was our main hypothesis, and a clear negative result is a finding: on this data and with our recipe, liquid networks were unstable and gave no advantage."
    }
   ]
  },
  {
   "title": "Alarm trade-off",
   "who": "naman",
   "secs": 40,
   "say": [
    "Finally, the alarms themselves. This plot trades detection delay against false alarms, and lower left is better.",
    "The best temporal model alarms after about three and a half minutes on test, against almost seven for the single frame, and with fewer false alarms.",
    "Numbers are one thing. Let me show you the model running on a real fire."
   ],
   "qa": [
    {
     "q": "Which GRU is on this slide?",
     "a": "GRU T=8 with the max aggregator, which had the best alarm trade-off. The previous slide's GRU T=8 uses the transformer. Both are in the report."
    },
    {
     "q": "How stable is 3.5 minutes?",
     "a": "The seed standard deviation is about 2 minutes, so we read it as roughly three minutes earlier."
    },
    {
     "q": "Which model would you deploy?",
     "a": "GRU T=8 with the max aggregator for the earliest alarms, or GRU T=8 with the transformer if fewer false alarms matter more. θ and k let an operator move along that curve."
    },
    {
     "q": "What happens with a stricter false-alarm budget?",
     "a": "At one false alarm per camera-hour on validation, the best head's test delay rises to 7.6 minutes. Earlier alarms cost false alarms; that's the trade-off this plot shows."
    },
    {
     "q": "What exactly is penalized time to detection?",
     "a": "Minutes from the first visible plume to the alarm, where a fire that's never detected counts as its whole post-ignition horizon. A model can't look fast by skipping hard fires."
    }
   ]
  },
  {
   "title": "Live demo",
   "who": "naman",
   "secs": 90,
   "cue": "Switch to the browser tab http://127.0.0.1:8000. Data split Test · Camera sequence 30 Sep 2019 · om-s-mobo-c · Scoring model GRU temporal head · 8 frames · Detector boxes YOLO11s · Heatmap source Grad-CAM · check Threshold θ shows 0.3 (press Reset or type 0.3) · Speed 100–200× · Play from start. Then switch Scoring model to the DINOv2 encoder to show the tile grid. If anything fails, play youtu.be/-1KdbJYoFGY. Then come back to the deck.",
   "say": [
    "Now let's see all of this in our live app. It replays the predictions our evaluation saved, so it needs no GPU.",
    "I pick the test fire from 30 September, our GRU with eight frames, and turn on the detector boxes and the Grad-CAM heatmap.",
    "When I press play, watch the timeline at the bottom. The score stays low before ignition, and then the alarm fires at 176 seconds.",
    "The boxes and the heatmap are evidence for whoever gets the alert. They explain the alarm, but they don't decide it.",
    "And if I switch to the encoder, you can see the tiles on the plume light up.",
    "Those boxes and heatmaps are Mansi's part. Mansi, over to you."
   ],
   "handoff": "→ Mansi: \"Those boxes and heatmaps are Mansi's part.\"",
   "qa": [
    {
     "q": "Why switch models to show the tiles?",
     "a": "The temporal head's own tile output only trains on pre-ignition frames, because there are no tile labels, so it's near zero. The encoder's tile scores are the ones that localize smoke."
    },
    {
     "q": "Does the app run the model live?",
     "a": "No. It replays predictions saved by our evaluation, so what you see matches the reported numbers exactly. Speed isn't the issue: the model takes 51 ms per frame on a GPU, which Manav shows later."
    },
    {
     "q": "How do I run it myself?",
     "a": "From the repo: python -m smokesentry.app.server --data-root <frames> --runs-root <runs>, then open port 8000. The README has the steps."
    },
    {
     "q": "Could it run on a live camera feed?",
     "a": "The model is fast enough: 51 ms per frame on a GPU, about a second on a laptop CPU, with a frame every minute. What we didn't build is the live ingestion; the app replays saved predictions."
    },
    {
     "q": "What are the orange marks before ignition?",
     "a": "Moments where the rule was met before the fire started, which are false alarms. We show them rather than hide them."
    }
   ]
  },
  {
   "title": "Detector",
   "who": "mansi",
   "secs": 40,
   "say": [
    "Thanks, Naman. I worked on the evidence layers, starting with a YOLO11s detector trained on the D-Fire dataset.",
    "On D-Fire it does great, 0.85 mAP for smoke. But on the FIgLib fires with public boxes, it drops to 0.26. D-Fire smoke is close and large, and our plumes are faint and far away.",
    "So in the app the boxes are an evidence layer. They help a person check an alarm, but they never decide it."
   ],
   "qa": [
    {
     "q": "Why not fine-tune it on FIgLib?",
     "a": "Only nine FIgLib fires have public boxes, and we keep them as an untouched check set. Fine-tuning on them would leave nothing to test on."
    },
    {
     "q": "How does it do as a frame classifier?",
     "a": "Test AP 0.690, below the DINOv2 encoder, and it catches about half the test fires within five minutes."
    },
    {
     "q": "Why YOLO11s?",
     "a": "A small, current, widely used detector that trains quickly, and D-Fire has public smoke boxes to train it on. Its job is to draw boxes for a person, not to decide the alarm."
    },
    {
     "q": "Why doesn't the detector decide the alarm?",
     "a": "As a frame classifier it's weaker than the encoder (test AP 0.690 vs 0.762) and slower to detect. Boxes are useful as evidence, so that's the role we gave it."
    }
   ]
  },
  {
   "title": "Grad-CAM",
   "who": "mansi",
   "secs": 55,
   "say": [
    "Next, explanations. Watch the heatmap sweep in. This is Grad-CAM from our encoder on the demo fire.",
    "At three minutes, the heat sits on that faint wisp. At ten minutes, it covers the plume. And the model never saw a single smoke mask.",
    "To measure this, we ran a pointing game: is the hottest pixel inside the smoke box? Grad-CAM hits 48 percent of the time, about 59 times better than a random point."
   ],
   "qa": [
    {
     "q": "Which layer do you take the heatmap from?",
     "a": "The last transformer block of DINOv2. We reshape its 256 patch tokens into a 16 by 16 grid per tile, then stitch the tiles together."
    },
    {
     "q": "Did you try other methods?",
     "a": "Grad-CAM++ too. It hit 23 percent, because it spreads attention wider, so its single peak lands in the small box less often."
    },
    {
     "q": "What does 59 times random mean?",
     "a": "A random point lands inside the smoke box 0.8 percent of the time, because boxes are tiny. Grad-CAM's peak lands inside 48.2 percent of the time, about 59 times more often."
    },
    {
     "q": "Why does it matter, if Grad-CAM isn't used for the alarm?",
     "a": "It shows the encoder learned to look at smoke even though it was trained without any masks, and it lets a person check why an alarm fired."
    }
   ]
  },
  {
   "title": "When it fails",
   "who": "mansi",
   "secs": 35,
   "say": [
    "Heatmaps are just as useful when the model is wrong.",
    "On the left, four minutes before ignition, the model looks right at a cloud bank. That explains the false alarm.",
    "On the right, the real smoke is a tenth of a percent of the frame, and the model looks at bright haze instead. That made us check how big the cloud problem is."
   ],
   "qa": [
    {
     "q": "Is the cloudy fire one of the demo fires?",
     "a": "Yes, 20180827_Holyflareup_sp-e-mobo-c, our 'cloudy morning' fire, chosen by eye before seeing any model output."
    },
    {
     "q": "What would fix the cloud false alarms?",
     "a": "Longer windows and more cloudy training examples are the obvious next steps. The temporal models already shrink the cloud gap, but they don't remove it."
    },
    {
     "q": "How often does it miss tiny plumes?",
     "a": "On the check fires, boxes can cover as little as 0.1 percent of the frame. Those are the hardest cases, and they're why the first minutes after ignition are excluded from training."
    }
   ]
  },
  {
   "title": "Cloud false alarms",
   "who": "mansi",
   "secs": 40,
   "say": [
    "We tagged every validation and test fire as cloudy or clear. 47 of 121 are cloudy, and a second human tagger agreed with a kappa of 0.67.",
    "On cloudy fires, the single-frame encoder raises about 1.8 times more false positives. The temporal models shrink that gap, which is time helping again.",
    "Manav will now take you inside the encoder, and wrap up."
   ],
   "handoff": "→ Manav: \"…inside the encoder, and wrap up.\"",
   "qa": [
    {
     "q": "How were the cloud tags made?",
     "a": "From four pre-ignition frames per fire, with AI assistance, then checked by an independent human tagger on 20 random fires: 17 of 20 agree."
    },
    {
     "q": "What about the detector?",
     "a": "It shows no cloud gap (0.235 cloudy vs 0.264 clear), but it's weaker overall."
    },
    {
     "q": "Is the cloud result reliable?",
     "a": "Indicative. The second tagger agreed on 17 of 20 fires (kappa 0.67), but 20 fires is a small check, so the kappa interval is wide."
    },
    {
     "q": "Did time help on clouds?",
     "a": "Yes, partly. On test, the single frame fires on 0.437 of cloudy pre-ignition frames against 0.244 on clear ones; GRU T=8 with max is at 0.353 against 0.232, and LSTM T=8 at 0.255 against 0.179."
    }
   ]
  },
  {
   "title": "Encoder and MIL",
   "who": "manav",
   "secs": 70,
   "say": [
    "Thanks, Mansi. Let's go inside the deep learning part.",
    "A tile is cut into 16 by 16 patches, so 256 tokens. They pass through 12 frozen transformer blocks of DINOv2, and come out as one 384-number feature for the tile.",
    "But we only know whether the whole frame has smoke, not which tile. So we use multiple-instance learning: a smoky frame must have at least one smoky tile, so the frame's score is its highest tile score, and that's what we train against the frame label.",
    "On the right are the real 45 tile scores at ten minutes. Two tiles hit 1.0, right on the plume, so the frame score is 1.0."
   ],
   "qa": [
    {
     "q": "Why max and not mean?",
     "a": "A plume covers one or two of 45 tiles, so a mean would dilute it. Max says 'is there smoke anywhere'. We also tested a mean aggregator in the temporal model, and it collapsed in two of three seeds."
    },
    {
     "q": "Did you fine-tune DINOv2?",
     "a": "We kept it frozen. The frozen features already worked well, and freezing is what made caching possible."
    },
    {
     "q": "How does the frame get a score if only frames are labeled?",
     "a": "The frame score is the max of the 45 tile scores, and the loss compares it with the frame label. Training pushes the tile that holds smoke up, so the tile scores learn to localize it."
    },
    {
     "q": "How long did training take?",
     "a": "The DINOv2 head trained 7 epochs in 8.7 hours, best at epoch 4. Extracting features for all splits then took 35 minutes."
    }
   ]
  },
  {
   "title": "Encoders: collapsed vs learned",
   "who": "manav",
   "secs": 35,
   "say": [
    "Choosing the encoder made or broke the project. This is the average smoke score by minute around ignition.",
    "Our first encoder, MobileNetV3 in red, barely moves when the fire starts: validation AP 0.54, basically chance. Frozen DINOv2 in green jumps right at ignition, with an AP of 0.876. Everything you saw today runs on DINOv2."
   ],
   "qa": [
    {
     "q": "Why did MobileNet fail?",
     "a": "Its tile labels had zero positive tiles, so only the weak frame-level path could teach it smoke, and its features weren't strong enough. Its F1 still looked fine, because always saying smoke scores 0.67."
    },
    {
     "q": "Why compare only two encoders?",
     "a": "A three-encoder, three-seed comparison was planned but cut for time, so this is one seed each. The gap is large: validation AP 0.543 against 0.876."
    },
    {
     "q": "Does it generalize to test?",
     "a": "Yes. DINOv2 test AP is 0.762 against 0.504 for MobileNetV3."
    }
   ]
  },
  {
   "title": "Speed and reproducibility",
   "who": "manav",
   "secs": 40,
   "say": [
    "Is it fast enough? The full pipeline takes 51 milliseconds per frame on a laptop GPU, and just over a second on my Apple laptop's CPU. A new frame only arrives every 60 seconds, so even a laptop keeps up.",
    "We also double-checked our own work: we recomputed all 120 metrics files from the saved predictions, and a fresh clone passes all 313 tests. The trained models are saved as checkpoints on our shared Drive."
   ],
   "qa": [
    {
     "q": "What does the timing include?",
     "a": "The model forward pass for one frame of 45 tiles. Image decoding and tiling aren't included."
    },
    {
     "q": "Where are the saved models?",
     "a": "best.pt checkpoints in the team Drive runs folder: 88.7 MB for the DINOv2 run and 13.1 MB for MobileNetV3. The link is in the appendix."
    },
    {
     "q": "Why is the Apple laptop faster with DINOv2 than MobileNet?",
     "a": "We don't know. On the workstation CPU, MobileNet is faster (144 ms vs 872 ms). On the Apple laptop limited to four threads, the order reverses (2.19 s vs 1.24 s). We report both machines as measured."
    },
    {
     "q": "How much does the temporal model add?",
     "a": "Under 1 ms on the GPU and about 9 ms on the CPU. The encoder is almost all of the cost."
    }
   ]
  },
  {
   "title": "Lessons learned",
   "who": "manav",
   "secs": 45,
   "say": [
    "What we'd tell the next team.",
    "F1 can lie: our broken model scored 0.67, so always check AUC and AP. Show every seed, because collapsed runs hide in averages. Let validation pick and test judge.",
    "Cache expensive features, which turned days of training into an hour. And shared file contracts let four people work in parallel.",
    "The hardest part was having no pixel labels at all, and that's exactly what multiple-instance learning solved."
   ],
   "qa": [
    {
     "q": "What would you do differently?",
     "a": "Track ranking metrics from day one. We'd have caught the MobileNet collapse weeks earlier."
    },
    {
     "q": "What was the hardest technical problem?",
     "a": "Collapse. Our first models predicted smoke on almost every frame, and on a balanced split that still looks like a decent F1. Adding AUC, AP and the always-smoke baseline to every metrics file is what exposed it."
    },
    {
     "q": "Any process lessons?",
     "a": "Check every number against the file that produced it. We recomputed all 120 metrics files from the predictions, and that check caught stale tables."
    }
   ]
  },
  {
   "title": "Teamwork",
   "who": "manav",
   "secs": 35,
   "say": [
    "On teamwork: one GitHub repo, 146 commits and 42 merged pull requests, with CI running 313 tests on each one.",
    "Every task had an ID in our sprint plan, its own branch and pull request, a status entry in CONTEXT.md, and a teammate's review before merging."
   ],
   "qa": [
    {
     "q": "How did you track the sprint?",
     "a": "A sprint plan with task IDs, owners, due dates and 'done when' gates, plus CONTEXT.md, where every commit adds a status entry. The sprint plan is uploaded on Canvas."
    },
    {
     "q": "How did you avoid merge conflicts in the shared status file?",
     "a": "Simple rules: edit only your own lines, add new rows at the top, and merge main before asking for review."
    },
    {
     "q": "How did you split the work?",
     "a": "By pipeline stage, each with an owner in CODEOWNERS: data, evaluation and app (Ayush), temporal models (Naman), detector and explanations (Mansi), encoders and latency (Manav)."
    },
    {
     "q": "How did you keep each other's work compatible?",
     "a": "Shared contracts: contracts.py checks every file one stage writes for another, and tiling.py is the single source of the tile grid."
    }
   ]
  },
  {
   "title": "Version control + pair programming",
   "who": "manav",
   "secs": 50,
   "cue": "Optional: open github.com/NAMAN-CHHEDA/smokesentry/pulls in the browser, or run git log in the VS Code terminal to show a Co-authored-by line.",
   "say": [
    "Everything lives in one public GitHub repo. Each task got its own branch, and every branch came back to main through a reviewed pull request. That's what this graph shows, with real branch names.",
    "For pair programming, each of us paired with an AI assistant, Claude Code or Cursor. The person drove: picked the task, made the design calls and decided what to keep. The assistant navigated: drafted code and tests.",
    "Git records it. 101 of our 146 commits carry a Co-authored-by line, like these two.",
    "Our experience: it was fast for drafts and tests, but we still had to check its work. So a teammate reviewed every pull request, and every number we report comes from our evaluation files."
   ],
   "qa": [
    {
     "q": "Is the repo public?",
     "a": "Yes: github.com/NAMAN-CHHEDA/smokesentry. The pull requests, reviews and CI runs are all visible there."
    },
    {
     "q": "Why call this pair programming?",
     "a": "It follows the driver and navigator roles: the person drives the decisions, the assistant suggests and drafts. A teammate's review on every PR is the second human check."
    },
    {
     "q": "Which tools?",
     "a": "Claude Code and Cursor. The Co-authored-by line in each commit names the tool or model that helped."
    },
    {
     "q": "Did AI write the project?",
     "a": "No. We used it like a pair programmer: it drafted code and tests, we made the decisions, reviewed every pull request, and checked every reported number against our evaluation files."
    }
   ]
  },
  {
   "title": "CRediT",
   "who": "manav",
   "secs": 15,
   "say": [
    "Here's who did what, using the CRediT roles. It's also in the report."
   ],
   "qa": [
    {
     "q": "Who did the most?",
     "a": "Each owned a full stage of the pipeline, as shown here; the CRediT statement in the report lists everyone's roles."
    }
   ]
  },
  {
   "title": "Thank you",
   "who": "manav",
   "secs": 15,
   "cue": "Stay here for questions. General questions are below (owner in brackets). For a question about a specific slide, click that slide in the timeline to see its prepared answers.",
   "say": [
    "To sum up: plus 0.033 AP, false alarms cut to about 2 per hour, and 51 milliseconds per frame.",
    "Thank you! We're happy to take questions."
   ],
   "qa": [
    {
     "q": "[Naman] What is new compared with existing solutions like SmokeyNet?",
     "a": "SmokeyNet trains tile classifiers with tile labels and a fixed two-frame window. We train from frame labels only, treat window length and real time gaps as variables, and compare liquid (CfC), LSTM and GRU heads on cached frozen features. We also add a collapse-aware evaluation and a cloud-stratified false-alarm analysis with a second human tagger. Our split differs, so we don't claim to beat its F1."
    },
    {
     "q": "[Naman] What's the main takeaway in one sentence?",
     "a": "Looking at eight frames instead of one gives about 0.03 more AP, half the false alarms and roughly three-minute-earlier alarms, and a GRU does this more reliably than the liquid network."
    },
    {
     "q": "[Manav] Why DINOv2 and not a CNN or fine-tuning?",
     "a": "Our MobileNetV3 encoder stayed near chance (val AP 0.54) under frame-only labels. Frozen DINOv2 reached 0.876 with the same labels. Keeping it frozen let us cache features once, which made 42 temporal runs take about an hour."
    },
    {
     "q": "[Ayush] How do you know you didn't overfit to the test set?",
     "a": "Every choice (threshold, alarm θ and k, early stopping, best configuration) was made on validation. Test was scored once per model after the code freeze, with run_eval --tune-on-val re-deriving settings from validation predictions only."
    },
    {
     "q": "[Ayush] What evaluation metrics did you use?",
     "a": "ROC-AUC, average precision, precision, recall, F1 (plus F1 at 0.5 against always-smoke), time to detection, penalized time to detection, share detected within 2 and 5 minutes, false alarms per camera-hour, cloud-stratified false-positive rate, detector mAP@50 and mAP@50-95, a pointing game for heatmaps, bootstrap intervals over fires, seed spread, and latency."
    },
    {
     "q": "[Manav] How did you handle having no pixel labels?",
     "a": "Multiple-instance learning: the frame score is the maximum of the 45 tile scores, trained against the frame label. Positives in the first 180 seconds after ignition are left out of the loss, because the smoke is too small to see at tile scale."
    },
    {
     "q": "[Ayush] What compute did you use?",
     "a": "One RTX 5080 laptop GPU for encoder training, feature extraction and the 42 temporal runs, plus Kaggle GPUs for the 30 runs on MobileNet features. The two encoder trainings took 8.7 and 23.7 GPU-hours; the temporal sweep about an hour."
    },
    {
     "q": "[Manav] Where is the saved model, and can you reload it?",
     "a": "best.pt checkpoints are in the team Drive runs folder (88.7 MB DINOv2 run, 13.1 MB MobileNetV3). The DINOv2 checkpoint reload and feature extraction were validated on a second machine."
    },
    {
     "q": "[Manav] How did you use generative AI?",
     "a": "Claude Code and Cursor for coding and review, drafting text and these slides, and assisting the cloud tags. Every reported number comes from our evaluation output files and was checked by a person; the cloud tags were checked by an independent human tagger."
    },
    {
     "q": "[Naman] What are the main limitations?",
     "a": "Three seeds and 57 test fires, so gains are modest with wide intervals; every model drops from validation to test; and it's evaluated on archived fires only, as a research prototype."
    },
    {
     "q": "[Mansi] Could it run in the real world?",
     "a": "Speed isn't the problem: 51 ms per frame on a GPU and about a second on a laptop CPU, against one frame a minute. The bigger work is keeping false alarms low on cloudy days and testing it live with operators."
    },
    {
     "q": "[Naman] Sustainability and impact?",
     "a": "Earlier detection supports SDG 13 (climate action), 15 (life on land), 11 (communities at the wildland edge) and 3 (health from smoke). The compute footprint is small because features are cached once."
    },
    {
     "q": "[Naman] What would you do next?",
     "a": "More seeds, score the 2022+ fires we held out, run on SmokeyNet's split for a direct comparison, and try a training recipe that stabilizes CfC."
    }
   ]
  },
  {
   "title": "Appendix: rubric",
   "who": "manav",
   "secs": 0,
   "cue": "For the graders. Skip unless asked.",
   "say": [
    "(Not presented. Show only if asked about a rubric item.)"
   ],
   "qa": []
  }
 ]
};

# SmokeSentry final presentation (DATA 255, Group 6)

Animated HTML deck with a synced presenter view. Speaking order: Ayush → Naman → Mansi → Manav.

- Presenter view (drives the slides): https://raw.githack.com/ayushgawai/smokesentry-talk/main/presenter.html
- Slides (audience): https://raw.githack.com/ayushgawai/smokesentry-talk/main/deck.html
- Talk guide (full script and Q&A): https://raw.githack.com/ayushgawai/smokesentry-talk/main/guide.html
- PDF export of the slides (for Canvas): `SmokeSentry_Group6_slides.pdf`

How to present: open `presenter.html`, press **O** to open the audience window, drag it to the projector
and press **F** there. Arrow keys, Space or a clicker move both windows (same browser). Moving in the
audience window also moves the presenter view.

Files: `deck.html` (slides), `talk.js` (script, timings, Q&A, one entry per slide), `presenter.html`,
`guide.html`, `img/` (report figures, Grad-CAM panels, FIgLib frames and tile crops, logo) and `img/replay/` (frames for the animated replay, driven by the real GRU T=8 and encoder outputs embedded in `deck.html`). Every number comes from the
project's `runs/*/metrics_*.json`, latency JSONs, `index/stats.json` or the final report.
Code: https://github.com/NAMAN-CHHEDA/smokesentry · Demo video: https://youtu.be/-1KdbJYoFGY

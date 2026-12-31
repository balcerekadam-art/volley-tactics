# InkFrame 001.0 LAB

Serve the directory over HTTPS or localhost. No runtime dependencies.
For the developer regression run `python3 test.py` from here with Python
Playwright and system Chromium installed. It uses synthetic media only.

## iPhone and iPad test

1. Open in Safari online. Allow camera access, verify the rear lens and actual
   settings in Diagnostics, then check audio is off. Try denial and retry.
2. Film a running clock. Tap REC, BREAK, RESUME ten times in succession,
   including a rapid double tap. Check numbering, missing first frames,
   unwanted break footage and whether the preview stays live.
3. Enable audio between clips. Cancel End session once, then confirm during
   recording. Play clips and save one to Files. Check picture and sound there.
4. After Diagnostics shows offline true, reopen the same URL offline. Try
   Home Screen installation separately. Confirm completed clips reopen.
5. In a disposable session, switch apps, lock, and reload during recording.
   Verify older saved clips survive. An unfinished rally may be lost.
6. Export diagnostics and note device model, OS version, Safari or Home Screen,
   battery use and any delays. Run a longer trial before competitive use.

The LAB stores completed recordings on this browser only. The active rally
is held in memory until BREAK or END. Hiding the page attempts to stop it
and releases the camera. Interrupted files can be incomplete. SAVED means
IndexedDB committed the bytes, not that the whole file has been decoded.
Download clips regularly. Avoid clearing site data shared with InkScout.
Use one tab. Web Locks protect concurrent use on supporting browsers.
A failed clip write leaves an in-memory download until reload. Back up
that clip, free space and reload before recording again. No automatic deletion.

The storage estimate is origin quota minus usage, not physical free disk.
Warn below 1.5 GB and block new rallies below 512 MB when measurable.
The start metric measures tap to recorder start event, not first frame.
Duration is measured elapsed recording time, not container duration.
The diagnostic JSON contains technical metrics and a capped event list for
this page load, without video, track labels, device IDs or user agent.

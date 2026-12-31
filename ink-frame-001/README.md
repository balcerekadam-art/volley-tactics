# InkFrame 001.1 LAB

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

## Mission 04C / Backup Centre

1. Before a match, open Backup Centre. If offered, choose a dedicated empty
   folder. Permission is used for this page session only. After BREAK, wait
   for external verification before resuming. Each raw video uses a clip
   UUID and a new filename. A raw video alone does not restore session data.
2. On Safari or wherever the picker is absent, use Prepare ZIP, Download
   or Share, then Save to Files. Choose On My iPhone/iPad or a connected
   drive. Choose Verify against local clips and reselect that saved ZIP.
   Only successful full comparisons update the external verification time.
   An export request can still be cancelled in the system dialog.
3. End set advances a session-local set counter. Rally numbers remain
   session-wide. Old rows belong to set 1. There is no separate match entity
   yet. Whole session includes every saved set. Interrupted attempts without
   a saved video are excluded. Selected rallies also offer individual export.
4. Restore missing clips accepts InkFrame ZIPs only. It validates metadata,
   sizes, paths, stored CRC32 checksums, directory and existing clip bytes,
   then adds missing rows atomically. Duplicate identical clips are skipped.
   Conflicting IDs, different clips at the same rally number, or inserting
   into a live session are rejected. End the session before merging. Restores
   open as historical sessions. Reverify after restore. No delete operation.
5. The reminder interval counts outstanding clips for this session. End of
   set, end of session and critical-space banners can be configured. Safety
   thresholds still apply. Request persistence is optional. Its grant helps
   with eviction, never with device loss or clearing browser data.

### Implementation limits

InkFrame still uses its existing IndexedDB v1 stores. Local save and backup
records are independent. Byte comparison proves readability at that time
only. A file provider may still hold files locally, sync later, or lose data.
Keep a second copy off the recording device. The device and browser can
share disk space with InkScout. No cross-app cleanup or migrations occur.

The ZIP profile is stored (no recompression), single-disk ZIP32, under 4 GiB,
at most 10,000 clips. Split large sessions by set or selection. Uses original
Blob references and 1 MiB CRC/readback slices. Browser implementations may
buffer downloads, share payloads or IndexedDB blobs. Test smaller selections
on iOS. Restore only unmodified InkFrame archives. CRC detects accidental
damage, not authenticity. Existing fflate zipSync would materialise the full
archive. Its streaming mode is possible, but a small fixed-format reader and
writer permits direct Blob slices without exposing a general decompressor.
No new runtime dependencies. File handles are only received from interactive
pickers. Nonempty files are rejected and name collisions retried. Avoid
simultaneously editing destinations in other applications.

### Tests

Run python3 test.py and python3 backup_test.py with Chromium and Playwright.
The backup tests use isolated profiles, synthetic footage, mocked pickers
with OPFS as a test double, and injected write failures. They do not prove
access to a real external folder or Apple device. Production never chooses
OPFS as a backup destination.

On a physical iPhone and iPad test Safari and Home Screen separately.
- Back up existing footage first. Use a disposable new session. Confirm
  previous 001.0 clips still play, and record three short clips in two sets.
- Set reminders to two. Confirm no modal interrupts capture. Look for actual
  folder support in Diagnostics. Without it, expect local-only status.
- Download one clip, then cancel a share. Neither should mark it verified.
  Save the complete ZIP to Files, open a video from a separately extracted
  copy, then use the original ZIP in Verify. Check counts and timestamp.
- In a separate empty test profile restore the original ZIP twice. Compare
  clip IDs in re-exported manifests, total bytes and playback. Do not clear
  any site data. A truncated copy must be rejected without losing clips.
- Test offline reopening. On a folder-capable device record twice, revoke
  access, then record again. The third clip should be local and unverified.
  Check the first two files outside the browser. Try a longer set and
  monitor free space, saving time and energy before competition.

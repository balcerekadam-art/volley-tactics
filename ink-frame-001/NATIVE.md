# Apple storage options — feasibility only

## Browser boundary

MDN browser compatibility data lists neither showDirectoryPicker nor
showSaveFilePicker for Safari, with iOS mirroring Safari. Check at runtime.
A FileSystemFileHandle, createWritable or navigator.storage.getDirectory
in isolation can describe an origin-private file. None implies a route
into Files. IndexedDB, OPFS and installed web app storage remain browser
managed. A persistence grant is not permanent off-browser storage. Installing
a PWA does not grant unrestricted filesystem access or guarantee access to
the Safari tab's data. Do not rely on unattended downloads or share-sheet
completion. File selection and readback are the portable verification path.
No physical iOS/iPadOS test was performed for this assessment.

## Native alternatives if hands-free Files export is essential

1. Swift + AVFoundation. Keep an AVCaptureSession live between rallies.
   Finalise each movie to a unique staging URL using AVCaptureMovieFileOutput.
   Check the completion error and AVAsset readability, then copy to a unique
   destination, close, reopen and compare. Keep recoverable source files
   while provider access is unavailable. Use a user-selected folder through
   UIDocumentPickerViewController with security-scoped access, coordinated
   writes and a stored bookmark where permitted. Handle stale access,
   disconnected drives, provider conflicts and insufficient space. Test
   locally available destinations in airplane mode. No per-rally dialog is
   expected while access remains valid. A provider can still require consent.
2. App Documents exposed in Files via UIFileSharingEnabled and
   LSSupportsOpeningDocumentsInPlace is a simpler automatic destination.
   Removing the app can remove these documents. Prefer a separate folder or
   external drive as well. Optional PhotoKit add-only permission and
   PHPhotoLibrary.performChanges can add videos to Photos. Add-only access
   does not verify subsequent readability. Do not erase the source.
3. Capacitor can reuse the web UI, metadata and archive protocol. Native
   Filesystem supports app directories. A Swift plugin is advisable for
   security-scoped folders, coordinated writes and native capture without
   passing large Base64 payloads across the bridge. Embedding the web page
   alone does not grant Safari new permissions. Both designs can operate
   offline and exchange UUID manifests with future InkScout versions.
4. Either approach requires Apple signing, Xcode on a compatible Mac or a
   suitable build service, camera usage descriptions, optional microphone
   and Photos permission declarations, and physical-device tests. A free
   Personal Team is for testing, with seven-day profiles and device limits.
   Normal TestFlight/App Store distribution requires Apple Developer Program
   membership (typically USD 99/year or local equivalent, possible waivers),
   signing, provisioning and applicable review. TestFlight builds expire
   after 90 days. Ad hoc distribution requires registered devices and
   provisioning. No unapproved native migration or service is required.

Recommendation: if repeated manual Files exports are unacceptable on iOS,
prototype native Swift capture and folder readback on the owner's device
before deciding whether a Capacitor bridge is worth maintaining.

References
- https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker
- https://developer.mozilla.org/en-US/docs/Web/API/Window/showSaveFilePicker
- https://github.com/mdn/browser-compat-data/blob/main/api/Window.json
- https://webkit.org/blog/14403/updates-to-storage-policy/
- https://developer.apple.com/documentation/uikit/providing-access-to-directories
- https://developer.apple.com/documentation/avfoundation/avcapturemoviefileoutput
- https://developer.apple.com/documentation/photokit
- https://capacitorjs.com/docs/apis/filesystem
- https://developer.apple.com/support/compare-memberships/
- https://developer.apple.com/testflight/

Offline report dependencies from the npm package pdfmake 0.2.20.
The browser builds are build/pdfmake.min.js (MIT, see LICENSE) and
build/vfs_fonts.js (Roboto by Google, Apache 2.0, see Roboto-LICENSE).
The files load only when the user requests a PDF. The service worker
pre-caches both files for offline matches.

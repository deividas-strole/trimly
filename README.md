# Trimly: Simple Mobile Video Editor

A simple video editor that runs entirely in your phone's browser. No app store, no account, no upload, no backend. Your videos never leave your device.

**Live app:** https://deividas-strole.github.io/trimly/

Built with plain JavaScript, HTML and CSS. No frameworks, no libraries, no build step.

## Features

- Open any video from your phone
- Trim with start and end sliders, plus "Start = now" and "End = now" buttons
- Adjust brightness, contrast and saturation
- Apply a style: black & white, sepia, invert or soft blur
- Add a text caption (position, color and size)
- Change speed from 0.5x to 2x
- Choose output size: 480p, 720p, 1080p or original
- Mute audio
- Export to MP4 (where supported) or WebM, then download or share
- Installable as a PWA and works offline

## How to use

1. Open the live app in Chrome on your Android phone.
2. Tap **Install** (or use the browser menu, then "Add to Home screen") to add it to your home screen.
3. Tap **Open video** and pick a clip.
4. Trim, adjust the look, add a caption and choose speed and size.
5. Tap **Export video**, keep the screen on until it finishes, then download or share the result.

## How it works

- The video plays in a hidden `<video>` element.
- Every frame is drawn to a `<canvas>` with the selected filters and caption applied. The preview and the export use the same drawing code, so what you see is what you get.
- Export records the canvas with `canvas.captureStream()` and `MediaRecorder`. Audio is routed through the Web Audio API into the recording, so it is silent on the speaker while exporting.
- A service worker caches the app files so it works offline.

## Limitations

- Export runs in real time. A 1-minute clip takes about a minute (longer at 0.5x speed).
- Keep the screen on and the app in the foreground while exporting. The app requests a screen wake lock to help.
- Speed changes also change the audio speed.
- Edits one clip at a time. No multi-clip timeline, splitting or transitions yet.
- Output format and quality depend on what the browser's built-in recorder supports. Chrome on Android works best.

## Run locally

Any static file server works. For example:

```bash
git clone https://github.com/deividas-strole/trimly.git
cd trimly
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Service workers and installation work on `localhost` and on HTTPS.

## Deploy to GitHub Pages

1. Push the files to the root of your repository.
2. Go to **Settings → Pages**.
3. Set **Source** to "Deploy from a branch", choose your branch and the `/ (root)` folder, and save.
4. Open `https://<username>.github.io/<repo>/`.

All paths are relative, so it works under a repository subpath. When you publish changes, bump the cache name in `sw.js` (for example `clip-editor-v1` to `clip-editor-v2`) so installed copies refresh.

## Project structure

```
index.html            App markup
style.css             Styles
app.js                Editor logic (trim, filters, text, export)
sw.js                 Service worker (offline support)
manifest.webmanifest  PWA manifest
icon-192.png          App icon
icon-512.png          App icon
```

## Roadmap

- Multiple clips with split and reorder
- Faster-than-real-time export with WebCodecs
- Rotate and crop
- Background music and volume control

## Contributing

Issues and pull requests are welcome, especially bug reports that include your phone model and Chrome version.

## License

MIT. See `LICENSE`, or change this section to the license you prefer.

## Author

Deividas Strole

# ffmpeg://easy

A small, friendly command generator for [FFmpeg](https://ffmpeg.org/). Configure the options in your browser, get a ready-to-run command, and execute it locally — no ten-flag wizardry required, and no feeling that you accidentally opened an ancient manual.

The interface currently speaks mostly English, while FFmpeg continues to answer in its universal language: error messages. Translations are already on the TODO list.

## Features

- build an FFmpeg command in real time;
- change the input and output files;
- configure resolution, rotation, pixel format, and file overwriting;
- choose a video codec, encoding preset, CRF, bitrate, dimensions, and FPS;
- configure the audio codec, bitrate, and sample rate;
- add filters: sharpen, B&W, text, speed, FPS, and flip;
- use quick presets:
  - Convert to GIF;
  - Compress;
  - Crop to 9:16;
  - Remove Video Stream → Audio;
  - Trim Video;
  - Joke Mode — an experimental mode, because serious tools deserve a day off too;
- view diagnostic commands for FFmpeg and `ffprobe`;
- copy the generated command and switch between dark and light themes.

## Getting started

No build step is required: the project uses plain HTML, CSS, and JavaScript.

The simplest option is to open `index.html` in a browser. For more predictable behavior, start a local HTTP server:

```bash
python3 -m http.server 8000
```

Then open this address in your browser:

```text
http://localhost:8000
```

The generator does not run FFmpeg itself. It builds and displays the command, then leaves execution to the person who actually has FFmpeg installed.

## Usage

1. Enter the input filename and the desired output filename.
2. Choose a quick preset or open the detailed settings in the `BASIC`, `VIDEO`, `AUDIO`, and `TOOLS` tabs.
3. Add filters if needed.
4. Check the command in the output block.
5. Copy it into a terminal and run it in the folder containing the source file.

If the command does not work, check `DIAGNOSTICS`: it includes ready-made commands for inspecting the version, codecs, encoders, formats, filters, hardware acceleration, and `ffprobe`.

## Project structure

```text
.
├── index.html   # interface markup
├── style.css    # themes and styling
├── script.js    # state, presets, and command generation
├── LICENSE
└── README.md
```

## Limitations

- Files are not uploaded to a server or processed inside the page.
- The result depends on your installed FFmpeg version and the codecs available in it.
- Paths containing spaces are supported in generated commands, but it is still wise to check the result. Computers enjoy small surprises.
- `Joke Mode` is marked WIP and may behave exactly like unfinished jokes tend to behave.

## TODO

- [ ] Translate the interface and help text into Russian.
- [ ] Add a language switcher (at least Russian/English).
- [ ] Simplify the interface by hiding advanced options until explicitly requested.
- [ ] Group settings around understandable user scenarios instead of only technical categories.
- [ ] Add clearer explanations for codecs, CRF, bitrate, and filters.
- [ ] Make errors and warnings clearer before the command is run.
- [ ] Add settings import/export.
- [ ] Add tests for preset and filter command generation.

## License

See [LICENSE](LICENSE).


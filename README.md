# ffmpeg://easy

A small, friendly command generator for [FFmpeg](https://ffmpeg.org/). Configure the options in your browser, get a ready-to-run command, and execute it locally - no ten-flag wizardry required, and no feeling that you accidentally opened an ancient manual.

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
  - Joke Mode (WIP);
- view diagnostic commands for FFmpeg and `ffprobe`;

## Getting started
Just open the GitHub Page or index.html.
The generator does not run FFmpeg itself. It builds and displays the command, then leaves execution to the person who actually has FFmpeg installed.

## Usage
1. Enter the input filename and the desired output filename.
2. Choose a quick preset or open the detailed settings in the `BASIC`, `VIDEO`, `AUDIO`, and `TOOLS` tabs.
3. Add filters if needed.
4. Check the command in the output block.
5. Copy it into a terminal and run it in the folder containing the source file.

If the command does not work, check `DIAGNOSTICS`: it includes ready-made commands for inspecting the version, codecs, encoders, formats, filters, hardware acceleration, and `ffprobe`.

## Limitations
- Files are not uploaded to a server or processed inside the page.
- The result depends on your installed FFmpeg version and the codecs available in it.
- Paths containing spaces are supported in generated commands, but it is still wise to check the result. Computers enjoy small surprises.
- `Joke Mode` is marked WIP and may behave exactly like unfinished jokes tend to behave. Honestly I'm just too lazy to fix it, because it does nothing right now.

## TODO

- [ ] Translate the interface and help text into Russian, Polish and other if someone asks me.
- [ ] Add a language switcher.
- [ ] Simplify the interface by hiding advanced options until explicitly requested.
- [ ] Group settings around understandable user scenarios instead of only technical categories.
- [ ] Add clearer explanations for codecs, CRF, bitrate, and filters.
- [ ] Make errors and warnings clearer before the command is run.
- [ ] Add settings import/export.
- [ ] Add tests for preset and filter command generation.

## License
No limitations for ya!
See [LICENSE](LICENSE)


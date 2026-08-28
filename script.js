/*
 * ffmpeg:// generator
 * -------------------
 * All command generation happens locally in the browser.
 * The main UI is driven by the DOM, while `state` keeps dynamic
 * filter, preset, extra-option and diagnostic data.
 */

// Small DOM helpers used throughout the generator.
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

// Dynamic application state.
const state = {
  filters: [],
  preset: "",
  presetData: {},
  extras: new Set(),
  diagnostics: "ffmpeg -version",
};

// Default values for the main form.
const defaults = {
  inputFile: "input.mp4",
  outputFile: "output.mp4",
  resolution: "",
  rotation: "0",
  pixFmt: "",
  overwrite: "-y",
  vcodec: "libx264",
  encPreset: "medium",
  crf: "23",
  vbitrate: "",
  width: "",
  height: "",
  fps: "",
  videoStream: "",
  acodec: "aac",
  abitrate: "192k",
  audioStream: "",
  channels: "",
  astart: "",
  adur: "",
  aseek: "fast",
};

// Return a trimmed form value by element id.
function val(id) {
  return ($("#" + id)?.value ?? "").trim();
}

// Quote shell-sensitive file/argument values for the generated command.
function escShell(value) {
  if (!value) return "";

  return /\s|["'$`\\;]/.test(value)
    ? "'" + value.replaceAll("'", "'\\''") + "'"
    : value;
}

// Set a form value when the target element exists.
function setVal(id, value) {
  const element = $("#" + id);
  if (element) element.value = value;
}

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

// Convert the dynamic filter list into one ffmpeg video-filter chain.
function buildVideoFilters() {
  const filters = [];

  for (const filter of state.filters) {
    if (filter.type === "unsharp") {
      filters.push("unsharp=5:5:1.0:5:5:0.0");
    }

    if (filter.type === "gray") {
      filters.push("hue=s=0");
    }

    if (filter.type === "flip") {
      filters.push(filter.mode === "h" ? "hflip" : "vflip");
    }

    if (filter.type === "speed") {
      filters.push(
        `setpts=${(1 / Number(filter.factor || 1)).toFixed(5)}*PTS`,
      );
    }

    if (filter.type === "fps") {
      filters.push(`fps=${Number(filter.fps || 30)}`);
    }

    if (filter.type === "text") {
      const font = filter.font || "DejaVu Sans";
      const position = {
        tl: "x=20:y=20",
        tr: "x=w-tw-20:y=20",
        bl: "x=20:y=h-th-20",
        br: "x=w-tw-20:y=h-th-20",
      }[filter.pos || "br"];

      const alpha = Math.max(
        0,
        Math.min(1, Number(filter.opacity ?? 1)),
      );
      const color = (filter.color || "white").replace("#", "0x");

      filters.push(
        `drawtext=font='${font.replaceAll("'", "\\\\'")}':text='${
          (filter.text || "FFMPEG").replaceAll("'", "\\\\'")
        }':${position}:fontcolor=${color}@${alpha}:fontsize=${Number(
          filter.size || 32,
        )}`,
      );
    }
  }

  return filters;
}

// Render the current filter list into editable controls.
function renderFilters() {
  const box = $("#filters");

  if (!state.filters.length) {
    box.className = "filters-empty";
    box.textContent = "// no filters added";
    return;
  }

  box.className = "filters";
  box.innerHTML = "";

  state.filters.forEach((filter, index) => {
    const row = document.createElement("div");
    row.className = "filter-row";

    let controls = "";

    if (filter.type === "unsharp") {
      controls = "<span>unsharp=5:5:1.0:5:5:0.0</span>";
    }

    if (filter.type === "gray") {
      controls = "<span>hue=s=0</span>";
    }

    if (filter.type === "flip") {
      controls = `
        <select class="mini" data-i="${index}" data-k="mode">
          <option value="h">horizontal</option>
          <option value="v">vertical</option>
        </select>`;
    }

    if (filter.type === "speed") {
      controls = `
        <input
          class="mini"
          type="number"
          min=".05"
          max="20"
          step=".05"
          value="${filter.factor || 2}"
          data-i="${index}"
          data-k="factor"
        > ×`;
    }

    if (filter.type === "fps") {
      controls = `
        <input
          class="mini"
          type="number"
          min="1"
          max="240"
          value="${filter.fps || 30}"
          data-i="${index}"
          data-k="fps"
        > fps`;
    }

    if (filter.type === "text") {
      controls = `
        <input
          class="mini"
          placeholder="text"
          value="${filter.text || "FFMPEG"}"
          data-i="${index}"
          data-k="text"
        >
        <select class="mini" data-i="${index}" data-k="font">
          <option>DejaVu Sans</option>
          <option>DejaVu Serif</option>
          <option>Liberation Sans</option>
          <option>Liberation Mono</option>
        </select>
        <select class="mini" data-i="${index}" data-k="pos">
          <option value="tl">top left</option>
          <option value="tr">top right</option>
          <option value="bl">bottom left</option>
          <option value="br">bottom right</option>
        </select>
        <input
          class="mini"
          type="color"
          value="${filter.color || "#ffffff"}"
          data-i="${index}"
          data-k="color"
        >
        <input
          class="mini"
          type="number"
          min="0"
          max="1"
          step=".05"
          value="${filter.opacity ?? 1}"
          data-i="${index}"
          data-k="opacity"
          title="opacity"
        >
        <input
          class="mini"
          type="number"
          min="8"
          max="200"
          value="${filter.size || 32}"
          data-i="${index}"
          data-k="size"
          title="font size"
        >`;
    }

    row.innerHTML = `
      <strong>${filter.type}</strong>
      <div class="filter-controls">${controls}</div>
      <button class="remove-filter" data-remove="${index}">remove</button>
    `;

    box.appendChild(row);

    // Restore selected values for dynamically-created text filter controls.
    if (filter.type === "text") {
      row.querySelector('[data-k="font"]').value = filter.font || "DejaVu Sans";
      row.querySelector('[data-k="pos"]').value = filter.pos || "br";
    }
  });

  // Inputs inside dynamically-created filters update state immediately.
  $$("#filters [data-i]").forEach((element) => {
    element.addEventListener("input", (event) => {
      const index = +event.target.dataset.i;
      const key = event.target.dataset.k;

      state.filters[index][key] = event.target.value;
      update();
    });
  });

  // Remove buttons delete their corresponding filter and rebuild the list.
  $$("#filters [data-remove]").forEach((button) => {
    button.onclick = () => {
      state.filters.splice(+button.dataset.remove, 1);
      renderFilters();
      update();
    };
  });
}

// Create a new filter with its default settings.
function addFilter(type) {
  const filter = { type };

  if (type === "speed") filter.factor = 2;
  if (type === "fps") filter.fps = 30;
  if (type === "flip") filter.mode = "h";

  if (type === "text") {
    Object.assign(filter, {
      text: "FFMPEG",
      font: "DejaVu Sans",
      pos: "br",
      color: "#ffffff",
      opacity: 1,
      size: 32,
    });
  }

  state.filters.push(filter);
  renderFilters();
  update();
}

/* -------------------------------------------------------------------------- */
/* Main command generator                                                     */
/* -------------------------------------------------------------------------- */

// Build the command from the current Basic / Video / Audio controls.
function update() {
  const input = escShell(val("inputFile") || "input.mp4");
  const output = escShell(val("outputFile") || "output.mp4");
  const args = ["ffmpeg", val("overwrite") || "-y", "-i", input];

  // Audio/video cut timing currently uses the shared output options.
  if (val("astart")) args.push("-ss", escShell(val("astart")));
  if (val("adur")) args.push("-t", escShell(val("adur")));

  // Build the complete video filter chain in UI order.
  const videoFilters = [];
  const resolution = val("resolution");

  if (resolution) {
    videoFilters.push(`scale=${resolution.split("x")[0]}:${resolution.split("x")[1]}`);
  }

  if (val("width") && val("height")) {
    videoFilters.push(`scale=${val("width")}:${val("height")}`);
  } else if (val("width")) {
    videoFilters.push(`scale=${val("width")}:-2`);
  } else if (val("height")) {
    videoFilters.push(`scale=-2:${val("height")}`);
  }

  const rotation = Number(val("rotation") || 0);

  if (rotation === 90) videoFilters.push("transpose=1");
  if (rotation === 180) videoFilters.push("hflip,vflip");
  if (rotation === 270) videoFilters.push("transpose=2");
  if (rotation === 360) {} // Intentionally remains a no-op.

  videoFilters.push(...buildVideoFilters());

  if (val("fps")) videoFilters.push(`fps=${val("fps")}`);

  // Video stream settings.
  if (val("videoStream") === "-vn") {
    args.push("-vn");
  } else {
    if (videoFilters.length) {
      args.push("-vf", escShell(videoFilters.join(",")));
    }

    if (val("pixFmt")) args.push("-pix_fmt", val("pixFmt"));
    if (val("vcodec")) args.push("-c:v", val("vcodec"));

    // CRF and preset only apply to encoded video, not stream copy.
    if (val("vcodec") !== "copy") {
      if (val("vbitrate")) {
        args.push("-b:v", val("vbitrate"));
      } else if (val("crf")) {
        args.push("-crf", val("crf"));
      }

      if (val("encPreset")) args.push("-preset", val("encPreset"));
    }
  }

  // Audio stream settings.
  if (val("audioStream") === "-an") {
    args.push("-an");
  } else {
    if (val("acodec")) args.push("-c:a", val("acodec"));
    if (val("acodec") !== "copy" && val("abitrate")) {
      args.push("-b:a", val("abitrate"));
    }
    if (val("channels")) args.push("-ac", val("channels"));
  }

  // Optional extra flags.
  if (state.extras.has("metadata")) args.push("-map_metadata", "-1");
  if (state.extras.has("faststart")) args.push("-movflags", "+faststart");

  if (val("audioStream") !== "-an" && val("adur")) {
    // -t already applies to the output; kept intentionally as a no-op.
  }

  args.push(output);
  $("#command").textContent = "$ " + args.filter(Boolean).join(" ");
}

/* -------------------------------------------------------------------------- */
/* Presets                                                                    */
/* -------------------------------------------------------------------------- */

// Build the controls associated with the selected quick preset.
function applyPreset(name) {
  state.preset = name;
  state.presetData = {};

  const box = $("#presetOptions");
  box.innerHTML = "";

  if (!name) {
    update();
    return;
  }

  const wrap = document.createElement("div");

  if (name === "gif") {
    setVal("outputFile", "output.gif");
    setVal("vcodec", "libx264");

    wrap.innerHTML = `
      <div class="grid four">
        <div class="field">
          <label>DURATION (SEC)</label>
          <input id="pDuration" type="number" min="0.1" step=".1" value="5">
        </div>
        <div class="field">
          <label>FPS</label>
          <input id="pFps" type="number" min="1" max="60" value="15">
        </div>
        <div class="field">
          <label>WIDTH</label>
          <input id="pWidth" type="number" min="16" value="640">
        </div>
      </div>`;

    wrap.oninput = () => {
      state.presetData.duration = val("pDuration");
      state.presetData.fps = val("pFps");
      state.presetData.width = val("pWidth");
      updatePresetCommand();
    };
  }

  if (name === "compress") {
    wrap.innerHTML = `
      <div class="grid four">
        <div class="field">
          <label>COMPRESSION</label>
          <select id="pLevel">
            <option value="lossless">Без потерь</option>
            <option value="light">Лёгкое</option>
            <option value="balanced" selected>Сбалансированное</option>
            <option value="strong">Сильное</option>
            <option value="max">Максимальное</option>
          </select>
        </div>
        <div class="field">
          <label>MAX SIZE / BITRATE</label>
          <input id="pBitrate" placeholder="например 4M">
        </div>
        <div class="field">
          <label>AUDIO</label>
          <select id="pAudio">
            <option>192k</option>
            <option>128k</option>
            <option>96k</option>
            <option>64k</option>
          </select>
        </div>
      </div>`;

    wrap.oninput = () => {
      state.presetData.level = val("pLevel");
      state.presetData.bitrate = val("pBitrate");
      state.presetData.audio = val("pAudio");
      updatePresetCommand();
    };
  }

  if (name === "vertical") {
    wrap.innerHTML = `
      <div class="grid four">
        <div class="field">
          <label>FIT MODE</label>
          <select id="pFit">
            <option value="cover">Заполнить экран (обрезать края)</option>
            <option value="contain">Показать всё (чёрные полосы)</option>
          </select>
        </div>
        <div class="field">
          <label>OUTPUT SIZE</label>
          <select id="pSize">
            <option value="1080:1920">1080×1920</option>
            <option value="720:1280">720×1280</option>
            <option value="608:1080">608×1080</option>
          </select>
        </div>
      </div>`;

    wrap.oninput = () => {
      state.presetData.fit = val("pFit");
      state.presetData.size = val("pSize");
      updatePresetCommand();
    };
  }

  if (name === "audio") {
    setVal("outputFile", "output.mp3");

    wrap.innerHTML = `
      <div class="grid four">
        <div class="field">
          <label>FORMAT</label>
          <select id="pFormat">
            <option value="mp3">MP3</option>
            <option value="m4a">M4A / AAC</option>
            <option value="opus">OPUS</option>
            <option value="flac">FLAC</option>
            <option value="wav">WAV</option>
          </select>
        </div>
        <div class="field">
          <label>QUALITY</label>
          <select id="pQuality">
            <option>128k</option>
            <option selected>192k</option>
            <option>256k</option>
            <option>320k</option>
            <option value="lossless">Lossless</option>
          </select>
        </div>
      </div>`;

    wrap.oninput = () => {
      state.presetData.format = val("pFormat");
      state.presetData.quality = val("pQuality");
      updatePresetCommand();
    };
  }

  if (name === "trim") {
    wrap.innerHTML = `
      <div class="grid four">
        <div class="field">
          <label>START</label>
          <input id="pStart" placeholder="00:00:10">
        </div>
        <div class="field">
          <label>END / DURATION</label>
          <input id="pEnd" placeholder="00:00:20">
        </div>
        <div class="field">
          <label>MODE</label>
          <select id="pTrimMode">
            <option value="reencode">Re-encoding</option>
            <option value="copy">Без re-encoding (stream copy)</option>
          </select>
        </div>
      </div>`;

    wrap.oninput = () => {
      state.presetData.start = val("pStart");
      state.presetData.end = val("pEnd");
      state.presetData.mode = val("pTrimMode");
      updatePresetCommand();
    };
  }

  if (name === "joke") {
    wrap.innerHTML = `
      <div class="grid four">
        <div class="field">
          <label>SHAKALIZATION</label>
          <select id="pShakal">
            <option value="max" selected>MAXIMUM 🐺</option>
            <option value="high">Высокая</option>
            <option value="medium">Умеренная</option>
          </select>
        </div>
        <div class="field">
          <label>COLOR</label>
          <select id="pColor">
            <option value="melting" selected>Поплывший цветокор</option>
            <option value="acid">Кислотный</option>
            <option value="gray">Унылый</option>
          </select>
        </div>
        <div class="field">
          <label>AUDIO</label>
          <select id="pJAudio">
            <option value="awful" selected>Ужасный</option>
            <option value="low">Сильно сжатый</option>
            <option value="normal">Обычный</option>
          </select>
        </div>
      </div>`;

    wrap.oninput = () => {
      state.presetData.shakal = val("pShakal");
      state.presetData.color = val("pColor");
      state.presetData.audio = val("pJAudio");
      updatePresetCommand();
    };
  }

  box.appendChild(wrap);
  updatePresetCommand();
}

// Generate the command for the currently selected preset.
function updatePresetCommand() {
  if (!state.preset) {
    update();
    return;
  }

  const input = escShell(val("inputFile") || "input.mp4");
  const output = escShell(val("outputFile") || "output.mp4");
  const command = ["ffmpeg", "-y", "-i", input];

  if (state.preset === "gif") {
    command.push(
      "-t",
      state.presetData.duration || "5",
      "-vf",
      `fps=${state.presetData.fps || 15},scale=${state.presetData.width || 640}:-1:flags=lanczos`,
      "-loop",
      "0",
      output,
    );
  } else if (state.preset === "compress") {
    const level = state.presetData.level || "balanced";
    const crf = {
      lossless: 0,
      light: 20,
      balanced: 26,
      strong: 32,
      max: 40,
    }[level];

    if (level === "lossless") {
      command.push("-c:v", "libx264", "-crf", "0", "-preset", "veryslow");
    } else {
      command.push(
        "-c:v",
        "libx265",
        "-preset",
        level === "max" ? "veryslow" : "slow",
        "-crf",
        String(crf),
      );
    }

    if (state.presetData.bitrate) {
      command.push(
        "-maxrate",
        state.presetData.bitrate,
        "-bufsize",
        parseFloat(state.presetData.bitrate) * 2 + "M",
      );
    }

    command.push(
      "-c:a",
      "aac",
      "-b:a",
      state.presetData.audio || "192k",
      output,
    );
  } else if (state.preset === "vertical") {
    const [width, height] = (state.presetData.size || "1080:1920").split(":");

    if ((state.presetData.fit || "cover") === "cover") {
      command.push(
        "-vf",
        `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`,
      );
    } else {
      command.push(
        "-vf",
        `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black`,
      );
    }

    command.push(
      "-c:v",
      "libx264",
      "-crf",
      "23",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      output,
    );
  } else if (state.preset === "audio") {
    const format = state.presetData.format || "mp3";
    const quality = state.presetData.quality || "192k";

    command.push("-vn");

    if (format === "mp3") command.push("-c:a", "libmp3lame");
    if (format === "m4a") command.push("-c:a", "aac");
    if (format === "opus") command.push("-c:a", "libopus");
    if (format === "flac") command.push("-c:a", "flac");
    if (format === "wav") command.push("-c:a", "pcm_s16le");

    if (quality !== "lossless" && format !== "flac" && format !== "wav") {
      command.push("-b:a", quality);
    }

    command.push(output);
  } else if (state.preset === "trim") {
    command.push("-ss", state.presetData.start || "00:00:00");

    if (state.presetData.end) {
      command.push("-t", state.presetData.end);
    }

    if ((state.presetData.mode || "reencode") === "copy") {
      command.push("-c", "copy");
    } else {
      command.push(
        "-c:v",
        "libx264",
        "-crf",
        "23",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
      );
    }

    command.push(output);
  } else if (state.preset === "joke") {
    const shakalization = state.presetData.shakal || "max";
    const scale =
      shakalization === "max"
        ? "160:-2"
        : shakalization === "high"
          ? "320:-2"
          : "480:-2";

    let videoFilter = `scale=${scale},fps=12`;

    if ((state.presetData.color || "melting") === "melting") {
      videoFilter += ",eq=contrast=1.7:saturation=2.8:gamma=0.7,hue=h=45";
    }

    if (state.presetData.color === "acid") {
      videoFilter += ",eq=saturation=4:contrast=1.8";
    }

    if (state.presetData.color === "gray") {
      videoFilter += ",hue=s=0";
    }

    command.push(
      "-vf",
      videoFilter,
      "-c:v",
      "libx264",
      "-crf",
      shakalization === "max" ? "45" : "38",
      "-preset",
      "ultrafast",
    );

    const audioQuality = state.presetData.audio || "awful";

    if (audioQuality === "awful") {
      command.push(
        "-c:a",
        "libmp3lame",
        "-b:a",
        "24k",
        "-ar",
        "8000",
      );
    } else if (audioQuality === "low") {
      command.push("-c:a", "aac", "-b:a", "48k");
    } else {
      command.push("-c:a", "aac", "-b:a", "128k");
    }

    command.push(output);
  }

  $("#command").textContent = "$ " + command.join(" ");
}

/* -------------------------------------------------------------------------- */
/* Reset and tabs                                                             */
/* -------------------------------------------------------------------------- */

// Restore the complete application to its initial state.
function setDefaults() {
  for (const [key, value] of Object.entries(defaults)) {
    setVal(key, value);
  }

  state.filters = [];
  state.extras.clear();
  state.preset = "";

  $("#preset").value = "";
  $("#presetOptions").innerHTML = "";

  renderFilters();
  update();
}

// Switch between the four main tabs.
$$(".tab").forEach((tab) => {
  tab.onclick = () => {
    $$(".tab").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");

    $$(".tab-content").forEach((content) => content.classList.remove("active"));
    $("#tab-" + tab.dataset.tab).classList.add("active");
  };
});

// Quick preset selection.
$("#preset").onchange = (event) => applyPreset(event.target.value);

// Static buttons that add dynamic filters.
$$("[data-add-filter]").forEach((button) => {
  button.onclick = () => addFilter(button.dataset.addFilter);
});

// Rebuild the command when any standard input/select changes.
$$("input,select").forEach((element) => {
  if (element.id !== "preset") {
    element.addEventListener("input", () => {
      update();
      if (state.preset) updatePresetCommand();
    });
  }

  element.addEventListener("change", () => {
    update();
    if (state.preset) updatePresetCommand();
  });
});

// Copy the generated main command to the clipboard.
$("#copyBtn").onclick = async () => {
  await navigator.clipboard.writeText(
    $("#command").textContent.replace(/^\$ /, ""),
  );

  $("#copyBtn").textContent = "Copied";
  setTimeout(() => ($("#copyBtn").textContent = "Copy"), 1000);
};

$("#resetBtn").onclick = setDefaults;

/* -------------------------------------------------------------------------- */
/* Diagnostics                                                                */
/* -------------------------------------------------------------------------- */

// Built-in diagnostic commands.
const diag = {
  version: "ffmpeg -version",
  codecs: "ffmpeg -codecs",
  encoders: "ffmpeg -encoders",
  formats: "ffmpeg -formats",
  filters: "ffmpeg -filters",
  hw: "ffmpeg -hwaccels",
  probe: "ffprobe -hide_banner input.mp4",
  help: "ffmpeg -h full",
};

// Select a diagnostic command and display it in the Tools tab.
$$("[data-diag]").forEach((button) => {
  button.onclick = () => {
    $("#diagCommand").textContent = diag[button.dataset.diag];
    state.diagnostics = diag[button.dataset.diag];
  };
});

// Copy the selected diagnostic command.
$("#copyDiag").onclick = async () => {
  await navigator.clipboard.writeText($("#diagCommand").textContent);

  $("#copyDiag").textContent = "Copied";
  setTimeout(() => ($("#copyDiag").textContent = "Copy"), 1000);
};

/* -------------------------------------------------------------------------- */
/* Extra commands                                                             */
/* -------------------------------------------------------------------------- */

// Toggle extra flags or replace the diagnostics box with a utility command.
$$("[data-extra]").forEach((button) => {
  button.onclick = () => {
    const extra = button.dataset.extra;

    if (extra === "extractFrame") {
      $("#diagCommand").textContent =
        "ffmpeg -ss 00:00:05 -i input.mp4 -frames:v 1 frame.png";
      return;
    }

    if (extra === "contact") {
      $("#diagCommand").textContent =
        'ffmpeg -i input.mp4 -vf "fps=1,scale=320:-1,tile=5x5" contact-sheet.png';
      return;
    }

    if (state.extras.has(extra)) {
      state.extras.delete(extra);
    } else {
      state.extras.add(extra);
    }

    update();
  };
});

// Theme toggle.
$("#themeBtn").onclick = () => document.body.classList.toggle("light");

// Initialize the generator once the script is loaded.
setDefaults();

(function () {
  "use strict";

  var ENTRY_START = /^(\[?\d{4}-\d{2}-\d{2}\]\.)(?=\s|$)/gm;
  var ENTRY_DATE_PREFIX = /^\[?\d{4}-\d{2}-\d{2}\]\.[ \t]*/;
  var RANDOMNESS_NOTE =
    "Randomization note: The entries below have been randomly reordered. Their sequence is intentionally arbitrary and not chronological.";
  var fallbackName = "log-shuffled.txt";

  function findEntryStarts(text) {
    var starts = [];
    var match;
    ENTRY_START.lastIndex = 0;

    while ((match = ENTRY_START.exec(text)) !== null) {
      starts.push(match.index);

      if (ENTRY_START.lastIndex === match.index) {
        ENTRY_START.lastIndex += 1;
      }
    }

    return starts;
  }

  function parseLog(text) {
    var source = String(text || "");
    var starts = findEntryStarts(source);
    var headerEnd = starts.length > 0 ? starts[0] : source.length;
    var entries = [];

    for (var i = 0; i < starts.length; i += 1) {
      entries.push(source.slice(starts[i], starts[i + 1] || source.length));
    }

    return {
      header: source.slice(0, headerEnd),
      entries: entries,
      lineCount: source.length ? source.split(/\r\n|\r|\n/).length : 0
    };
  }

  function randomInt(max) {
    if (max <= 1) {
      return 0;
    }

    var cryptoApi = globalThis.crypto;
    if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
      var values = new Uint32Array(1);
      var ceiling = 0x100000000;
      var limit = ceiling - (ceiling % max);
      var value;

      do {
        cryptoApi.getRandomValues(values);
        value = values[0];
      } while (value >= limit);

      return value % max;
    }

    return Math.floor(Math.random() * max);
  }

  function shuffledOrder(length) {
    var order = [];
    for (var i = 0; i < length; i += 1) {
      order.push(i);
    }

    for (var j = order.length - 1; j > 0; j -= 1) {
      var swapIndex = randomInt(j + 1);
      var current = order[j];
      order[j] = order[swapIndex];
      order[swapIndex] = current;
    }

    return order;
  }

  function sameOrder(order) {
    for (var i = 0; i < order.length; i += 1) {
      if (order[i] !== i) {
        return false;
      }
    }

    return true;
  }

  function detectEol(text) {
    var match = String(text || "").match(/\r\n|\n|\r/);
    return match ? match[0] : "\n";
  }

  function hasBlankBoundary(text) {
    return /(?:\r\n|\r|\n)[ \t]*(?:\r\n|\r|\n)[ \t]*$/.test(text);
  }

  function hasLineBoundary(text) {
    return /(?:\r\n|\r|\n)[ \t]*$/.test(text);
  }

  function ensureEntryBoundary(text, eol) {
    if (hasBlankBoundary(text)) {
      return text;
    }

    if (hasLineBoundary(text)) {
      return text + eol;
    }

    return text + eol + eol;
  }

  function optionsWithDefaults(options) {
    return {
      markerMode: options && options.markerMode ? options.markerMode : "dates",
      addRandomNote: Boolean(options && options.addRandomNote)
    };
  }

  function appendRandomnessNote(header, eol) {
    if (header.indexOf(RANDOMNESS_NOTE) !== -1) {
      return header;
    }

    var output = header;
    if (output && !hasLineBoundary(output)) {
      output += eol + eol;
    } else if (output && !hasBlankBoundary(output)) {
      output += eol;
    }

    return output + RANDOMNESS_NOTE + eol + eol;
  }

  function markerFor(mode, position) {
    if (mode === "numbers") {
      return position + 1 + ". ";
    }

    if (mode === "bullets") {
      return "- ";
    }

    return "";
  }

  function formatEntry(entry, mode, position) {
    if (mode === "dates") {
      return entry;
    }

    var body = entry.replace(ENTRY_DATE_PREFIX, "");
    body = body.replace(/^[ \t]*(?:\r\n|\r|\n)+/, "");
    return markerFor(mode, position) + body;
  }

  function buildOutput(parsed, order, sourceText, options) {
    var settings = optionsWithDefaults(options);
    var eol = detectEol(sourceText);
    var output = settings.addRandomNote
      ? appendRandomnessNote(parsed.header, eol)
      : parsed.header;

    for (var i = 0; i < order.length; i += 1) {
      output += formatEntry(parsed.entries[order[i]], settings.markerMode, i);

      if (i < order.length - 1) {
        output = ensureEntryBoundary(output, eol);
      }
    }

    return output;
  }

  function randomizeLog(text, options) {
    var parsed = parseLog(text);
    var order = [];

    if (parsed.entries.length < 2) {
      if (parsed.entries.length === 1) {
        order = [0];
      }

      return {
        parsed: parsed,
        order: order,
        changed: false,
        output: order.length ? buildOutput(parsed, order, text, options) : text
      };
    }

    for (var attempt = 0; attempt < 12; attempt += 1) {
      order = shuffledOrder(parsed.entries.length);
      if (!sameOrder(order)) {
        break;
      }
    }

    return {
      parsed: parsed,
      order: order,
      changed: !sameOrder(order),
      output: buildOutput(parsed, order, text, options)
    };
  }

  function outputFileName(sourceName) {
    if (!sourceName) {
      return fallbackName;
    }

    var cleaned = sourceName.replace(/\.[^.]*$/, "");
    return (cleaned || "log") + "-shuffled.txt";
  }

  if (typeof document === "undefined") {
    if (typeof module !== "undefined") {
      module.exports = {
        parseLog: parseLog,
        randomizeLog: randomizeLog,
        buildOutput: buildOutput,
        formatEntry: formatEntry,
        outputFileName: outputFileName
      };
    }
    return;
  }

  var inputText = document.getElementById("input-text");
  var outputText = document.getElementById("output-text");
  var fileInput = document.getElementById("file-input");
  var fileName = document.getElementById("file-name");
  var status = document.getElementById("status");
  var entryCount = document.getElementById("entry-count");
  var headerCount = document.getElementById("header-count");
  var lineCount = document.getElementById("line-count");
  var shuffleSummary = document.getElementById("shuffle-summary");
  var pasteButton = document.getElementById("paste-button");
  var shuffleButton = document.getElementById("shuffle-button");
  var copyButton = document.getElementById("copy-button");
  var downloadButton = document.getElementById("download-button");
  var markerModeInputs = document.querySelectorAll('input[name="marker-mode"]');
  var addRandomNote = document.getElementById("add-random-note");
  var currentFileName = "";
  var lastShuffleOrder = [];

  function setStatus(message) {
    status.textContent = message;
  }

  function formatNumber(value) {
    return new Intl.NumberFormat().format(value);
  }

  function updateStats() {
    var parsed = parseLog(inputText.value);
    entryCount.textContent = formatNumber(parsed.entries.length);
    headerCount.textContent = formatNumber(parsed.header.length);
    lineCount.textContent = formatNumber(parsed.lineCount);

    if (!inputText.value) {
      setStatus("Waiting for a log.");
      shuffleSummary.textContent = "Header preserved exactly.";
      return parsed;
    }

    if (!parsed.entries.length) {
      setStatus("No date entries found.");
      shuffleSummary.textContent = "Expected entry lines like [2026-05-01].";
      return parsed;
    }

    setStatus(
      formatNumber(parsed.entries.length) +
        " entries detected. Header remains fixed at the top."
    );
    shuffleSummary.textContent =
      "Header: " + formatNumber(parsed.header.length) + " characters";
    return parsed;
  }

  function setOutput(value) {
    outputText.value = value;
    copyButton.disabled = !value;
    downloadButton.disabled = !value;
  }

  function getOutputOptions() {
    var markerMode = "dates";

    markerModeInputs.forEach(function (input) {
      if (input.checked) {
        markerMode = input.value;
      }
    });

    return {
      markerMode: markerMode,
      addRandomNote: addRandomNote.checked
    };
  }

  function describeOptions(options) {
    var parts = [];

    if (options.markerMode === "bullets") {
      parts.push("dates replaced with bullets");
    } else if (options.markerMode === "numbers") {
      parts.push("dates replaced with numbers");
    }

    if (options.addRandomNote) {
      parts.push("header note added");
    }

    if (!parts.length) {
      return "";
    }

    return (
      " " +
      parts
        .join("; ")
        .replace(/^[a-z]/, function (letter) {
          return letter.toUpperCase();
        }) +
      "."
    );
  }

  function rebuildOutputFromOptions() {
    if (!outputText.value || !lastShuffleOrder.length) {
      return;
    }

    var parsed = parseLog(inputText.value);
    setOutput(
      buildOutput(parsed, lastShuffleOrder, inputText.value, getOutputOptions())
    );
    setStatus("Output options updated.");
  }

  fileInput.addEventListener("change", function () {
    var file = fileInput.files && fileInput.files[0];
    if (!file) {
      return;
    }

    file
      .text()
      .then(function (text) {
        currentFileName = file.name;
        fileName.textContent = file.name;
        inputText.value = text;
        lastShuffleOrder = [];
        setOutput("");
        updateStats();
      })
      .catch(function () {
        setStatus("Could not read that file.");
      });
  });

  pasteButton.addEventListener("click", function () {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      inputText.focus();
      setStatus("Clipboard access is unavailable. Paste into the input box.");
      return;
    }

    navigator.clipboard
      .readText()
      .then(function (text) {
        inputText.value = text;
        currentFileName = "";
        fileName.textContent = "Clipboard paste";
        lastShuffleOrder = [];
        setOutput("");
        updateStats();
      })
      .catch(function () {
        inputText.focus();
        setStatus("Clipboard permission blocked. Paste into the input box.");
      });
  });

  inputText.addEventListener("input", function () {
    currentFileName = currentFileName || "";
    if (!currentFileName) {
      fileName.textContent = inputText.value ? "Manual input" : "No file loaded";
    }
    lastShuffleOrder = [];
    setOutput("");
    updateStats();
  });

  shuffleButton.addEventListener("click", function () {
    var options = getOutputOptions();
    var result = randomizeLog(inputText.value, options);

    if (!inputText.value) {
      setStatus("Add a log before shuffling.");
      return;
    }

    if (result.parsed.entries.length < 2) {
      setOutput(result.output || "");
      setStatus("Need at least two entries to shuffle.");
      return;
    }

    lastShuffleOrder = result.order;
    setOutput(result.output);
    setStatus(
      result.changed
        ? "Entries shuffled." + describeOptions(options)
        : "Entries shuffled into the same order. Click again."
    );
  });

  markerModeInputs.forEach(function (input) {
    input.addEventListener("change", rebuildOutputFromOptions);
  });

  addRandomNote.addEventListener("change", rebuildOutputFromOptions);

  copyButton.addEventListener("click", function () {
    var value = outputText.value;
    if (!value) {
      return;
    }

    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      outputText.focus();
      outputText.select();
      setStatus("Output selected. Use the system copy command.");
      return;
    }

    navigator.clipboard
      .writeText(value)
      .then(function () {
        setStatus("Output copied to the clipboard.");
      })
      .catch(function () {
        outputText.focus();
        outputText.select();
        setStatus("Copy blocked. Output selected instead.");
      });
  });

  downloadButton.addEventListener("click", function () {
    if (!outputText.value) {
      return;
    }

    var blob = new Blob([outputText.value], {
      type: "text/plain;charset=utf-8"
    });
    var url = URL.createObjectURL(blob);
    var anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = outputFileName(currentFileName);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setStatus("Download created.");
  });

  updateStats();
})();

import { readFileSync } from "fs";

function isNotComment(line) {
  return !line.startsWith("//");
}

function splitDataLine(line) {
  const commentIdx = line.indexOf("//");
  const uncommented = commentIdx === -1 ? line : line.slice(0, commentIdx);

  return uncommented.split(/\t|,| /).filter((val) => val !== "");
}

function parseBpmInfo(bpmInfo, data, i) {
  while (data[i] !== "#END") {
    if (isNotComment(data[i])) {
      splitDataLine(data[i]).forEach((val) => {
        bpmInfo.push(val);
      });
    }

    i++;
  }
}

function getVoxData() {
  const lines = readFileSync("input.vox").toString().split("\n");
  const data = [];

  lines.forEach((line) => {
    data.push(line.replace(/\r/g, ""));
  });

  return data;
}

function vox2kson() {
  const data = getVoxData();
  const tracks = [];
  const bpmInfo = [];

  for (let i = 0; i < 8; i++) {
    tracks.push([]);
  }

  data.forEach((line, i) => {
    switch (line) {
      case "#FORMAT VERSION":
        break;
      case "#BEAT INFO":
        break;
      case "#BPM INFO":
        parseBpmInfo(bpmInfo, data, i + 1);

        break;
      default:
        break;
    }
  });
}

vox2kson();

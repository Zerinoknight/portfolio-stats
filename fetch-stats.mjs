import { readFile, writeFile } from "node:fs/promises";

const KEY = process.env.YOUTUBE_API_KEY;
const MAIN_CHANNEL = "UCSnBdNUh1eSuiEfKTIOOQUQ";
const SECOND_CHANNEL = "UCvYBA31n8_kJr4mjHcbkF3g";
const VIDEOS = {
  penny: "o_OO_JbpTQ0",
  arisu: "yeS29acWeW4",
  peak: "-OQDKZHjO-w",
};

const fmt = (n) => {
  n = Number(n);
  if (n >= 1e6) return `${Math.floor(n / 1e5) / 10}M`;
  if (n >= 1e3) return `${Math.floor(n / 100) / 10}K`;
  return String(n);
};

async function yt(endpoint, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  url.search = new URLSearchParams({ ...params, key: KEY });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${endpoint} failed: ${res.status} ${await res.text()}`);
  return res.json();
}

const channels = await yt("channels", {
  part: "statistics",
  id: [MAIN_CHANNEL, SECOND_CHANNEL].join(","),
});
const videos = await yt("videos", {
  part: "statistics",
  id: Object.values(VIDEOS).join(","),
});

const chan = (id) => channels.items.find((c) => c.id === id)?.statistics;
const vid = (id) => videos.items.find((v) => v.id === id)?.statistics;

const main = chan(MAIN_CHANNEL);
const second = chan(SECOND_CHANNEL);
if (!main || !second) throw new Error("Channel ID not found, check your IDs");

const manual = JSON.parse(await readFile("manual.json", "utf8"));

const cards = { agnes: manual.cards.agnes };
for (const [name, id] of Object.entries(VIDEOS)) {
  const s = vid(id);
  if (!s) throw new Error(`Video ID not found: ${name}`);
  cards[name] = `${fmt(s.viewCount)} views · ${manual.cardSuffix[name]}`;
}

const out = {
  updated: new Date().toISOString().slice(0, 10),
  tiktokTopPost: manual.tiktokTopPost,
  youtubeChannelViews: fmt(main.viewCount),
  audience: manual.audience,
  cards,
  caseStudy: {
    youtube: `${fmt(second.viewCount)} lifetime views · ${second.subscriberCount} subscribers · ${manual.caseStudy.youtubeWatchHours} watch hours`,
    tiktok: manual.caseStudy.tiktok,
    instagram: manual.caseStudy.instagram,
  },
};

await writeFile("stats.json", JSON.stringify(out, null, 2) + "\n");
console.log(out);

import { YoutubeTranscript } from "youtube-transcript";

export default async function handler(req, res) {
  try {
    const id = (req.query.id || "").trim();
    const lang = (req.query.lang || "fr,en").trim();
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
      return res.status(400).json({ error: "Invalid or missing video id" });
    }

    const langs = lang.split(",");
    let transcript = null, lastErr = null;

    for (const l of langs) {
      try {
        transcript = await YoutubeTranscript.fetchTranscript(id, { lang: l });
        if (transcript?.length) break;
      } catch (e) { lastErr = e; }
    }

    if (!transcript?.length) {
      try {
        transcript = await YoutubeTranscript.fetchTranscript(id);
      } catch (e) { lastErr = e; }
    }

    if (!transcript?.length) {
      return res.status(404).json({ error: "No transcript found", detail: String(lastErr || "") });
    }

    const out = transcript.map(t => ({ text: t.text, start: t.offset, dur: t.duration }));
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate");
    return res.status(200).json(out);
  } catch (e) {
    return res.status(500).json({ error: "Server error", detail: String(e) });
  }
}

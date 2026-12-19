/**
 * Keyword answers to common how-to questions, used while the chatbot service is not connected.
 * It knows only what this site does; it reads no records.
 */
const answers: { keywords: string[]; reply: string }[] = [
  {
    keywords: ["report", "complain", "debris", "dump"],
    reply:
      "To report debris or dust, open Report, add a photo and pick the spot on the map (or allow location). The AI suggests a waste category and a person checks it before anything happens.",
  },
  {
    keywords: ["status", "track", "my report", "incident"],
    reply:
      "Each report moves through submitted, triaged, under review, assigned, action in progress, resolved and closed. Sign in to follow your own reports; I can look them up once the chatbot service is connected.",
  },
  {
    keywords: ["aqi", "air", "pollution", "pm10", "pm2.5", "pm25"],
    reply:
      "The Air-quality monitoring panel shows live readings for Hyderabad's stations on the US EPA AQI scale. A station marked stale hasn't sent a fresh reading. The interactive map shows the same stations and a heatmap.",
  },
  {
    keywords: ["sprinkler", "misting", "equipment", "switch"],
    reply:
      "Coordinators and field operators switch dust-control equipment on or off, and the 3D view shows it running. No real devices are connected, so it changes the record and the animation only.",
  },
  {
    keywords: ["recycl", "recovery", "facility", "material", "e-waste", "ewaste"],
    reply:
      "Verified waste becomes a material batch that's matched to a suitable recovery facility, ranked by distance, capacity and verification. E-waste only ever goes to e-waste facilities.",
  },
  {
    keywords: ["hotspot", "risk"],
    reply:
      "Hotspot risk bands come from PM readings, station freshness, debris volume, site activity and repeat complaints. When an input is missing the band says \"insufficient data\" rather than guessing.",
  },
  {
    keywords: ["sync+", "sync plus", "price", "plan"],
    reply: "Sync+ adds material passports, facility matching and city-wide operations. See the plans on the Sync+ page.",
  },
];

const fallback =
  "I can help with reporting debris, tracking a report, air quality, dust-control equipment, recycling and hotspots. What would you like to know?";

export function offlineReply(message: string): string {
  const text = message.toLowerCase();
  return answers.find((answer) => answer.keywords.some((keyword) => text.includes(keyword)))?.reply ?? fallback;
}

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const REQUEST_TIMEOUT_MS = 8000;
const COMMENTARY_COOLDOWN_MS = 20000;

let lastCommentaryRequestAt = 0;
let commentaryRequestInFlight = false;

const requestCompletion = async (prompt) => {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": process.env.OPENROUTER_APP_NAME || "Krikbuzz Live",
        ...(process.env.OPENROUTER_SITE_URL
          ? { "HTTP-Referer": process.env.OPENROUTER_SITE_URL }
          : {}),
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "openrouter/free",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenRouter request failed with status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new Error("OpenRouter returned an empty response");
    }
    return content.trim();
  } finally {
    clearTimeout(timeout);
  }
};

const fallbackCommentary = (ball) => {
  if (ball.isWicket) {
    return `${ball.dismissedPlayer || ball.batsman} is out, ${ball.wicketType || "wicket"} off ${ball.bowler}.`;
  }
  if (ball.extraType === "wide") return `Wide from ${ball.bowler}; one extra run to ${ball.battingTeam || "the batting side"}.`;
  if (ball.extraType === "no-ball") return `No-ball from ${ball.bowler}; ${ball.batsmanRuns} off the bat plus the penalty.`;
  if (ball.extraType === "bye" || ball.extraType === "leg-bye") {
    return `${ball.extras} ${ball.extraType}${ball.extras === 1 ? "" : "s"} added, with no runs credited to ${ball.batsman}.`;
  }
  if (ball.batsmanRuns === 4) return `${ball.batsman} finds the boundary for four off ${ball.bowler}.`;
  if (ball.batsmanRuns === 6) return `${ball.batsman} clears the ropes for six off ${ball.bowler}.`;
  return `${ball.batsman} scores ${ball.runs} off ${ball.bowler}.`;
};

exports.generateCommentary = async (ballData) => {
  const fallback = fallbackCommentary(ballData.ball || ballData);
  const now = Date.now();
  if (
    commentaryRequestInFlight ||
    now - lastCommentaryRequestAt < COMMENTARY_COOLDOWN_MS
  ) {
    return fallback;
  }

  commentaryRequestInFlight = true;
  lastCommentaryRequestAt = now;
  try {
    const ball = ballData.ball || ballData;
    const prompt = `Generate one short cricket commentary line using only this verified delivery data. Do not invent statistics or events. Return at most 25 words.\n${JSON.stringify({
      batsman: ball.batsman,
      bowler: ball.bowler,
      runs: ball.runs,
      batsmanRuns: ball.batsmanRuns,
      extras: ball.extras,
      extraType: ball.extraType,
      isWicket: ball.isWicket,
      wicketType: ball.wicketType,
    })}`;
    return (await requestCompletion(prompt)).slice(0, 500);
  } catch (error) {
    console.error("Commentary AI Error:", error.message);
    return fallback;
  } finally {
    commentaryRequestInFlight = false;
  }
};

const fallbackModeration = (message) => {
  const text = message.toLowerCase();
  const abusivePatterns = [
    /\b(?:fuck(?:ing)?|shit|bullshit|bitch|asshole|bastard|cunt|dickhead)\b/i,
    /\b(?:kill|hurt|beat|rape|attack)\s+(?:you|him|her|them|yourself)\b/i,
    /\bi(?:'ll| will)\s+(?:kill|hurt|beat|attack)\b/i,
    /\b(?:go\s+)?(?:die|kill yourself)\b/i,
    /\b(?:nazi|terrorist)\s+(?:scum|pig)\b/i,
  ];

  const matched = abusivePatterns.some((pattern) => pattern.test(text));
  return {
    allowed: !matched,
    reason: matched ? "Message violates the community guidelines." : "",
    moderatedByAI: false,
  };
};

const parseModerationResponse = (raw) => {
  const parsed = JSON.parse(
    raw.replace(/```json/gi, "").replace(/```/g, "").trim()
  );
  if (typeof parsed.allowed !== "boolean") {
    throw new Error("Invalid moderation response");
  }
  return {
    allowed: parsed.allowed,
    reason: typeof parsed.reason === "string" ? parsed.reason : "",
    moderatedByAI: true,
  };
};

exports.moderateMessage = async (message) => {
  const localDecision = fallbackModeration(message);
  if (!localDecision.allowed) return localDecision;

  try {
    const prompt = `Moderate this cricket community message. Block hate or discrimination, threats, harassment, targeted abuse, and explicit sexual content. Allow ordinary cricket discussion, friendly banter, and criticism. Return only JSON with boolean "allowed" and short string "reason".\nMessage: ${JSON.stringify(message)}`;
    return parseModerationResponse(await requestCompletion(prompt));
  } catch (error) {
    console.error("Moderation AI Error; applying local policy:", error.message);
    return localDecision;
  }
};

const unavailableAnswer = "I cannot answer this from the available match data.";

exports.answerMatchQuestion = async (question, matchFacts) => {
  const query = question.toLowerCase();
  const currentInnings = matchFacts.currentInnings;

  if (/\b(top|most|highest|leading)\b.*\b(scorer|runs|batting)\b/.test(query)) {
    const scorers = /\b(overall|across the match|match-wide)\b/.test(query)
      ? matchFacts.topScorersAcrossMatch
      : matchFacts.topScorersInCurrentInnings;
    const leader = scorers?.[0];
    return leader
      ? `${leader._id} is the leading scorer${scorers === matchFacts.topScorersAcrossMatch ? " across the match" : " in the current innings"} with ${leader.runs} runs in the stored ball data.`
      : unavailableAnswer;
  }

  if (/\b(top|most|leading)\b.*\b(wicket|bowler)\b/.test(query)) {
    const leader = matchFacts.topWicketTakersAcrossMatch?.[0];
    return leader
      ? `${leader._id} has taken ${leader.wickets} wicket${leader.wickets === 1 ? "" : "s"} in the stored match data.`
      : unavailableAnswer;
  }

  if (/\b(last|latest|recent)\b.*\b(ball|delivery)\b/.test(query)) {
    const ball = matchFacts.recentBalls?.[matchFacts.recentBalls.length - 1];
    if (!ball) return unavailableAnswer;
    if (ball.isWicket) {
      return `The latest recorded delivery was a wicket: ${ball.batsman} was out to ${ball.bowler} (${ball.wicketType || "wicket"}).`;
    }
    return `The latest recorded delivery was ${ball.runs} run${ball.runs === 1 ? "" : "s"} from ${ball.bowler} to ${ball.batsman}${ball.extraType !== "none" ? ` (${ball.extraType})` : ""}.`;
  }

  if (/\b(score|runs|wickets|overs|run rate|current innings|batting team)\b/.test(query)) {
    if (!currentInnings) return unavailableAnswer;
    if (/\brun rate\b/.test(query) && !/\b(score|runs|wickets|overs)\b/.test(query)) {
      return `The recorded run rate is ${currentInnings.runRate} runs per over after ${currentInnings.overs} overs.`;
    }
    if (/\bovers\b/.test(query) && !/\b(score|runs|wickets)\b/.test(query)) {
      return `${currentInnings.battingTeam} have faced ${currentInnings.overs} overs in innings ${currentInnings.inningsNumber}.`;
    }
    return `${currentInnings.battingTeam} are ${currentInnings.runs}/${currentInnings.wickets} after ${currentInnings.overs} overs (run rate ${currentInnings.runRate}).`;
  }

  return unavailableAnswer;
};

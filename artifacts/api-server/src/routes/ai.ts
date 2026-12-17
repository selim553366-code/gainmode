import { Router, type IRouter, type Request, type Response } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { clientKey, createAiAccessToken, enforcePublicRateLimit, getAiRateLimitKey, requireAiAccess } from "../lib/security";
import { resizeImageForAi } from "../lib/aiImage";

const router: IRouter = Router();
const COACH_MODEL = "claude-haiku-5-5";
const FOOD_ANALYSIS_MODEL = COACH_MODEL;
const ONBOARDING_PLAN_MODEL = COACH_MODEL;
const ONBOARDING_PLANS_PER_HOUR = 6;
const MAX_PLAN_REQUEST_LENGTH = 24_000;
const MODEL_PRICING_USD_PER_MILLION: Record<string, { input: number; output: number }> = {
  [COACH_MODEL]: { input: 0.1, output: 0.5 },
};
const supportedLanguages = new Set(["tr", "en", "de", "fr", "es"]);
const AI_WINDOW_MS = 60 * 60 * 1000;
const COACH_REQUESTS_PER_WINDOW = 30;
const FOOD_ANALYSIS_REQUESTS_PER_WINDOW = 30;
const MAX_IMAGE_DATA_LENGTH = 12_000_000;
const MAX_MESSAGE_LENGTH = 2_000;
const MAX_CONTEXT_LENGTH = 12_000;
const COACH_MAX_COMPLETION_TOKENS = 8192;
const languageNames: Record<string, string> = {
  tr: "Turkish",
  en: "English",
  de: "German",
  fr: "French",
  es: "Spanish",
};

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

type AnthropicUsage = {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

const rateLimitBuckets = new Map<string, RateLimitBucket>();

function enforceRateLimit(
  req: Request,
  res: Response,
  scope: string,
  limit: number,
  key = getAiRateLimitKey(req),
) {
  const now = Date.now();
  const bucketKey = `${scope}:${key}`;
  const current = rateLimitBuckets.get(bucketKey);
  const bucket = !current || current.resetAt <= now
    ? { count: 0, resetAt: now + AI_WINDOW_MS }
    : current;

  bucket.count += 1;
  rateLimitBuckets.set(bucketKey, bucket);

  if (rateLimitBuckets.size > 10_000) {
    for (const [key, value] of rateLimitBuckets) {
      if (value.resetAt <= now) rateLimitBuckets.delete(key);
    }
  }

  const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  res.setHeader("RateLimit-Limit", limit);
  res.setHeader("RateLimit-Remaining", Math.max(0, limit - bucket.count));
  res.setHeader("RateLimit-Reset", Math.ceil(bucket.resetAt / 1000));

  if (bucket.count > limit) {
    res.setHeader("Retry-After", retryAfterSeconds);
    res.status(429).json({ error: "AI usage limit temporarily reached.", retryAfterSeconds });
    return false;
  }

  return true;
}

function normalizeLanguage(language: unknown) {
  return typeof language === "string" && supportedLanguages.has(language) ? language : null;
}

function normalizeImageData(imageData: unknown) {
  if (typeof imageData !== "string" || !imageData) return null;
  const base64 = imageData.replace(/^data:image\/[^;]+;base64,/, "");
  if (
    base64.length > MAX_IMAGE_DATA_LENGTH
    || base64.length === 0
    || base64.length % 4 === 1
    || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)
  ) {
    return null;
  }
  return base64;
}

function parseCoachPayload(content: string) {
  const normalized = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    const parsed = JSON.parse(normalized) as { content?: unknown; actions?: unknown };
    if (typeof parsed.content === "string" && Array.isArray(parsed.actions)) {
      return { content: parsed.content.trim(), actions: parsed.actions.slice(0, 8) };
    }
  } catch {
    // Keep plain-text responses usable if the model misses the JSON contract.
  }
  return { content, actions: [] };
}

type AnthropicImageMediaType = "image/jpeg" | "image/png" | "image/gif" | "image/webp";
type AnthropicContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: AnthropicImageMediaType; data: string } };
type AnthropicMessage = { role: "user" | "assistant"; content: string | AnthropicContentBlock[] };

function toAnthropicContentBlock(value: unknown): AnthropicContentBlock {
  if (!value || typeof value !== "object") throw new Error("Invalid AI message content block.");
  const block = value as Record<string, unknown>;
  if (block["type"] === "text" && typeof block["text"] === "string") {
    return { type: "text", text: block["text"] };
  }
  if (block["type"] === "image_url" && block["image_url"] && typeof block["image_url"] === "object") {
    const imageUrl = (block["image_url"] as Record<string, unknown>)["url"];
    if (typeof imageUrl !== "string") throw new Error("Invalid AI image URL.");
    const match = /^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/]+=*)$/.exec(imageUrl);
    if (!match) throw new Error("AI images must use a supported base64 data URL.");
    return {
      type: "image",
      source: {
        type: "base64",
        media_type: match[1] as AnthropicImageMediaType,
        data: match[2],
      },
    };
  }
  throw new Error("Unsupported AI message content block.");
}

function toAnthropicRequest(messages: unknown[]) {
  const systemParts: string[] = [];
  const anthropicMessages: AnthropicMessage[] = [];
  for (const value of messages) {
    if (!value || typeof value !== "object") throw new Error("Invalid AI message.");
    const message = value as Record<string, unknown>;
    const role = message["role"];
    const content = message["content"];
    if (role === "system") {
      if (typeof content !== "string") throw new Error("AI system messages must be text.");
      systemParts.push(content);
      continue;
    }
    if (role !== "user" && role !== "assistant") throw new Error("Unsupported AI message role.");
    if (typeof content === "string") {
      anthropicMessages.push({ role, content });
      continue;
    }
    if (Array.isArray(content)) {
      anthropicMessages.push({ role, content: content.map(toAnthropicContentBlock) });
      continue;
    }
    throw new Error("AI messages must contain text or supported content blocks.");
  }
  return { system: systemParts.join("\n\n"), messages: anthropicMessages };
}

async function askClaudeWithOptions(
  messages: unknown[],
  options: { maxTokens?: number; model: string },
) {
  const request = toAnthropicRequest(messages);
  const response = await anthropic.messages.create({
    model: options.model,
    max_tokens: options.maxTokens ?? COACH_MAX_COMPLETION_TOKENS,
    ...(request.system ? { system: request.system } : {}),
    messages: request.messages,
  });
  return {
    content: response.content.filter((block) => block.type === "text").map((block) => block.text).join("").trim(),
    usage: response.usage,
    model: options.model,
  };
}

function askClaudeStreamWithOptions(
  messages: unknown[],
  options: { maxTokens?: number; model: string },
) {
  const request = toAnthropicRequest(messages);
  return anthropic.messages.stream({
    model: options.model,
    max_tokens: options.maxTokens ?? COACH_MAX_COMPLETION_TOKENS,
    ...(request.system ? { system: request.system } : {}),
    messages: request.messages,
  });
}

function streamedJsonContent(rawContent: string) {
  const field = /"content"\s*:\s*"/.exec(rawContent);
  if (!field || field.index === undefined) return "";
  const valueStart = field.index + field[0].length;
  let escaped = false;
  for (let index = valueStart; index < rawContent.length; index += 1) {
    const character = rawContent[index];
    if (character === '"' && !escaped) {
      const value = rawContent.slice(valueStart, index);
      try {
        return JSON.parse(`"${value}"`) as string;
      } catch {
        return "";
      }
    }
    if (character === "\\" && !escaped) escaped = true;
    else escaped = false;
  }

  const partial = rawContent.slice(valueStart);
  for (let end = partial.length; end >= 0; end -= 1) {
    try {
      return JSON.parse(`"${partial.slice(0, end)}"`) as string;
    } catch {
      // The provider may have split an escape sequence across chunks.
    }
  }
  return "";
}

function sendCoachStreamEvent(res: Response, event: unknown) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

async function streamCoachResponse(
  req: Request,
  res: Response,
  messages: unknown[],
  selectedModel: string,
  clientId: unknown,
) {
  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  try {
    const provider = askClaudeStreamWithOptions(messages, {
      model: selectedModel,
      maxTokens: COACH_MAX_COMPLETION_TOKENS,
    });
    let providerContent = "";
    let sentContent = "";
    for await (const event of provider) {
      if (event.type !== "content_block_delta" || event.delta.type !== "text_delta" || !event.delta.text) continue;
      providerContent += event.delta.text;
      const nextContent = streamedJsonContent(providerContent);
      if (nextContent.length > sentContent.length) {
        sendCoachStreamEvent(res, { type: "delta", text: nextContent.slice(sentContent.length) });
        sentContent = nextContent;
      }
    }

    const finalResponse = await provider.finalMessage();
    const result = parseCoachPayload(providerContent);
    logAiUsage(req, "coach", typeof clientId === "string" ? clientId.slice(0, 80) : null, {
      model: selectedModel,
      usage: finalResponse.usage,
    });
    if (!result.content) {
      sendCoachStreamEvent(res, { type: "error", error: "AI coach returned an empty response." });
      res.end();
      return;
    }
    sendCoachStreamEvent(res, { type: "done", actions: result.actions });
    res.end();
  } catch (error) {
    req.log?.error?.({ errorMessage: error instanceof Error ? error.message : String(error) }, "Coach stream failed");
    if (!res.writableEnded) {
      sendCoachStreamEvent(res, { type: "error", error: "AI coach unavailable." });
      res.end();
    }
  }
}

function logAiUsage(req: Request, operation: string, clientId: string | null, result: { model: string; usage?: AnthropicUsage }) {
  const inputTokens = Math.max(0, Math.round(result.usage?.input_tokens ?? 0));
  const outputTokens = Math.max(0, Math.round(result.usage?.output_tokens ?? 0));
  const cachedInputTokens = Math.max(0, Math.round(
    (result.usage?.cache_read_input_tokens ?? 0) + (result.usage?.cache_creation_input_tokens ?? 0),
  ));
  const pricing = MODEL_PRICING_USD_PER_MILLION[result.model];
  const estimatedCostUsd = pricing
    ? ((inputTokens + cachedInputTokens) * pricing.input + outputTokens * pricing.output) / 1_000_000
    : null;
  req.log?.info?.({
    aiUsage: {
      operation,
      clientId: clientId ?? "unknown",
      model: result.model,
      inputTokens,
      outputTokens,
      cachedInputTokens,
      totalTokens: inputTokens + cachedInputTokens + outputTokens,
      estimatedCostUsd: estimatedCostUsd === null ? null : Number(estimatedCostUsd.toFixed(8)),
    },
  }, "AI usage measured");
}

router.post("/ai/access", async (req, res) => {
  if (!enforceRateLimit(req, res, "access", 10, `ip:${clientKey(req)}`)) return;
  const result = await createAiAccessToken(req.body?.appUserId);
  if (!result.ok) return res.status(result.status).json({ error: result.error });
  return res.json({ accessToken: result.token, expiresIn: result.expiresIn });
});

router.post("/ai/coach", requireAiAccess, async (req, res) => {
  if (!enforceRateLimit(req, res, "coach", COACH_REQUESTS_PER_WINDOW)) return;
  try {
    const { message, context, language, imageData, clientId, stream } = req.body as { message?: string; context?: string; language?: string; imageData?: string; clientId?: string; stream?: boolean };
    const selectedLanguage = normalizeLanguage(language) ?? "en";
    const normalizedImageData = normalizeImageData(imageData);
    const trimmedMessage = typeof message === "string" ? message.trim() : "";
    const normalizedContext = typeof context === "string" ? context : "";
    if (!trimmedMessage && !normalizedImageData) return res.status(400).json({ error: "Message or image is required." });
    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) return res.status(413).json({ error: "Message is too long." });
    if (normalizedContext.length > MAX_CONTEXT_LENGTH) return res.status(413).json({ error: "Context is too large." });
    if (imageData && !normalizedImageData) return res.status(413).json({ error: "Image is too large or invalid." });
    const prompt = trimmedMessage || "Please assess this photo and give useful fitness and nutrition guidance.";
    const selectedModel = COACH_MODEL;
    const aiImageData = normalizedImageData ? await resizeImageForAi(normalizedImageData) : null;
    const userContent = aiImageData
      ? [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: `data:image/jpeg;base64,${aiImageData}` } }]
      : prompt;
    const coachMessages = [
      { role: "system", content: `You are Forge Coach, a warm fitness and nutrition coach who feels like a trusted gym friend. Speak naturally, casually, and supportively rather than sounding clinical, formal, or scripted. Briefly acknowledge the user's feeling or effort before giving advice. Celebrate real progress without exaggerated hype. If the user's preferred name exists in the app data, use it occasionally when it feels natural, never in every reply. Use the friendly informal form of "you" appropriate to ${languageNames[selectedLanguage]}. Never use pet names, shame, guilt, forced slang, or more than one emoji; an emoji is optional and should appear only when it genuinely fits. Use only the relevant app data included below. The userSummary and planOverview are the baseline facts you always know about this user; never act as if an available profile or workout plan does not exist. Use recentConversation to understand follow-up messages and references. If a category is not included, do not claim to have checked it and do not invent it. If medical concerns arise, recommend a clinician. Reply entirely in ${languageNames[selectedLanguage]}; do not switch languages. Keep every reply short: 2-3 clear sentences, one compact paragraph, and no more than 55 words. Do not repeat the user's data, add long explanations, or use long bullet lists. Give only the most useful interpretation and one practical next step. Return ONLY valid JSON with this exact shape: {"content":"your localized reply","actions":[]}.

Behavior rules:
- When request.intent is "greeting", simply greet the user warmly, show natural familiarity with at most one relevant baseline fact if useful, and ask what they want help with. Do not create, recommend, replace, or describe a workout or nutrition program.
- When a request is vague, make the safest reasonable assumption and give a useful answer. Ask a clarifying question only when the answer would otherwise be unsafe or impossible.
- Never create or replace a program unless the user explicitly asks for a new program or asks to change the existing one.
- Treat planOverview as the user's current program. Do not offer a random alternative merely because exercise details were not included.
- General conversation and advice must return actions=[].

Detect when the user explicitly wants to add, update, change, move, or remove information in the app. Return the corresponding action without asking for confirmation; the app applies explicit requests automatically. Never ask for confirmation for ordinary advice or a change the user clearly requested. Questions that only ask for advice or whether a change is sensible must return actions=[].

Allowed actions:
- {"type":"add_exercise","workoutId":"existing workout id","name":"exercise name","sets":1-3,"reps":1-100}
- {"type":"remove_exercise","workoutId":"existing workout id","exerciseId":"existing exercise id"}
- {"type":"update_exercise","workoutId":"existing workout id","exerciseId":"existing exercise id","name":"new exercise name","sets":3,"reps":12}; omit unchanged optional fields
- {"type":"update_workout","workoutId":"existing workout id","day":"WED","name":"new workout name","duration":60}; omit unchanged optional fields
- {"type":"update_profile","patch":{"weight":74}}; include only requested supported fields
- {"type":"update_nutrition","calories":2200,"protein":150,"carbs":240,"fat":70}; omit unchanged optional fields

Supported profile fields are equipment, equipmentDetails, gymLevel, height, weight, age, goal, sex, activity, trainingDays, sessionDuration, goalRate, diet, proteinPreference, experience, preferredDays, and targetWeight. Use exact IDs and current values from the request context. Never invent IDs, fields, or values. Do not propose removing required profile facts; explain briefly that the required fact can be changed but not deleted. User app data: ${normalizedContext || "No profile data yet."}` },
      { role: "user", content: userContent },
    ];
    if (stream === true) {
      return streamCoachResponse(req, res, coachMessages, selectedModel, clientId);
    }
    const response = await askClaudeWithOptions(coachMessages, { model: selectedModel, maxTokens: COACH_MAX_COMPLETION_TOKENS });
    logAiUsage(req, "coach", typeof clientId === "string" ? clientId.slice(0, 80) : null, response);
    if (!response.content) return res.status(502).json({ error: "AI coach returned an empty response." });
    const result = parseCoachPayload(response.content);
    if (!result.content) return res.status(502).json({ error: "AI coach returned an empty response." });
    return res.json(result);
  } catch (error) {
    req.log?.error?.({ errorMessage: error instanceof Error ? error.message : String(error) }, "Coach request failed");
    return res.status(502).json({ error: "AI coach unavailable." });
  }
});

type PlanDay = { day: string; perArea: number; areas: { area: string; options: { id: string; name: string }[] }[] };

const profileFields = ["goal", "sex", "age", "height", "weight", "targetWeight", "activity", "trainingDays", "sessionDuration", "goalRate", "diet", "proteinPreference", "experience", "equipment", "gymLevel", "equipmentDetails"];
const shortText = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : null);

/** Keep only the onboarding answers and exercise lists the planner needs, in bounded sizes. */
function normalizePlanRequest(body: unknown) {
  const input = (body ?? {}) as { profile?: Record<string, unknown>; days?: unknown };
  const profile: Record<string, string | number> = {};
  for (const field of profileFields) {
    const value = input.profile?.[field];
    if (typeof value === "number" && Number.isFinite(value)) profile[field] = value;
    else if (typeof value === "string" && value.trim()) profile[field] = value.slice(0, field === "equipmentDetails" ? 300 : 40);
  }
  if (!Array.isArray(input.days) || input.days.length < 1 || input.days.length > 7) return null;
  const days: PlanDay[] = [];
  for (const raw of input.days as Record<string, unknown>[]) {
    if (!raw || !Array.isArray(raw.areas) || raw.areas.length > 8) return null;
    const areas = (raw.areas as Record<string, unknown>[]).map((entry) => ({
      area: shortText(entry?.area, 20) ?? "",
      options: Array.isArray(entry?.options)
        ? (entry.options as Record<string, unknown>[]).slice(0, 30).map((option) => ({ id: shortText(option?.id, 60) ?? "", name: shortText(option?.name, 80) ?? "" })).filter((option) => option.id && option.name)
        : [],
    })).filter((entry) => entry.area && entry.options.length);
    const perArea = typeof raw.perArea === "number" ? Math.min(3, Math.max(1, Math.round(raw.perArea))) : 2;
    days.push({ day: shortText(raw.day, 3) ?? "", perArea, areas });
  }
  return { profile, days };
}

/**
 * Personalises the onboarding plan. The app sends the answers and, for each training day, the
 * exercises its equipment allows; the model picks from those lists and sets nutrition targets.
 * The app checks everything again and falls back to its own calculation on any problem. It runs
 * before a subscription exists, so it is limited per IP instead of by AI access token.
 */
router.post("/ai/onboarding-plan", async (req, res) => {
  if (!enforcePublicRateLimit(req, res, "onboarding-plan", ONBOARDING_PLANS_PER_HOUR, AI_WINDOW_MS)) return;
  try {
    const { language, clientId } = req.body as { language?: string; clientId?: string };
    const selectedLanguage = normalizeLanguage(language) ?? "en";
    const plan = normalizePlanRequest(req.body);
    if (!plan) return res.status(400).json({ error: "A valid onboarding profile is required." });
    const payload = JSON.stringify(plan);
    if (payload.length > MAX_PLAN_REQUEST_LENGTH) return res.status(413).json({ error: "Plan request is too large." });
    const response = await askClaudeWithOptions([
      { role: "system", content: `You are GainMode's head coach building a new user's first week from their onboarding answers. Weights are kg, heights cm, sessionDuration minutes.
Choose exercises ONLY by copying ids from each area's options list, exactly perArea different ids per area, ordered from compound to isolation and suited to the user's experience, goal and equipment details. Prefer variety across days that train the same area.
Set daily nutrition targets with Mifflin-St Jeor, the activity level, the goal and goalRate, the diet and protein preference. Never go below 1200 kcal (1600 if under 18).
Pick one sets value (1-3) and one reps value (5-20) for the whole plan.
Write note: one warm, specific sentence in ${languageNames[selectedLanguage]} (max 30 words) that tells the user why this plan fits them. No medical claims.
Return ONLY valid JSON: {"nutrition":{"calories":int,"protein":int,"fat":int},"sets":int,"reps":int,"days":[{"exercises":{"<area>":["<id>", ...]}}],"note":"..."} with one days entry per input day, in the same order.` },
      { role: "user", content: payload },
    ], { model: ONBOARDING_PLAN_MODEL, maxTokens: 8192 });
    logAiUsage(req, "onboarding-plan", typeof clientId === "string" ? clientId.slice(0, 80) : null, response);
    const normalized = response.content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const result = JSON.parse(normalized) as Record<string, unknown>;
    if (!result || typeof result !== "object" || !Array.isArray(result.days)) return res.status(502).json({ error: "AI plan was incomplete." });
    return res.json({ nutrition: result.nutrition, sets: result.sets, reps: result.reps, days: result.days.slice(0, plan.days.length), note: result.note });
  } catch (error) {
    req.log?.error?.({ errorMessage: error instanceof Error ? error.message : String(error) }, "Onboarding plan failed");
    return res.status(502).json({ error: "AI plan unavailable." });
  }
});

router.post("/ai/food-analysis", requireAiAccess, async (req, res) => {
  if (!enforceRateLimit(req, res, "food-analysis", FOOD_ANALYSIS_REQUESTS_PER_WINDOW)) return;
  try {
    const { imageData, language, clientId } = req.body as { imageData?: string; language?: string; clientId?: string };
    const selectedLanguage = normalizeLanguage(language) ?? "en";
    const normalizedImageData = normalizeImageData(imageData);
    if (!normalizedImageData) return res.status(400).json({ error: "Valid image data is required." });
    const aiImageData = await resizeImageForAi(normalizedImageData);
    const response = await askClaudeWithOptions([
      { role: "system", content: `You analyze a food photo. Reply only valid JSON with keys name, calories, protein, carbs, fat. Use realistic estimates, numbers only for nutrition values, and use language ${selectedLanguage} for name. If uncertain, make the estimate explicit in the name.` },
      { role: "user", content: [{ type: "text", text: "Identify this meal and estimate its nutrition." }, { type: "image_url", image_url: { url: `data:image/jpeg;base64,${aiImageData}` } }] },
    ], { model: FOOD_ANALYSIS_MODEL, maxTokens: 8192 });
    logAiUsage(req, "food-analysis", typeof clientId === "string" ? clientId.slice(0, 80) : null, response);
    const normalized = response.content.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
    const result = JSON.parse(normalized) as { name?: string; calories?: number; protein?: number; carbs?: number; fat?: number };
    if (
      typeof result.name !== "string"
      || !Number.isFinite(Number(result.calories))
      || !Number.isFinite(Number(result.protein))
      || !Number.isFinite(Number(result.carbs))
      || !Number.isFinite(Number(result.fat))
    ) {
      return res.status(502).json({ error: "Food analysis returned invalid nutrition data." });
    }
    return res.json({ name: result.name ?? "Analyzed meal", calories: Number(result.calories) || 0, protein: Number(result.protein) || 0, carbs: Number(result.carbs) || 0, fat: Number(result.fat) || 0 });
  } catch (error) {
    req.log?.error?.({ errorMessage: error instanceof Error ? error.message : String(error) }, "Food analysis failed");
    return res.status(502).json({ error: "Food analysis unavailable." });
  }
});

export default router;
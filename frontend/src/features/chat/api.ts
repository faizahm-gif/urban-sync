import { ApiError, apiRequest } from "../../lib/api-client";
import { offlineReply } from "./offline-helper";

export type LanguageCode = "en-IN" | "hi-IN" | "te-IN";

/** Request and response of POST /api/chat/messages (AGENTS.md section 6). Replace with the shared/ schema when it exists. */
export type ChatRequest = { conversationId: string | null; message: string; languageCode: LanguageCode };
export type ChatResponse = { conversationId: string; reply: string; modelVersion: string };

/** Marks replies written by the in-browser helper rather than the chatbot service. */
export const OFFLINE_MODEL_VERSION = "offline-helper";

/**
 * Sends a message to the chatbot. Until the backend serves the chat route (404) or while it can't be
 * reached (0), a small in-browser helper answers instead, and its replies are labelled as such.
 */
export async function sendChatMessage(request: ChatRequest): Promise<ChatResponse> {
  try {
    return await apiRequest<ChatResponse>("/chat/messages", { method: "POST", body: request });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 0)) {
      return { conversationId: request.conversationId ?? "offline", reply: offlineReply(request.message), modelVersion: OFFLINE_MODEL_VERSION };
    }
    throw error;
  }
}

/* A long tab's list of its later questions, under its first answer: each a
   link to the question, as the title menu's "Jump to" lists them, but on
   the page, where a visitor sees what the tab covers before reading on. */
import type { Thread } from "../config/language.ts";

/** How many questions a tab has before it lists them. */
export const JUMP_LIST_FROM = 6;

/** The id of a tab's question, by its number from 1: "work_2". No tab's
    id has a "_" in it, so none is a question's. */
export const questionAnchor = (threadId: string, questionNumber: number): string => `${threadId}_${questionNumber}`;

/** The questions a tab lists under its first answer, each with its id: its
    second on, or none, for a tab with fewer than JUMP_LIST_FROM. */
export function jumpList(thread: Pick<Thread, "id" | "messages">): Array<{ id: string; q: string }> {
  if (thread.messages.length < JUMP_LIST_FROM) return [];
  return thread.messages.slice(1).map((message, index) => ({ id: questionAnchor(thread.id, index + 2), q: message.q }));
}

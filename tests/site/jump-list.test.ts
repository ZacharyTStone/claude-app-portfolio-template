/* A long tab's list of its later questions (src/site/jump-list.ts): which
   tabs have one, and what each link is to. The built pages' links to a
   question are checked with every other link (tests/build). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { JUMP_LIST_FROM, jumpList, questionAnchor } from "../../src/site/jump-list.ts";

const threadOf = (count: number) => ({
  id: "work",
  messages: Array.from({ length: count }, (_, index) => ({ q: `question ${index + 1}?`, a: ["An answer."] })),
});

test("a tab with fewer questions than JUMP_LIST_FROM lists none", () => {
  assert.deepEqual(jumpList(threadOf(JUMP_LIST_FROM - 1)), []);
});

test("a long tab lists each question after its first, by its id", () => {
  const listed = jumpList(threadOf(JUMP_LIST_FROM));
  assert.equal(listed.length, JUMP_LIST_FROM - 1);
  assert.deepEqual(listed[0], { id: "work_2", q: "question 2?" });
  assert.deepEqual(listed.at(-1), { id: questionAnchor("work", JUMP_LIST_FROM), q: `question ${JUMP_LIST_FROM}?` });
});

test("a question's id is one no tab can have", () => {
  assert.doesNotMatch(questionAnchor("work", 2), /^[a-z0-9-]+$/);
});

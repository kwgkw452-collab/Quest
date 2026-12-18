import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
const root = new URL("../../", import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), "utf8");
function setup() {
  const c = vm.createContext({});
  c.window = c;
  for (const p of ["engine/core/story-compiler.js", "engine/core/story-registry.js",
    "engine/commands/story-commands.js", "data/camps.js", "data/mornings.js",
    "engine/stories/story-saki-departure.js", "engine/stories/m004.js"]) vm.runInContext(read(p), c, {filename:p});
  c.StoryRegistry.register({id:"S005",steps:[]}); // sentinel: route contract only, not proof of Story playback
  vm.runInContext(read("verification/s004-s008-integration/route-005.js"), c);
  return c;
}
test("original 004 ending and Battle unchanged; one Camp→Morning between them", () => {
  const c = setup(), reg = c.StoryRegistry;
  const originalEnding = reg.get("st004").steps;
  const originalBattle = Array.from(reg.get("m004").steps.slice(0,-1));
  const originalCamp = c.CampDatabase.get("CAMP_M004").steps[4].text;
  c.QuestIntegration005.install();
  c.QuestIntegration005.install(); // retry must not insert a second camp
  const paths = [];
  for (let id="st004"; id; id=reg.get(id).nextStoryId) {
    assert.ok(!paths.includes(id), "loop in route");
    paths.push(id);
  }
  assert.deepEqual(paths, ["st004","S004_TO_S005_NIGHT","m004","S005"]);
  assert.equal(reg.get("st004").steps, originalEnding);
  assert.deepEqual(Array.from(reg.get("m004").steps), originalBattle);
  assert.deepEqual(Array.from(reg.get(paths[1]).steps, v => v.type), ["camp","morning"]);
  assert.equal(c.CampDatabase.get("CAMP_M004").steps[4].text, originalCamp);
  assert.equal(c.CampDatabase.get("CAMP_AFTER_ST004").steps[4].button, "休む");
});
test("refuses drift before editing a route", () => {
  const c = setup(), reg = c.StoryRegistry;
  reg.get("S005").nextStoryId = "S006";
  assert.throws(() => c.QuestIntegration005.install(), /原本/);
  assert.equal(reg.get("st004").nextStoryId,"m004");
  assert.equal(reg.has("S004_TO_S005_NIGHT"),false);
});
test("preview uses independent save and does not replace original Audio/Pico playback", () => {
  const html=read("verification/s004-s008-integration/index.html");
  const bridge=read("verification/s004-s008-integration/bridge-start.js");
  assert.ok(html.indexOf("__EIGO_DEV_SAVE__ = true") < html.indexOf("save-manager.js"));
  assert.ok(html.includes("dialogue-voice-controller.js"));
  assert.doesNotMatch(bridge,/playBgm|playVoice|playSe|DialogueVoiceAudioInternal|voiceKey|PicoSupportController/);
});

// The parts of the day that don't touch the page: times, who is where, scenes, flows.
// The content file describes one day; nothing here knows it is 1811.

/** "07:30" -> 450 */
export function toMinutes(hhmm) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!match) throw new Error(`Not a time: ${hhmm}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** 450 -> "7:30 am" */
export function clockLabel(minutes) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  if (h === 0) return `12:${mm} am`;
  if (h === 12) return `12:${mm} pm`;
  return h < 12 ? `${h}:${mm} am` : `${h - 12}:${mm} pm`;
}

/** Morning light, day, dusk or night, for colouring the sky. */
export function lightAt(minutes) {
  // Early October in southern England: sunrise about 7:00, sunset about 6:30 pm.
  if (minutes < 6 * 60 + 15 || minutes >= 19 * 60 + 15) return 'night';
  if (minutes < 7 * 60 + 30) return 'dawn';
  if (minutes >= 17 * 60 + 45) return 'dusk';
  return 'day';
}

export function lifeById(content, id) {
  return content.lives.find((life) => life.id === id);
}

export function placeById(content, id) {
  return content.places.find((place) => place.id === id);
}

/** The timeline entry a life is in at a given minute (the last one that has started). */
export function entryAt(life, minutes) {
  let current = life.timeline[0];
  for (const entry of life.timeline) {
    if (toMinutes(entry.t) <= minutes) current = entry;
    else break;
  }
  return current;
}

/** The life's scenes in order, each with its minute and index. */
export function scenesOf(life) {
  return life.timeline
    .filter((entry) => entry.scene)
    .map((entry, index) => ({ ...entry.scene, t: entry.t, minutes: toMinutes(entry.t), place: entry.place, doing: entry.doing, index }));
}

/** The scene showing at this minute, if the life has reached one (the last one started). */
export function sceneAt(life, minutes) {
  let found = null;
  for (const scene of scenesOf(life)) if (scene.minutes <= minutes) found = scene;
  return found;
}

export function nextScene(life, minutes) {
  return scenesOf(life).find((scene) => scene.minutes > minutes) ?? null;
}

export function previousScene(life, minutes) {
  const earlier = scenesOf(life).filter((scene) => scene.minutes < minutes);
  return earlier.at(-1) ?? null;
}

/** The same minute across every life: one row per life, main lives first, linked lives after their parent. */
export function compareAt(content, minutes) {
  return orderedLives(content).map((life) => {
    const entry = entryAt(life, minutes);
    const place = placeById(content, entry.place);
    return { life, entry, place, asleep: /^asleep/i.test(entry.doing) };
  });
}

export function orderedLives(content) {
  const out = [];
  for (const life of content.lives.filter((l) => !l.parent)) {
    out.push(life);
    out.push(...content.lives.filter((l) => l.parent === life.id));
  }
  return out;
}

/** How long a life has been up and about at a minute, for the comparison panel. */
export function hoursAwake(life, minutes) {
  let wokeAt = null;
  for (const entry of life.timeline) {
    const t = toMinutes(entry.t);
    if (t > minutes) break;
    const asleep = /^asleep/i.test(entry.doing);
    if (asleep) wokeAt = null;
    else if (wokeAt === null) wokeAt = t;
  }
  return wokeAt === null ? 0 : (minutes - wokeAt) / 60;
}

export function flowById(content, id) {
  return content.flows.find((flow) => flow.id === id);
}

export function flowsOfType(content, type) {
  return content.flows.filter((flow) => flow.type === type);
}

export function sourcesFor(content, ids = []) {
  return ids.map((id) => content.sources.find((source) => source.id === id)).filter(Boolean);
}

/** Lives who are at a place at a minute. */
export function whoIsAt(content, placeId, minutes) {
  return content.lives.filter((life) => entryAt(life, minutes).place === placeId);
}

/** One prompt per scene and per life, with the shared style sentence, for an image tool. */
export function imagePrompts(content) {
  const style = content.meta.styleSentence;
  const out = [];
  for (const life of orderedLives(content)) {
    out.push({ id: `${life.id}-portrait`, title: `${life.name}, ${life.role}`, prompt: `${life.portraitPrompt} ${style}` });
    for (const scene of scenesOf(life)) {
      out.push({ id: `${life.id}-${scene.index + 1}`, title: `${life.name}: ${scene.title}`, prompt: `${scene.prompt} ${style}` });
    }
  }
  return out;
}

/** Where a scene's picture would live once it exists. */
export function imagePath(lifeId, sceneIndex) {
  return `images/${lifeId}-${sceneIndex + 1}.jpg`;
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { applyTheme, nextTheme, readTheme, saveTheme, THEME_KEY } from '../src/lib/theme.ts';
function store() {
  const values = new Map<string,string>();
  return { getItem: (key:string) => values.get(key) ?? null, setItem: (key:string,value:string) => { values.set(key,value); } };
}
test('light is the default and invalid saved values are ignored', () => {
  const storage = store();
  assert.equal(readTheme(storage), 'light');
  storage.setItem(THEME_KEY,'invalid');
  assert.equal(readTheme(storage), 'light');
  assert.equal(readTheme(), 'light');
});
test('theme switches both ways and persists across a reload', () => {
  const storage = store();
  saveTheme(nextTheme(readTheme(storage)),storage);
  assert.equal(readTheme(storage),'dark');
  saveTheme(nextTheme(readTheme(storage)),storage);
  assert.equal(readTheme(storage),'light');
});
test('blocked storage cannot prevent choosing a theme', () => {
  const storage = { getItem(){throw new Error('blocked');}, setItem(){throw new Error('blocked');} };
  assert.equal(readTheme(storage),'light');
  assert.doesNotThrow(()=>saveTheme('dark',storage));
});
test('theme applies to document and updates browser theme color', () => {
  const attributes = new Map<string,string>();
  const documentElement = {dataset: {theme:''}};
  const doc = { documentElement, querySelector: () => ({setAttribute:(key:string,val:string)=>attributes.set(key,val)}) } as unknown as Document;
  applyTheme('dark',doc);
  assert.equal(documentElement.dataset.theme,'dark');
  assert.equal(attributes.get('content'),'#101512');
  applyTheme('light',doc);
  assert.equal(documentElement.dataset.theme,'light');
  assert.equal(attributes.get('content'),'#F7F8F6');
});

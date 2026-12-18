import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const baseline=JSON.parse(readFileSync(new URL('./fixtures/dialogue-structure-0251.json',import.meta.url)));
// Wording and its derived reading time may be edited. Every scene identity,
// speaker, action, picture, focus, order and transition keeps its 0.25.1 value.
export const dialogueStructure=value=>JSON.parse(JSON.stringify(value,(key,item)=>key==='text'||key==='duration'?undefined:item));
export function assertDialogueStructure(kind,scenes){assert.deepEqual(dialogueStructure(scenes),baseline[kind],kind+' retains the original scene structure');}

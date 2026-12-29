import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/validation.js';
const v=globalThis.WALIValidation, now=new Date(2026,11,30,12);
for(const [title,value,expected] of [
 ['past','2025-01-01',false],['today','2026-12-30',true],['future','2027-01-01',true],
 ['blank','',false],['invalid calendar date','2027-02-30',false],['valid leap day','2028-02-29',true]
]) test('date: '+title,()=>assert.equal(v.isBookableDate(value,now),expected));
for(const [title,value,expected] of [
 ['fractional','2.5',false],['blank','',false],['one','1',true],['maximum','12',true],
 ['zero','0',false],['above bound','13',false],['exponent','1e1',false]
]) test('party: '+title,()=>assert.equal(v.isPartySize(value),expected));

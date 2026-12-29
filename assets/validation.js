'use strict';
globalThis.WALIValidation = Object.freeze({
  today(now = new Date()) {
    return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
  },
  isBookableDate(value, now = new Date()) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed=new Date(value+'T00:00:00Z');
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,10)!==value) return false;
    return value>=this.today(now);
  },
  isPartySize(value) {
    const guests=Number(value);
    return typeof value==='string' && /^[1-9]\d*$/.test(value) && Number.isInteger(guests) && guests>=1 && guests<=12;
  }
});

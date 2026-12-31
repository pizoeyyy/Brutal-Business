// Moving people from one shop to another: who can go where, two who change places, and what would help most. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const add = {
    crewOf(s) { return s.staff.map(i => this.S.staff[i]).filter(Boolean); },
    crewGap(s) { return this.needed(s) - s.staff.filter(i => this.S.staff[i] && !this.S.staff[i].quit).length; }, // more than 0: people are missing. Less: somebody can go
    moveCrew(id, to, swap) { // one person to another shop, or two who change places. Store managers and seniors keep their rank when nobody has it there
      const S = this.S, p = S.staff[id], a = this.where(id), b = this.shop(to), q = swap && S.staff[swap]; if (!p || !a || !b || a === b || p.manager || swap && (!q || !b.staff.includes(swap)) || !swap && b.staff.length >= this.slotsOf(b)) return false;
      const go = (x, from, there) => { const head = x.head === from.id, senior = x.senior === from.id; from.staff = from.staff.filter(i => i !== x.id); there.staff.push(x.id); delete x.head; delete x.senior; return () => { if (head && !this.headOf(there.id)) x.head = there.id; else if ((head || senior) && !this.seniorOf(there.id)) x.senior = there.id; this.dayOff(x, there); }; };
      const L = [go(p, a, b)]; if (q) L.push(go(q, b, a)); for (const f of L) f(); return true;
    },
    moveTells(id, to, swap) { // what to know before you do it: [text, good, bad or nothing]
      const p = this.S.staff[id], a = this.where(id), b = this.shop(to), q = swap && this.S.staff[swap], L = []; if (!p || !a || !b) return L; const left = a.staff.length - (q ? 0 : 1), ready = (s, no, yes) => this.crewOf(s).filter(x => x.id !== no).concat(yes || []).some(x => x.trained >= .85);
      if (!left) L.push(['The old shop is left with nobody. It only opens when you are there', 'bad']); else if (!q && this.needed(a) > left) L.push([`The old shop keeps ${left} of the ${this.needed(a)} people it needs`, 'bad']); else if (!ready(a, id, q)) L.push(['At the old shop, nobody who stays can be alone yet', 'bad']);
      if (p.head === a.id) L.push([this.headOf(b.id) && this.headOf(b.id) !== q ? 'Is no longer a store manager: there is one already' : 'Stays store manager, in the new shop', this.headOf(b.id) && this.headOf(b.id) !== q ? 'bad' : '']);
      if (!q && this.crewGap(b) > 0) L.push(['It needs somebody', 'good']); if (p.trained >= .85 && !ready(b, swap)) L.push(['Then that shop can open without you', 'good']); return L;
    },
    moveIdeas() { // shops that miss people, and somebody from a shop that has too many: [{ p, from, to }]
      const gap = {}, L = [], S = this.S.shops.filter(s => !s.work || !s.work.shut); for (const s of S) gap[s.id] = this.crewGap(s);
      for (const to of S.filter(s => gap[s.id] > 0 && s.staff.length < this.slotsOf(s)).sort((a, b) => gap[b.id] - gap[a.id])) {
        const from = S.filter(s => gap[s.id] < 0 && s.staff.length > 1).sort((a, b) => gap[a.id] - gap[b.id])[0]; if (!from) break; const alone = this.crewOf(to).some(p => p.trained >= .85), C = this.crewOf(from).filter(p => !p.head && !p.senior && !p.quit && !(p.away > this.S.day) && !L.some(x => x.p === p)), rest = p => this.crewOf(from).some(x => x !== p && x.trained >= .85);
        const p = C.filter(rest).sort((a, b) => alone ? a.trained - b.trained : b.trained - a.trained)[0]; if (!p) continue; L.push({ p, from, to }); gap[from.id]++; gap[to.id]--;
      } return L.slice(0, 3);
    },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);

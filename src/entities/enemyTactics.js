// 一名英雄最多同时面对一次突进和一次近战/投掷，所有预警起手错开。
export class AttackDirector {
  constructor() { this.targets = new Map(); this.tokens = new Set(); }
  request(owner, target, channel, now) {
    if (!target || [...this.tokens].some(t => t.owner === owner)) return null;
    let state = this.targets.get(target);
    if (!state) { state = { lastStart: -Infinity, slots: new Map() }; this.targets.set(target, state); }
    if (state.slots.has(channel) || now - state.lastStart < .6 - 1e-8) return null;
    const token = { owner, target, channel, state };
    state.slots.set(channel, token); state.lastStart = now; this.tokens.add(token);
    return token;
  }
  release(token) {
    if (!this.tokens.delete(token)) return;
    if (token.state.slots.get(token.channel) === token) token.state.slots.delete(token.channel);
  }
  clear() { this.targets.clear(); this.tokens.clear(); }
}

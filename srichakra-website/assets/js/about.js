class Component extends SitePage {
constructor(props) { super(props); this.state = { open: false, sent: false, y: 0 }; }
componentDidMount() { this.warm(); this.play(); }
componentWillUnmount() { this.auto = false; clearTimeout(this.tm); if (this.io) this.io.disconnect(); }
play() { try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const el = document.querySelector('.tkr'); if (!el || !window.IntersectionObserver) return; this.io = new IntersectionObserver((e) => { this.seen = e[e.length - 1].isIntersecting; }, { threshold: 0.35 }); this.io.observe(el); this.auto = true; this.next(3000); } catch (e) {} }
next(ms) { clearTimeout(this.tm); if (this.auto) this.tm = setTimeout(() => { if (this.seen && !document.hidden) this.setState({ y: (this.state.y + 1) % 10 }); this.next(3000); }, ms); }
pick(n) { this.setState({ y: (n + 10) % 10 }); this.next(9000); }
years() { const o = { yk: 'y' + this.state.y, yprev: () => this.pick(this.state.y - 1), ynext: () => this.pick(this.state.y + 1) }; for (let k = 0; k < 10; k++) { const on = k === this.state.y; o['c' + k] = on ? 'on' : ''; o['h' + k] = on ? 'false' : 'true'; o['a' + k] = on ? 'true' : 'false'; o['b' + k] = on ? 'on' : (k < this.state.y ? 'dn_' : ''); o['g' + k] = () => this.pick(k); } return o; }
renderVals() {
return { ...this.years(), open: this.state.open, menuLabel: this.state.open ? 'Close' : 'Menu', more: !!this.state.more, tmore: () => this.setState({ more: !this.state.more }), esc: (e) => { if (e.key === 'Escape' && (this.state.open || this.state.more)) this.setState({ open: false, more: false }); }, toggle: () => this.setState({ open: !this.state.open }), sent: this.state.sent, send: (e) => { if (e && e.preventDefault) e.preventDefault(); this.setState({ sent: true }); } };
}
}
SitePage.start(Component);
